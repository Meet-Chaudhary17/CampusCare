import { authService } from '../services/auth.service.js';
import { asyncHandler } from '../utils/async-handler.js';

const register = method => asyncHandler(async (req,res) => {
  const data = await method(req.body);
  res.status(201).json({success:true,message:'Verification code sent.',data});
});
const login = role => asyncHandler(async (req,res) => {
  res.json({success:true,data:await authService.login(req.body,role)});
});

export const authController = {
  registerStudent:register(authService.registerStudent),
  registerStaff:register(authService.registerStaff),
  loginStudent:login('STUDENT'), loginStaff:login('STAFF'),
  loginAdmin:login('ADMINISTRATOR'), loginUnified:login(),
  sendOtp:asyncHandler(async (req,res) => {
    await authService.sendOtp(req.body);
    res.json({success:true,message:'If the account is eligible, a code will be sent.'});
  }),
  verifyOtp:asyncHandler(async (req,res) => {
    const data = await authService.verifyOtp(req.body);
    res.json({success:true,message:'Email verified.',userType:data.userType});
  }),
  resetPassword:asyncHandler(async (req,res) => {
    await authService.resetPassword(req.body);
    res.json({success:true,message:'Password reset. Please sign in.'});
  }),
  logout:asyncHandler(async (req,res) => {
    await authService.logout(req.user);
    res.json({success:true,message:'Signed out.'});
  })
};
