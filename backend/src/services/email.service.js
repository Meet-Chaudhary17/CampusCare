import { env } from '../config/env.js';
import { AppError } from '../utils/app-error.js';

export const emailService = {
  async sendOtp({ to, purpose, otp }) {
    const failure = new AppError(503, 'EMAIL_UNAVAILABLE', 'Could not deliver the code. Please try again.');
    if (!otp || !env.BREVO_API_KEY || !env.EMAIL_FROM) throw failure;
    const action = { REGISTRATION:'registration', PASSWORD_RESET:'password reset', COMPLETION:'service completion' }[purpose];
    try {
      const response = await fetch('https://api.brevo.com/v3/smtp/email', {
        method:'POST', redirect:'error', signal:AbortSignal.timeout(8000),
        headers:{ 'api-key':env.BREVO_API_KEY, 'Content-Type':'application/json' },
        body:JSON.stringify({
          sender:{ name:'CampusCare', email:env.EMAIL_FROM }, to:[{ email:to }],
          subject:'CampusCare ' + action + ' code',
          textContent:'Your CampusCare ' + action + ' code is ' + otp + '. It expires in 10 minutes.'
        })
      });
      await response.body?.cancel();
      if (!response.ok) throw failure;
    } catch { throw failure; }
  }
};
