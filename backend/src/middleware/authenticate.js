import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/app-error.js';

const unauthorized = () => new AppError(401,'UNAUTHORIZED','Please sign in again.');

export function verifyToken(token) {
  let user;
  try { user = jwt.verify(token,env.JWT_SECRET,{algorithms:['HS256']}); }
  catch { throw unauthorized(); }
  if (!Number.isInteger(user.userId) || !Number.isInteger(user.version) || !user.exp ||
      !['STUDENT','STAFF','ADMINISTRATOR'].includes(user.role)) throw unauthorized();
  return user;
}

export async function requireActive({userId,role,version}) {
  const [account] = await prisma.$queryRaw`
    SELECT 1 FROM account_credentials c
    WHERE c.user_type = ${role}::"UserType" AND c.user_id = ${userId}
      AND c.email_verified AND c.session_version = ${version}
      AND CASE c.user_type
        WHEN 'STAFF' THEN EXISTS(SELECT 1 FROM staff WHERE id = c.user_id AND is_active)
        WHEN 'STUDENT' THEN EXISTS(SELECT 1 FROM student WHERE id = c.user_id AND NOT is_blocked)
        ELSE EXISTS(SELECT 1 FROM administrator WHERE id = c.user_id)
      END`;
  if (!account) throw unauthorized();
}

export function authenticate(req,_res,next) {
  const header = req.get('authorization');
  if (!header?.startsWith('Bearer ')) return next(unauthorized());
  req.user = verifyToken(header.slice(7));
  next();
}
export const authorize = (...roles) => async (req,_res,next) => {
  if (!roles.includes(req.user?.role)) throw new AppError(403,'FORBIDDEN','Access denied.');
  await requireActive(req.user);
  next();
};
