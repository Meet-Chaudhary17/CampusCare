import { rateLimit } from 'express-rate-limit';

function limiter(limit, windowMs, options = {}) {
  return rateLimit({
    windowMs, limit, standardHeaders:'draft-7', legacyHeaders:false,
    message:{success:false,error:{code:'RATE_LIMITED',message:'Too many requests. Try again later.'}},
    ...options
  });
}
export const apiRateLimiter = limiter(600, 60_000);
export const loginLimiter = limiter(30, 15*60_000, {skipSuccessfulRequests:true});
export const otpLimiter = limiter(30, 10*60_000);
export const verificationLimiter = limiter(50,10*60_000);
const accountKey = req => String(req.body?.email || req.body?.username || '').trim().toLowerCase().slice(0,150);
export const accountLoginLimiter = limiter(10,15*60_000,{keyGenerator:accountKey,skipSuccessfulRequests:true});
export const mailLimiter = limiter(5,10*60_000,{keyGenerator:accountKey});
export const staffMailLimiter = limiter(5,10*60_000,{keyGenerator:req => String(Number(req.params.requestId))});
