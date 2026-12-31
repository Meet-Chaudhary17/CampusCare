import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/app-error.js';
import { emailService } from './email.service.js';

const digest = (scope, code) => createHmac('sha256', env.JWT_SECRET)
  .update('campuscare-otp-v1:' + scope + ':' + code).digest('hex');
const expired = () => new AppError(410, 'OTP_EXPIRED', 'Code expired or invalid. Request another code.');

export async function issueOtp({ scope, to, userType, userId = null, purpose, payload = null }) {
  const otp = String(randomInt(100000,1000000));
  const data = { scope, userType, userId, purpose, payload, otpCode:digest(scope,otp),
    expiresAt:new Date(Date.now()+env.OTP_EXPIRY_MINUTES*60000), createdAt:new Date(), attempts:0, verifiedAt:null };
  // One challenge per registration address, account reset or service request.
  await prisma.otpVerification.upsert({ where:{scope}, create:data, update:data });
  try {
    await emailService.sendOtp({ to, purpose, otp });
  } catch (error) {
    await prisma.otpVerification.deleteMany({where:{ scope, otpCode:data.otpCode }});
    throw error;
  }
}

export async function checkOtp(scope, code, expected = {}) {
  const row = await prisma.otpVerification.findUnique({where:{scope}});
  if (!row || row.verifiedAt || row.expiresAt <= new Date() || row.attempts >= 5 ||
      Object.entries(expected).some(([key,value]) => row[key] !== value)) throw expired();
  if (row.otpCode.length !== 64 || !timingSafeEqual(Buffer.from(row.otpCode),Buffer.from(digest(scope,code)))) {
    await prisma.otpVerification.updateMany({
      where:{ id:row.id,otpCode:row.otpCode,verifiedAt:null,attempts:{lt:5} },data:{attempts:{increment:1}}
    });
    throw new AppError(400,'INVALID_OTP','Invalid code.');
  }
  return row;
}

// Consume in the same transaction as the operation, even if requests race a resend.
export async function consumeOtp(tx, row) {
  const now = new Date();
  const changed = await tx.otpVerification.updateMany({
    where:{id:row.id,otpCode:row.otpCode,createdAt:row.createdAt,verifiedAt:null,attempts:{lt:5},expiresAt:{gt:now}},
    data:{verifiedAt:now,payload:null}
  });
  if (!changed.count) throw expired();
}
