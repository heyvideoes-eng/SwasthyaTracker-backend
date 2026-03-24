import { Router, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { authenticate, AuthRequest } from '../middleware/auth';
import Appointment from '../models/Appointment';

const router = Router();
router.use(authenticate);

// ─── GET /api/appointments ────────────────────────────────────────────────────
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const appointments = await Appointment.find({ userId: req.userId }).sort({ dateTime: 1 });
    return res.json({ appointments });
  } catch (error: any) {
    return res.status(500).json({ error: 'Failed to fetch appointments' });
  }
});

// ─── POST /api/appointments ───────────────────────────────────────────────────
router.post(
  '/',
  [
    body('title').trim().notEmpty(),
    body('dateTime').isISO8601(),
    body('notes').optional().trim(),
  ],
  async (req: AuthRequest, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    try {
      const appointment = await Appointment.create({ userId: req.userId, ...req.body });
      return res.status(201).json({ appointment });
    } catch (error: any) {
      return res.status(500).json({ error: 'Failed to create appointment' });
    }
  }
);

// ─── PUT /api/appointments/:id/status ────────────────────────────────────────
router.put('/:id/status', async (req: AuthRequest, res: Response) => {
  const { status } = req.body;
  if (!['scheduled', 'completed', 'cancelled'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }
  try {
    const appointment = await Appointment.findByIdAndUpdate(req.params.id, { status }, { new: true });
    return res.json({ appointment });
  } catch (error: any) {
    return res.status(500).json({ error: 'Failed to update appointment' });
  }
});

// ─── DELETE /api/appointments/:id ─────────────────────────────────────────────
router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    await Appointment.findByIdAndDelete(req.params.id);
    return res.json({ success: true });
  } catch (error: any) {
    return res.status(500).json({ error: 'Failed to delete appointment' });
  }
});

export default router;
