import { BaseRepository } from './base.repository.js';

export class AdminRepository extends BaseRepository {
  profile(id) {
    return this.prisma.administrator.findUnique({
      where: { id },
      select: { id: true, fullName: true, username: true, email: true }
    });
  }

  async dashboardStats() {
    const [totalStudents,totalStaff,statusCounts,activeComplaints,ratingAggregate,categoryCounts,categories] = await Promise.all([
      this.prisma.student.count(), this.prisma.staff.count(),
      this.prisma.serviceRequest.groupBy({by:['requestStatus'],_count:{id:true}}),
      this.prisma.complaint.count({where:{complaintStatus:{in:['SUBMITTED','UNDER_REVIEW']}}}),
      this.prisma.feedback.aggregate({_avg:{rating:true}}),
      this.prisma.serviceRequest.groupBy({by:['categoryId'],_count:{id:true}}),
      this.prisma.serviceCategory.findMany()
    ]);
    const requestStatusCounts = Object.fromEntries(statusCounts.map(row => [row.requestStatus,row._count.id]));
    const totalRequests = statusCounts.reduce((sum,row)=>sum+row._count.id,0);
    const completedRequests = requestStatusCounts.COMPLETED || 0;
    const activeRequests = totalRequests - completedRequests - (requestStatusCounts.CANCELLED || 0);
    const averageRating = Number((ratingAggregate._avg.rating || 0).toFixed(1));
    const requestsByServiceType = categoryCounts.map(c => {
      const cat = categories.find(cat => cat.id === c.categoryId);
      const role = cat?.serviceRole;
      const name = role === 'CLEANING' ? 'Cleaning' : role === 'ELECTRICAL_MAINTENANCE' ? 'Electrical Maintenance' : role === 'PLUMBING' ? 'Plumbing' : role === 'AC_MAINTENANCE' ? 'AC Maintenance' : role === 'FURNITURE_REPAIR' ? 'Furniture Repair' : (cat?.categoryName || 'Unknown');
      return {
        name,
        count: c._count.id
      };
    });

    return {
      totalStudents,
      totalStaff,
      totalRequests,
      activeRequests,
      completedRequests,
      activeComplaints,
      averageRating,
      requestStatusCounts,
      requestsByServiceType
    };
  }

  async students({ block, search, page = 1, limit = 20 } = {}) {
    const where = {};

    if (block) {
      where.block = { blockName: block };
    }

    if (search) {
      where.OR = [
        { fullName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { registrationNumber: { contains: search, mode: 'insensitive' } },
        { roomNumber: { contains: search, mode: 'insensitive' } }
      ];
    }

    const skip = (page - 1) * limit;

    const [items, total] = await this.prisma.$transaction([
      this.prisma.student.findMany({
        where,
        include: { block: true },
        orderBy: { fullName: 'asc' },
        skip,
        take: limit
      }),
      this.prisma.student.count({ where })
    ]);

    return { items, total };
  }

  async staff({ block, search, requestId, page = 1, limit = 20 } = {}) {
    const where = {};
    if (requestId) {
      const job = await this.prisma.serviceRequest.findUnique({where:{id:requestId},include:{student:true,category:true}});
      if (!job) return {items:[],total:0};
      Object.assign(where,{blockId:job.student.blockId,serviceRole:job.category.serviceRole,isActive:true});
    }

    if (block) {
      where.block = { blockName: block };
    }

    if (search) {
      where.OR = [
        { fullName: { contains: search, mode: 'insensitive' } },
        { employeeId: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } }
      ];
    }

    const skip = (page - 1) * limit;

    const [items, total] = await this.prisma.$transaction([
      this.prisma.staff.findMany({
        where,
        include: {
          block: true,
          assignedRequests: { select: { requestStatus: true } },
          feedback: { select:{rating:true} }
        },
        orderBy: { fullName: 'asc' },
        skip,
        take: limit
      }),
      this.prisma.staff.count({ where })
    ]);

    return { items, total };
  }

  updateStudentStatus(studentId, isBlocked, adminId, ipAddress) {
    return this.prisma.$transaction(async (tx) => {
      const student = await tx.student.update({
        where: { id: studentId },
        data: { isBlocked }
      });

      if (isBlocked) await tx.accountCredential.updateMany({
        where:{userType:'STUDENT',userId:studentId},data:{sessionVersion:{increment:1}}
      });
      await tx.auditLog.create({
        data: {
          administratorId: adminId,
          action: isBlocked ? 'BLOCK_STUDENT' : 'UNBLOCK_STUDENT',
          targetTable: 'student',
          targetRecordId: studentId,
          description: `Student ${student.fullName} (${student.registrationNumber}) status changed to ${isBlocked ? 'Blocked' : 'Active'}`,
          ipAddress
        }
      });

      return student;
    });
  }

  updateStaffStatus(staffId, isActive, floor, adminId, ipAddress) {
    return this.prisma.$transaction(async (tx) => {
      const updateData = { isActive };
      if (isActive && floor !== undefined) {
        updateData.floor = floor;
      }
      const staff = await tx.staff.update({
        where: { id: staffId },
        data: updateData
      });

      if (!isActive) await tx.accountCredential.updateMany({
        where:{userType:'STAFF',userId:staffId},data:{sessionVersion:{increment:1}}
      });
      await tx.auditLog.create({
        data: {
          administratorId: adminId,
          action: isActive ? 'UNBLOCK_STAFF' : 'BLOCK_STAFF',
          targetTable: 'staff',
          targetRecordId: staffId,
          description: `Staff ${staff.fullName} status changed to ${isActive ? 'Active' : 'Blocked'}${isActive && floor !== undefined ? ` with floor ${floor}` : ''}`,
          ipAddress
        }
      });

      return staff;
    });
  }

