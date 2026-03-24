import { Router, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { authenticate, AuthRequest } from '../middleware/auth';
import User from '../models/User';

const router = Router();
router.use(authenticate);

// ─── GET /api/users/profile ───────────────────────────────────────────────────
router.get('/profile', async (req: AuthRequest, res: Response) => {
  try {
    const user = await User.findById(req.userId).select('-otp -otpExpiry');
    if (!user) return res.status(404).json({ error: 'User not found' });
    return res.json({ user });
  } catch (error: any) {
    return res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

// ─── PUT /api/users/profile ───────────────────────────────────────────────────
router.put(
  '/profile',
  [
    body('name').optional().trim().isLength({ min: 2, max: 100 }),
    body('dob').optional().isISO8601(),
    body('gender').optional().isIn(['male', 'female', 'other']),
    body('aadhaar_last4').optional().isLength({ min: 4, max: 4 }).isNumeric(),
    body('village').optional().trim(),
    body('district').optional().trim(),
    body('state').optional().trim(),
    body('pincode').optional().isLength({ min: 6, max: 6 }).isNumeric(),
    body('language').optional().isIn(['hindi', 'marathi', 'english']),
    body('blood_group').optional().isIn(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']),
    body('ayushmanId').optional().trim(),
  ],
  async (req: AuthRequest, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const allowedFields = [
      'name', 'dob', 'gender', 'aadhaar_last4', 'ayushmanId',
      'village', 'district', 'state', 'pincode', 'language', 'blood_group',
    ];
    const updates: Record<string, unknown> = {};
    allowedFields.forEach((f) => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });

    try {
      const user = await User.findByIdAndUpdate(req.userId, updates, { new: true }).select('-otp -otpExpiry');
      return res.json({ user });
    } catch (error: any) {
      return res.status(500).json({ error: 'Failed to update profile' });
    }
  }
);

// ─── PUT /api/users/push-token ────────────────────────────────────────────────
router.put('/push-token', async (req: AuthRequest, res: Response) => {
  const { expoPushToken } = req.body;
  if (!expoPushToken) return res.status(400).json({ error: 'expoPushToken required' });

  try {
    await User.findByIdAndUpdate(req.userId, { expoPushToken });
    return res.json({ success: true });
  } catch (error: any) {
    return res.status(500).json({ error: 'Failed to update push token' });
  }
});

export default router;
