import { BaseRepository } from './base.repository.js';

export class StudentRepository extends BaseRepository {
  profile(id) { return this.prisma.student.findUnique({ where: { id }, include: { block: true } }); }
  updateProfile(id, data) { return this.prisma.student.update({ where: { id }, data }); }
  async requests(studentId, options = {}) {
    const { take, skip, ...where } = options;
    return this.prisma.serviceRequest.findMany({
      where: { studentId, ...where },
      include: { category: true, feedback:true, assignedStaff: { select: { id: true, fullName: true } } },
      orderBy: { createdAt: 'desc' },
      ...(take !== undefined && { take }),
      ...(skip !== undefined && { skip })
    });
  }
  request(id, studentId) { return this.prisma.serviceRequest.findFirst({ where: { id, studentId }, include: { category: true, feedback: true } }); }
  
  cancelRequest(id, studentId) { return this.prisma.serviceRequest.updateMany({ where: { id, studentId, requestStatus: { in: ['PENDING', 'ASSIGNED'] } }, data: { requestStatus: 'CANCELLED', cancelledAt: new Date() } }); }
  createComplaint(data) { return this.prisma.complaint.create({ data }); }
  complaints(studentId) { return this.prisma.complaint.findMany({ where: { studentId }, include: { category: true }, orderBy: { createdAt: 'desc' } }); }
  createFeedback(data) { return this.prisma.feedback.create({ data }); }
  stats(studentId) { return this.prisma.serviceRequest.groupBy({ by: ['requestStatus'], where: { studentId }, _count: { _all: true } }); }
}
