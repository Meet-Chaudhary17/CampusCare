import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/app-error.js';
import { loginLimiter, otpLimiter, verificationLimiter, accountLoginLimiter, mailLimiter, staffMailLimiter } from '../middleware/rate-limit.js';
import { Router } from 'express';
import { healthController } from '../controllers/health.controller.js';
import { authController } from '../controllers/auth.controller.js';
import { validate } from '../middleware/validate.js';
import { studentRegistration, staffRegistration, credentials, adminCredentials, sendOtp, emailOtp, unified, recovery, reset } from '../validators/auth.validator.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authenticate.js';
import { studentController } from '../controllers/student.controller.js';
import { profileUpdate as studentProfileUpdate, serviceRequest, complaint, feedback } from '../validators/student.validator.js';
import { staffController } from '../controllers/staff.controller.js';
import { profileUpdate as staffProfileUpdate, statusUpdate as staffStatusUpdate, verifyOtp as staffVerifyOtp, generateOtp as staffGenerateOtp } from '../validators/staff.validator.js';
import { adminController } from '../controllers/admin.controller.js';
import { studentStatusUpdate as adminStudentStatus, staffStatusUpdate as adminStaffStatus, complaintResolve as adminComplaintResolve } from '../validators/admin.validator.js';

export const apiRouter = Router();

apiRouter.use((req,_res,next) => {
  for (const [key,max] of [['category',2147483647],['rating',5],['limit',100],['page',100000],['requestId',2147483647],['staffId',2147483647]]) {
    const value = req.query[key];
    if (value !== undefined && (typeof value !== 'string' || !/^[1-9][0-9]*$/.test(value) || Number(value)>max)) throw new AppError(400,'INVALID_QUERY','Invalid '+key);
  }
  for (const value of Object.values(req.query)) {
    if (typeof value !== 'string' || value.length > 200) throw new AppError(400,'INVALID_QUERY','Invalid filter.');
  }
  const {priority,status} = req.query;
  if (priority && !['LOW','NORMAL','HIGH'].includes(priority.toUpperCase())) throw new AppError(400,'INVALID_QUERY','Invalid priority.');
  const statuses = req.path.endsWith('/complaints') ? ['SUBMITTED','UNDER_REVIEW','RESOLVED','CLOSED'] : ['PENDING','ASSIGNED','IN_PROGRESS','COMPLETED','CANCELLED'];
  if (status && !statuses.includes(status.toUpperCase().replace(' ','_'))) throw new AppError(400,'INVALID_QUERY','Invalid status.');
  next();
});
for (const key of ['studentId','staffId','requestId','blockId','complaintId','categoryId']) {
  apiRouter.param(key,(_req,_res,next,id) => {
    if (!/^[1-9][0-9]*$/.test(id) || Number(id)>2147483647) return next(new AppError(400,'INVALID_ID','Invalid identifier.'));
    next();
  });
}
apiRouter.use('/auth/login',loginLimiter,accountLoginLimiter);
apiRouter.use(['/auth/register','/auth/send-otp','/auth/forgot-password'],otpLimiter,mailLimiter);
apiRouter.use(['/auth/verify-otp','/auth/reset-password'],verificationLimiter);
apiRouter.post('/auth/forgot-password',validate(recovery),authController.sendOtp);
apiRouter.post('/auth/reset-password',validate(reset),authController.resetPassword);
apiRouter.get('/health', healthController.getLiveness);
apiRouter.post('/auth/register/student', validate(studentRegistration), authController.registerStudent);
apiRouter.post('/auth/register/staff', validate(staffRegistration), authController.registerStaff);
apiRouter.post('/auth/login/student', validate(credentials), authController.loginStudent);
apiRouter.post('/auth/login/staff', validate(credentials), authController.loginStaff);
apiRouter.post('/auth/login/admin', validate(adminCredentials), authController.loginAdmin);
apiRouter.post('/auth/login', validate(unified), authController.loginUnified);
apiRouter.post('/auth/send-otp', validate(sendOtp), authController.sendOtp);
apiRouter.post('/auth/verify-otp', validate(emailOtp), authController.verifyOtp);
apiRouter.post('/auth/logout', authenticate, authController.logout);

const studentOnly = [authenticate, authorize('STUDENT')];
apiRouter.get('/students/service-types', ...studentOnly, async (_req,res) => {
  const data = await prisma.serviceCategory.findMany({where:{isActive:true},select:{id:true,categoryName:true},orderBy:{id:'asc'}});
  res.json({success:true,data});
});
apiRouter.get('/students/dashboard', ...studentOnly, studentController.dashboard);
apiRouter.get('/students/profile', ...studentOnly, studentController.profile);
apiRouter.put('/students/profile', ...studentOnly, validate(studentProfileUpdate), studentController.updateProfile);
apiRouter.post('/students/service-requests', ...studentOnly, validate(serviceRequest), studentController.createRequest);
apiRouter.get('/students/service-requests', ...studentOnly, studentController.requests);
apiRouter.patch('/students/service-requests/:requestId/cancel', ...studentOnly, studentController.cancelRequest);
apiRouter.post('/students/complaints', ...studentOnly, validate(complaint), studentController.createComplaint);
apiRouter.get('/students/complaints', ...studentOnly, studentController.complaints);
apiRouter.post('/students/feedback', ...studentOnly, validate(feedback), studentController.feedback);

