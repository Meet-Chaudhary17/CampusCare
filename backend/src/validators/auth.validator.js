import { z } from 'zod';
const email = z.string().trim().toLowerCase().max(150).email();
const password = z.string().max(72).refine(value => Buffer.byteLength(value) <= 72, 'Password exceeds 72 bytes.')
  .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/, 'Use at least 8 characters with uppercase, lowercase, a number and a symbol.');
const common = {
  full_name:z.string().trim().min(2).max(100), email, phone_number:z.string().trim().max(20).optional(),
  block_id:z.coerce.number().int().positive().max(2147483647), password, confirm_password:z.string().max(72)
};
const matches = v => v.password === v.confirm_password;
const mismatch = { path:['confirm_password'], message:'Passwords do not match.' };
const role = z.enum(['CLEANING','ELECTRICAL_MAINTENANCE','PLUMBING','AC_MAINTENANCE','FURNITURE_REPAIR']);
export const studentRegistration = z.object({ ...common,registration_number:z.string().trim().min(1).max(30),
  room_number:z.string().trim().min(1).max(20) }).refine(matches,mismatch);
export const staffRegistration = z.object({ ...common, employee_id:z.string().trim().toUpperCase().min(1).max(50).optional(),
  primary_role:role.optional(),service_role:role.optional() }).strict().refine(matches,mismatch)
  .refine(v => !!(v.primary_role || v.service_role) && (!v.primary_role || !v.service_role || v.primary_role === v.service_role),
    { message:'Choose one service role.' });
const otp = z.string().regex(/^\d{6}$/);
export const emailOtp = z.object({ email,otp,purpose:z.literal('REGISTRATION').default('REGISTRATION') });
export const sendOtp = z.object({ email,purpose:z.enum(['REGISTRATION','PASSWORD_RESET']).default('REGISTRATION') });
export const recovery = z.object({email});
export const reset = z.object({email,otp,newPassword:password});
const input = z.string().min(1).max(256);
export const credentials = z.object({email,password:input});
export const unified = z.object({email:z.string().trim().min(1).max(150),password:input});
export const adminCredentials = z.object({username:z.string().trim().min(1).max(50),password:input});