  async serviceRequests({ status, block, serviceType, staffId, search, page = 1, limit = 10 } = {}) {
    const where = {};

    if (status) {
      const normalizedStatus = status === 'In Progress' ? 'IN_PROGRESS' : status === 'Pending' ? 'PENDING' : status === 'Assigned' ? 'ASSIGNED' : status === 'Completed' ? 'COMPLETED' : status === 'Cancelled' ? 'CANCELLED' : status.toUpperCase().replace(' ','_');
      where.requestStatus = normalizedStatus;
    }

    if (block) {
      where.student = { block: { blockName: block } };
    }

    if (serviceType) {
      where.category = { categoryName: serviceType };
    }

    if (staffId) {
      where.assignedStaffId = Number(staffId);
    }

    if (search) {
      where.OR = [
        { roomNumber: { contains: search, mode: 'insensitive' } },
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { student: { fullName: { contains: search, mode: 'insensitive' } } }
      ];
    }

    const skip = (page - 1) * limit;

    const [items, total] = await this.prisma.$transaction([
      this.prisma.serviceRequest.findMany({
        where,
        include: {
          student: { include: { block: true } },
          assignedStaff: true,
          category: true
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit
      }),
      this.prisma.serviceRequest.count({ where })
    ]);

    return { items, total };
  }

  async complaints({ status, category, block, page = 1, limit = 10 } = {}) {
    const where = {};

    if (status) {
      const normalized = status.toUpperCase().replace(' ','_');
      where.complaintStatus = normalized;
    }

    if (category) {
      where.categoryId = Number(category);
    }

    if (block) {
      where.student = { block: { blockName: block } };
    }

    const skip = (page - 1) * limit;

    const [items, total] = await this.prisma.$transaction([
      this.prisma.complaint.findMany({
        where,
        include: {
          student: { include: { block: true } },
          category: true,
          resolver: true
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit
      }),
      this.prisma.complaint.count({ where })
    ]);

    return { items, total };
  }

  resolveComplaint(complaintId, status, resolutionNotes, adminId, ipAddress) {
    return this.prisma.$transaction(async (tx) => {
      const now = new Date();
      const normalizedStatus = status === 'Under Review' ? 'UNDER_REVIEW' : status.toUpperCase();

      const updateData = {
        complaintStatus: normalizedStatus,
        resolvedBy: adminId,
        resolutionNotes
      };

      if (normalizedStatus === 'RESOLVED') {
        updateData.resolvedAt = now;
      } else if (normalizedStatus === 'CLOSED') {
        updateData.closedAt = now;
      }

      const complaint = await tx.complaint.update({
        where: { id: complaintId },
        data: updateData
      });

      await tx.auditLog.create({
        data: {
          administratorId: adminId,
          action: 'UPDATE_COMPLAINT_STATUS',
          targetTable: 'complaint',
          targetRecordId: complaintId,
          description: `Complaint status updated to ${status}. Notes: ${resolutionNotes || 'None'}`,
          ipAddress
        }
      });

      return complaint;
    });
  }

  async feedback({ page = 1, limit = 20, rating } = {}) {
    const where = rating ? {rating:Number(rating)} : {};
    const skip = (page - 1) * limit;

    const [items, total] = await this.prisma.$transaction([
      this.prisma.feedback.findMany({
        where,
        include: {
          staff: {select:{fullName:true}},
          student: {select:{fullName:true}},
          request: {select:{title:true,category:{select:{categoryName:true}}}}
        },
        orderBy: { submittedAt: 'desc' },
        skip,
        take: limit
      }),
      this.prisma.feedback.count({where})
    ]);

    return { items, total };
  }

  async analytics() {
    // Aggregate in PostgreSQL instead of transferring every completed work order.
    const [row] = await this.prisma.$queryRaw`
      SELECT (SELECT count(*)::int FROM student) AS "totalStudents",
        (SELECT count(*)::int FROM staff) AS "totalStaff",
        (SELECT count(*)::int FROM complaint) AS "totalComplaints",
        (SELECT COALESCE(round(avg(rating),1),0)::float8 FROM feedback) AS "averageStaffRating",
        count(*)::int AS "totalRequests",
        count(*) FILTER (WHERE request_status='COMPLETED')::int AS "completedRequests",
        count(*) FILTER (WHERE request_status='CANCELLED')::int AS "cancelledRequests",
        count(*) FILTER (WHERE request_status IN ('PENDING','ASSIGNED','IN_PROGRESS'))::int AS "activeRequests",
        COALESCE(avg(EXTRACT(epoch FROM (completed_at-assigned_at))/3600)
          FILTER (WHERE request_status='COMPLETED'),0)::float8 AS hours
      FROM service_request`;
    const {hours,...stats} = row;
    return {...stats,averageResolutionTime:hours.toFixed(1)+' Hours'};
  }

  async auditLogs({ page = 1, limit = 50 } = {}) {
    const skip = (page - 1) * limit;

    const [items, total] = await this.prisma.$transaction([
      this.prisma.auditLog.findMany({
        include: {
          administrator: { select: { fullName: true } }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit
      }),
      this.prisma.auditLog.count()
    ]);

    return { items, total };
  }
}
