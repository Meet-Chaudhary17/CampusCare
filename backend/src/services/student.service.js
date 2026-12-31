import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/app-error.js';
import { StudentRepository } from '../repositories/student.repository.js';
import { assignRequest } from './assignment.js';

const repository = new StudentRepository(prisma);
export const studentService = {
  async profile(id) { const user = await repository.profile(id); if (!user) throw new AppError(404, 'STUDENT_NOT_FOUND', 'Student not found.'); return user; },
  updateProfile: (id, data) => repository.updateProfile(id, { ...(data.full_name !== undefined && { fullName: data.full_name }), ...(data.phone_number !== undefined && { phoneNumber: data.phone_number }), ...(data.room_number !== undefined && { roomNumber: data.room_number }) }),
  async createRequest(studentId, data) {
    return assignRequest(prisma, studentId, data);
  },
  async listRequests(id, {page,limit,status,search}) {
    if (!page && !limit && !status && !search) return repository.requests(id);
    const current = Number(page || 1);
    const take = Number(limit || 10);
    const where = {};
    if (status) {
      if (!['ASSIGNED','PENDING','IN_PROGRESS','COMPLETED','CANCELLED'].includes(status)) throw new AppError(400,'INVALID_QUERY','Invalid status.');
      where.requestStatus = status;
    }
    if (search?.trim()) {
      const match = {contains:search.trim(),mode:'insensitive'};
      where.OR = [{title:match},{description:match},{category:{categoryName:match}}];
    }
    const [requests,total] = await Promise.all([
      repository.requests(id,{...where,skip:(current-1)*take,take}),
      prisma.serviceRequest.count({where:{studentId:id,...where}})
    ]);
    const totalPages = Math.ceil(total/take);
    return {requests,pagination:{page:current,limit:take,total,totalPages,hasPreviousPage:current>1,hasNextPage:current<totalPages}};
  },
  async cancelRequest(id, studentId) {
    const result = await repository.cancelRequest(id, studentId);
    if (!result.count) throw new AppError(409, 'REQUEST_NOT_CANCELLABLE', 'Only pending or assigned requests can be cancelled.');
  },
  createComplaint: (studentId, data) => repository.createComplaint({ studentId, title: data.title, description: data.description, categoryId: data.category_id, priority: data.priority }),
  listComplaints: (id) => repository.complaints(id),
  async createFeedback(studentId, data) { const request = await repository.request(data.request_id, studentId); if (!request || request.requestStatus !== 'COMPLETED' || !request.assignedStaffId) throw new AppError(409, 'FEEDBACK_NOT_ELIGIBLE', 'Feedback is allowed only for completed assigned requests.'); if (request.feedback) throw new AppError(409, 'FEEDBACK_EXISTS', 'Feedback has already been submitted.'); return repository.createFeedback({ requestId: request.id, studentId, staffId: request.assignedStaffId, rating: data.rating, comments: data.comments }); },
  async dashboard(id) {
    const [profile, requestStats, recentRequests, complaintCount, ratings] = await Promise.all([
      this.profile(id),
      repository.stats(id),
      repository.requests(id, { take: 5 }),
      prisma.complaint.count({where:{studentId:id}}),
      prisma.feedback.aggregate({where:{studentId:id},_avg:{rating:true}})
    ]);
    return { profile, requestStats, recentRequests, complaintCount, averageRating:ratings._avg.rating };
  },
};
