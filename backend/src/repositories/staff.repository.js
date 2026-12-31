import { consumeOtp } from '../services/otp.js';
import { AppError } from '../utils/app-error.js';
import { BaseRepository } from './base.repository.js';

export class StaffRepository extends BaseRepository {
  profile(id) {
    return this.prisma.staff.findUnique({
      where: { id },
      include: { block: true }
    });
  }

  updateProfile(id, data) {
    return this.prisma.staff.update({
      where: { id },
      data
    });
  }

  async assignedRequests(staffId, { status, priority, search, page = 1, limit = 10 } = {}) {
    const where = {
      assignedStaffId: staffId,
      requestStatus: { in: ['ASSIGNED', 'IN_PROGRESS'] }
    };

    if (status) {
      const normalizedStatus = status === 'In Progress' ? 'IN_PROGRESS' : status === 'Assigned' ? 'ASSIGNED' : status.toUpperCase();
      if (['ASSIGNED', 'IN_PROGRESS', 'COMPLETED'].includes(normalizedStatus)) {
        where.requestStatus = normalizedStatus;
      }
    }

    if (priority) {
      where.priority = priority.toUpperCase();
    }

    if (search) {
      where.OR = [
        { roomNumber: { contains: search, mode: 'insensitive' } },
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        {
          student: {
            fullName: { contains: search, mode: 'insensitive' }
          }
        }
      ];
    }

    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      this.prisma.serviceRequest.findMany({
        where,
        select: {
          id: true,
          title: true,
          description: true,
          requestStatus: true,
          priority: true,
          roomNumber: true,
          categoryId: true,
          createdAt: true,
          assignedAt: true,
          completedAt: true,
          feedback: {select:{rating:true,comments:true,submittedAt:true}},
          category: {
            select: { id: true, categoryName: true }
          },
          student: {
            select: {
              id: true,
              fullName: true,
              email: true,
              roomNumber: true,
              block: { select: { id: true, blockName: true } }
            }
          }
        },
        orderBy: where.requestStatus === 'COMPLETED' ? {completedAt:'desc'} : {createdAt:'desc'},
        skip,
        take: limit
      }),
      this.prisma.serviceRequest.count({ where })
    ]);

    return { items, total };
  }

  requestDetails(requestId, staffId) {
    return this.prisma.serviceRequest.findFirst({
      where: {
        id: requestId,
        assignedStaffId: staffId
      },
      include: {
        student: {
          include: {
            block: true
          }
        },
        category: true
      }
    });
  }

  updateRequestStatus(requestId, staffId, status, startedAt = null) {
    const data = { requestStatus: status };
    if (startedAt) {
      data.startedAt = startedAt;
    }
    return this.prisma.serviceRequest.updateMany({
      where: {
        id: requestId,
        assignedStaffId: staffId,
        requestStatus: 'ASSIGNED'
      },
      data
    });
  }

  findRoomOccupants(blockId, roomNumber) {
    return this.prisma.student.findMany({
      where: {
        blockId,
        roomNumber,
        isBlocked: false
      },
      select: {
        id: true,
        fullName: true,
        email: true
      }
    });
  }

  completeRequest(requestId, staffId, otp, completedAt) {
    return this.prisma.$transaction(async tx => {
      await consumeOtp(tx,otp);
      const changed = await tx.serviceRequest.updateMany({
        where:{id:requestId,assignedStaffId:staffId,requestStatus:'IN_PROGRESS'},
        data:{requestStatus:'COMPLETED',completedAt}
      });
      if (!changed.count) throw new AppError(409,'INVALID_STATUS_TRANSITION','Request changed. Refresh the page.');
    });
  }

  async serviceHistory(staffId, { page = 1, limit = 10 } = {}) {
    const where = {
      assignedStaffId: staffId,
      requestStatus: 'COMPLETED'
    };

    const skip = (page - 1) * limit;

    const [items, total] = await this.prisma.$transaction([
      this.prisma.serviceRequest.findMany({
        where,
        include: {
          category: true,
          feedback: true
        },
        orderBy: { completedAt: 'desc' },
        skip,
        take: limit
      }),
      this.prisma.serviceRequest.count({ where })
    ]);

    return { items, total };
  }

  async dashboardStats(staffId) {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [statsResult, ratingAggregate] = await Promise.all([
      this.prisma.$queryRaw`
        SELECT 
          COUNT(*) FILTER (WHERE request_status IN ('ASSIGNED', 'IN_PROGRESS'))::int AS "assignedRequests",
          COUNT(*) FILTER (WHERE request_status = 'ASSIGNED')::int AS "pendingRequests",
          COUNT(*) FILTER (WHERE request_status = 'COMPLETED' AND completed_at >= ${todayStart})::int AS "completedToday"
        FROM service_request
        WHERE assigned_staff_id = ${staffId}
      `,
      this.prisma.feedback.aggregate({
        _avg: { rating: true },
        where: { staffId }
      })
    ]);

    const raw = (statsResult && statsResult[0]) || { assignedRequests: 0, pendingRequests: 0, completedToday: 0 };
    const averageRating = ratingAggregate._avg.rating ? parseFloat(ratingAggregate._avg.rating.toFixed(1)) : 0;

    return {
      assignedRequests: raw.assignedRequests || 0,
      pendingRequests: raw.pendingRequests || 0,
      completedToday: raw.completedToday || 0,
      averageRating
    };
  }
}
