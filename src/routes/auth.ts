import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { generateToken } from '../middleware/auth';
import User from '../models/User';
import twilio from 'twilio';

const twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
const router = Router();

// ─── POST /api/auth/send-otp ──────────────────────────────────────────────────
router.post(
  '/send-otp',
  [
    body('phone')
      .trim()
      .matches(/^[6-9]\d{9}$/)
      .withMessage('Enter a valid 10-digit Indian mobile number'),
  ],
  async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { phone } = req.body;
    const formattedPhone = `+91${phone}`;

    try {
      // Generate 6-digit OTP
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 mins

      // Upsert user with OTP
      const user = await User.findOneAndUpdate(
        { phone: formattedPhone },
        { phone: formattedPhone, otp, otpExpiry, is_active: true },
        { upsert: true, new: true }
      );

      // Send OTP via Twilio
      await twilioClient.messages.create({
        body: `Your Swasthya Tracker OTP is: ${otp}. Valid for 10 minutes.`,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: formattedPhone,
      });

      return res.json({
        message: 'OTP sent successfully',
        userId: user._id.toString(),
      });
    } catch (err: any) {
      console.error('Send OTP Error:', err);
      return res.status(500).json({ error: 'Failed to send OTP. ' + (err.message || '') });
    }
  }
);

// ─── POST /api/auth/verify-otp ───────────────────────────────────────────────
router.post(
  '/verify-otp',
  [
    body('phone').trim().matches(/^[6-9]\d{9}$/),
    body('code').trim().isLength({ min: 6, max: 6 }).isNumeric(),
  ],
  async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { phone, code } = req.body;
    const formattedPhone = `+91${phone}`;

    try {
      const user = await User.findOne({ phone: formattedPhone });

      if (!user) {
        return res.status(404).json({ error: 'User not found. Please request OTP first.' });
      }

      if (!user.otp || user.otp !== code) {
        return res.status(401).json({ error: 'Invalid OTP. Please try again.' });
      }

      if (!user.otpExpiry || user.otpExpiry < new Date()) {
        return res.status(401).json({ error: 'OTP has expired. Please request a new one.' });
      }

      // Clear OTP after successful verification
      const isNewUser = !user.name;
      user.otp = undefined;
      user.otpExpiry = undefined;
      await user.save();

      const token = generateToken(user._id.toString(), formattedPhone);

      return res.json({
        token,
        isNewUser,
        user: {
          id: user._id.toString(),
          phone: user.phone,
          name: user.name,
          language: user.language,
          hasProfile: !isNewUser,
        },
      });
    } catch (err: any) {
      console.error('Verify OTP Error:', err);
      return res.status(500).json({ error: 'Verification failed.' });
    }
  }
);

export default router;
