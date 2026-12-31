import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { randomBytes } from 'node:crypto';
import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/app-error.js';
import { AuthRepository } from '../repositories/auth.repository.js';
import { checkOtp, consumeOtp, issueOtp } from './otp.js';

const repository = new AuthRepository(prisma);
const dummyHash = bcrypt.hash(randomBytes(32).toString('hex'), 10);
const invalid = () => new AppError(401,'INVALID_CREDENTIALS','Invalid credentials.');

async function register(userType, {password,confirm_password:_,service_role,...profile}) {
  const [existing, passwordHash] = await Promise.all([repository.findCredential(profile.email),bcrypt.hash(password,10)]);
  if (existing) throw new AppError(409,'EMAIL_EXISTS','An account already exists. Sign in or reset your password.');
  const payload = JSON.stringify({...profile,primary_role:profile.primary_role || service_role,passwordHash});
  await issueOtp({scope:'register:'+profile.email,to:profile.email,userType,purpose:'REGISTRATION',payload});
  return {email:profile.email};
}

export const authService = {
  registerStudent: data => register('STUDENT',data),
  registerStaff: data => register('STAFF',data),

  async login({email,username,password}, requiredRole) {
    const row = await repository.loginRecord(username || email);
    const valid = await bcrypt.compare(password,row?.passwordHash || await dummyHash);
    if (!valid || !row || (requiredRole && row.role !== requiredRole)) throw invalid();
    if (!row.verified || !row.active) throw new AppError(403,'ACCOUNT_INACTIVE','Verify your email and confirm account approval.');
    const {id,name,role,blockId,roomNumber,serviceRole,version} = row;
    const token = jwt.sign({userId:id,role,version},env.JWT_SECRET,{algorithm:'HS256',expiresIn:env.JWT_EXPIRES_IN});
    const user = {id,name,role};
    if (blockId) Object.assign(user,{blockId,block:{id:blockId,name:row.block.replace(/block/ig,'').trim()}});
    if (roomNumber) user.roomNumber = roomNumber;
    if (serviceRole) user.serviceRole = serviceRole;
    return {token,user};
  },

  async sendOtp({email,purpose}) {
    if (purpose === 'REGISTRATION') {
      const scope = 'register:'+email;
      const record = await prisma.otpVerification.findUnique({where:{scope}});
      if (record?.payload && !record.verifiedAt && record.expiresAt > new Date()) {
        await issueOtp({scope,to:email,userType:record.userType,purpose,payload:record.payload});
      }
      return;
    }
    const account = await repository.findCredential(email);
    if (!account?.emailVerified || account.userType === 'ADMINISTRATOR') return;
    await issueOtp({scope:'reset:'+email,to:email,userType:account.userType,userId:account.userId,purpose:'PASSWORD_RESET'});
  },

  async verifyOtp({email,otp}) {
    const record = await checkOtp('register:'+email,otp,{purpose:'REGISTRATION'});
    await repository.createVerifiedUser(record);
    return {userType:record.userType};
  },

  async resetPassword({email,otp,newPassword}) {
    const record = await checkOtp('reset:'+email,otp,{purpose:'PASSWORD_RESET'});
    const passwordHash = await bcrypt.hash(newPassword,10);
    await prisma.$transaction(async tx => {
      await consumeOtp(tx,record);
      await tx.accountCredential.update({
        where:{email,userType:record.userType,userId:record.userId},
        data:{passwordHash,lastPasswordChange:new Date(),sessionVersion:{increment:1}}
      });
    });
  },

  logout: ({userId,role,version}) => prisma.accountCredential.updateMany({
    where:{userType:role,userId,sessionVersion:version},data:{sessionVersion:{increment:1}}
  })
};