const staffOnly = [authenticate, authorize('STAFF')];
apiRouter.get('/staff/dashboard', ...staffOnly, staffController.dashboard);
apiRouter.get('/staff/service-requests', ...staffOnly, staffController.requestsLegacy);
apiRouter.get('/staff/requests', ...staffOnly, staffController.requests);
apiRouter.get('/staff/service-requests/:requestId', ...staffOnly, staffController.requestDetails);
apiRouter.get('/staff/requests/:requestId', ...staffOnly, staffController.requestDetails);
apiRouter.patch('/staff/service-requests/:requestId/status', ...staffOnly, validate(staffStatusUpdate), staffController.updateStatus);
apiRouter.patch('/staff/requests/:requestId/start', ...staffOnly, staffController.updateStatus);
apiRouter.get('/staff/service-requests/:requestId/occupants', ...staffOnly, staffController.requestOccupants);
apiRouter.post('/staff/service-requests/:requestId/generate-otp', ...staffOnly, otpLimiter, staffMailLimiter, validate(staffGenerateOtp), staffController.generateOtp);
apiRouter.post('/staff/service-requests/:requestId/verify-otp', ...staffOnly, verificationLimiter, validate(staffVerifyOtp), staffController.verifyOtp);
apiRouter.get('/staff/history', ...staffOnly, staffController.history);
apiRouter.get('/staff/profile', ...staffOnly, staffController.profile);
apiRouter.put('/staff/profile', ...staffOnly, validate(staffProfileUpdate), staffController.updateProfile);

const adminOnly = [authenticate, authorize('ADMINISTRATOR')];
apiRouter.get('/admin/dashboard', ...adminOnly, adminController.dashboard);
apiRouter.get('/admin/students', ...adminOnly, adminController.students);
apiRouter.get('/admin/staff', ...adminOnly, adminController.staff);
apiRouter.patch('/admin/students/:studentId/status', ...adminOnly, validate(adminStudentStatus), adminController.updateStudentStatus);
apiRouter.patch('/admin/students/:studentId/block', ...adminOnly, validate(adminStudentStatus), adminController.updateStudentStatus);
apiRouter.patch('/admin/staff/:staffId/status', ...adminOnly, validate(adminStaffStatus), adminController.updateStaffStatus);
apiRouter.get('/admin/service-requests', ...adminOnly, adminController.requests);
apiRouter.get('/admin/requests', ...adminOnly, adminController.requestsForFrontend);
apiRouter.patch('/admin/requests/:requestId/reassign', ...adminOnly, validate(z.object({staffId:z.coerce.number().int().positive().max(2147483647)})), adminController.reassignRequest);
apiRouter.get('/admin/blocks', ...adminOnly, adminController.blocks);
apiRouter.post('/admin/blocks', ...adminOnly, validate(z.object({ name:z.string().trim().min(1).max(20), description:z.string().trim().max(200).optional() })), adminController.createBlock);
apiRouter.delete('/admin/blocks/:blockId', ...adminOnly, adminController.deleteBlock);
apiRouter.get('/admin/service-types', ...adminOnly, adminController.serviceTypes);
apiRouter.patch('/admin/service-types/:categoryId/toggle',...adminOnly,validate(z.object({isActive:z.boolean()})),async (req,res)=>{
  const id=Number(req.params.categoryId);
  await prisma.$transaction([
    prisma.serviceCategory.update({where:{id},data:{isActive:req.body.isActive}}),
    prisma.auditLog.create({data:{administratorId:req.user.userId,action:'UPDATE_SERVICE_STATUS',targetTable:'service_category',targetRecordId:id,description:req.body.isActive?'Activated':'Deactivated',ipAddress:req.ip}})
  ]);
  res.json({success:true});
});
apiRouter.get('/admin/complaints', ...adminOnly, adminController.complaints);
apiRouter.patch('/admin/complaints/:complaintId/status', ...adminOnly, validate(adminComplaintResolve), adminController.resolveComplaint);
apiRouter.get('/admin/feedback', ...adminOnly, adminController.feedback);
apiRouter.get('/admin/feedbacks', ...adminOnly, adminController.feedback);
apiRouter.get('/admin/analytics', ...adminOnly, adminController.analytics);
apiRouter.get('/admin/profile', ...adminOnly, adminController.profile);
apiRouter.get('/admin/audit-logs', ...adminOnly, adminController.auditLogs);



async function notifications(req,res) {
  const data = await prisma.notification.findMany({where:{userId:req.user.userId,role:req.user.role},orderBy:{createdAt:'desc'},take:50});
  res.json({success:true,data});
}
apiRouter.get('/students/notifications',...studentOnly,notifications);
apiRouter.get('/staff/notifications',...staffOnly,notifications);

const readThrough = validate(z.object({ through:z.number().int().positive().max(2147483647) }));
async function markRead(req,res) {
  await prisma.notification.updateMany({
    where:{userId:req.user.userId,role:req.user.role,id:{lte:req.body.through},isRead:false},data:{isRead:true}
  });
  res.status(204).end();
}
apiRouter.patch('/students/notifications',...studentOnly,readThrough,markRead);
apiRouter.patch('/staff/notifications',...staffOnly,readThrough,markRead);
