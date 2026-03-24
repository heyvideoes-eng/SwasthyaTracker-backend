import axios from 'axios';

import { logger } from './logger';

const OTP_EXPIRY_MINUTES = 10;

// In development/test mode, log OTP instead of sending SMS
const isDev = process.env.NODE_ENV !== 'production';

function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export async function sendOTP(phone: string): Promise<{ success: boolean; message: string }> {
  const code = generateOTP();
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000).toISOString();

  // With Appwrite, OTP creation is handled by the SDK.
  // This function is now just a fallback logger or custom SMS sender for non-auth alerts

  if (isDev) {
    // Development: just log OTP (no real SMS sent)
    logger.info(`[DEV] OTP for ${phone}: ${code}`);
    return { success: true, message: `OTP sent (dev mode — check server logs)` };
  }

  // Production: send via MSG91
  try {
    const smsProvider = process.env.SMS_PROVIDER || 'msg91';

    if (smsProvider === 'msg91') {
      await axios.post('https://api.msg91.com/api/v5/otp', {
        template_id: process.env.MSG91_TEMPLATE_ID,
        mobile: `91${phone}`,
        otp: code,
      }, {
        headers: {
          authkey: process.env.MSG91_AUTH_KEY,
          'Content-Type': 'application/json',
        },
      });
    }

    return { success: true, message: 'OTP sent successfully' };
  } catch (err) {
    logger.error(`SMS send failed for ${phone}:`, err);
    throw new Error('Failed to send OTP via SMS');
  }
}

export async function verifyOTP(phone: string, code: string): Promise<boolean> {
  // Legacy function. Appwrite directly verifies OTPs via account.createSession()
  // Keep this here temporarily if we decide to build a custom login flow bypassing Appwrite Auth
  return false;
}
