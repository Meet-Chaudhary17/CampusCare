import { AppError } from '../utils/app-error.js';

// A separate statement after this lock sees the preceding commit under READ COMMITTED.
// Different blocks and specialties can keep assigning in parallel.
async function lockPool(tx, block, category) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(${block}::int, ${category}::int)`;
}

const transactionOptions = { isolationLevel: 'ReadCommitted', timeout: 12000, maxWait: 5000 };

export function assignRequest(db, studentId, { category_id: categoryId, title, description, priority }) {
  return db.$transaction(async tx => {
    const student = await tx.student.findUnique({
      where: { id: studentId }, select: { blockId: true, roomNumber: true, isBlocked: true }
    });
    if (!student || student.isBlocked) throw new AppError(403, 'ACCOUNT_INACTIVE', 'Account is inactive.');
    const { blockId, roomNumber } = student;
    await lockPool(tx, blockId, categoryId);
    const [category] = await tx.$queryRaw`
      SELECT c.service_role AS role, EXISTS (
        SELECT 1 FROM service_request r JOIN student s ON s.id = r.student_id
        WHERE r.category_id = c.id AND r.room_number = ${roomNumber}
        AND s.block_id = ${blockId} AND r.request_status IN ('PENDING','ASSIGNED','IN_PROGRESS')
      ) AS duplicate
      FROM service_category c WHERE c.id = ${categoryId} AND c.is_active`;
    if (!category) throw new AppError(404, 'CATEGORY_NOT_FOUND', 'This service is unavailable.');
    if (category.duplicate) throw new AppError(409, 'DUPLICATE_REQUEST', 'This room already has an open request for this service.');

    const [staff] = await tx.$queryRaw`
      SELECT s.id, s.full_name AS "fullName"
      FROM staff s
      WHERE s.is_active AND s.block_id = ${blockId} AND s.service_role = ${category.role}::"ServiceRole"
      ORDER BY (SELECT count(*) FROM service_request r
        WHERE r.assigned_staff_id = s.id AND r.request_status IN ('ASSIGNED', 'IN_PROGRESS')),
        random()
      LIMIT 1 FOR SHARE OF s`;
    if (!staff) throw new AppError(409, 'NO_STAFF_AVAILABLE', 'No active staff member in your block handles this service.');
    const record = await tx.serviceRequest.create({ data: {
      studentId, categoryId, title, description, priority, roomNumber, assignedStaffId: staff.id,
      requestStatus: 'ASSIGNED', assignedAt: new Date()
    } });
    await tx.notification.create({ data: { role:'STAFF', userId:staff.id, type:'SERVICE_REQUEST',
      title:'New assignment', message:'Request #' + record.id + ' · Room ' + roomNumber } });
    return { ...record, assignedStaff: staff };
  }, transactionOptions);
}

export function reassign(db, requestId, staffId) {
  return db.$transaction(async tx => {
    const request = await tx.serviceRequest.findUnique({ where:{ id:requestId },
      select:{ categoryId:true, student:{ select:{ blockId:true } }, category:{ select:{ serviceRole:true } } } });
    if (!request) throw new AppError(404, 'REQUEST_NOT_FOUND', 'Request not found.');
    await lockPool(tx, request.student.blockId, request.categoryId);
    const [candidate] = await tx.$queryRaw`
      SELECT id FROM staff WHERE id = ${staffId} AND is_active
      AND block_id = ${request.student.blockId} AND service_role = ${request.category.serviceRole}::"ServiceRole" FOR SHARE`;
    if (!candidate) throw new AppError(400, 'INELIGIBLE_STAFF', 'Choose active staff with the same block and service.');
    const result = await tx.serviceRequest.updateMany({
      where:{ id:requestId, requestStatus:{ in:['PENDING','ASSIGNED','IN_PROGRESS'] } },
      data:{ assignedStaffId:staffId, requestStatus:'ASSIGNED', assignedAt:new Date(), startedAt:null }
    });
    if (!result.count) throw new AppError(409, 'REQUEST_CLOSED', 'Closed requests cannot be reassigned.');
    await tx.otpVerification.deleteMany({ where:{ scope:'completion:' + requestId } });
    await tx.notification.create({data:{ role:'STAFF', userId:staffId, type:'SERVICE_REQUEST',
      title:'New assignment', message:'Request #' + requestId + ' was assigned to you.' }});
  }, transactionOptions);
}
