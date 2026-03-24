import { Router, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { authenticate, AuthRequest } from '../middleware/auth';
import HealthRecord from '../models/HealthRecord';

const router = Router();
router.use(authenticate);

const VALID_TYPES = [
  'blood_pressure', 'blood_sugar', 'weight', 'height',
  'temperature', 'pulse', 'oxygen_saturation', 'hemoglobin',
];

// ─── POST /api/health/records ─────────────────────────────────────────────────
router.post(
  '/records',
  [
    body('recordType').isIn(VALID_TYPES),
    body('value').notEmpty(),
    body('unit').trim().notEmpty(),
    body('recordedAt').optional().isISO8601(),
  ],
  async (req: AuthRequest, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { recordType, value, unit, recordedAt } = req.body;
    try {
      const record = await HealthRecord.create({
        userId: req.userId,
        recordType,
        value: String(value),
        unit,
        recordedAt: recordedAt || new Date().toISOString(),
      });
      return res.status(201).json({ record });
    } catch (error: any) {
      return res.status(500).json({ error: 'Failed to save health record' });
    }
  }
);

// ─── GET /api/health/records ──────────────────────────────────────────────────
router.get('/records', async (req: AuthRequest, res: Response) => {
  try {
    const { recordType, limit = '50' } = req.query as Record<string, string>;
    const query: Record<string, unknown> = { userId: req.userId };
    if (recordType) query.recordType = recordType;

    const records = await HealthRecord.find(query)
      .sort({ recordedAt: -1 })
      .limit(parseInt(limit));

    return res.json({ records });
  } catch (error: any) {
    return res.status(500).json({ error: 'Failed to fetch records' });
  }
});

// ─── GET /api/health/summary ──────────────────────────────────────────────────
router.get('/summary', async (req: AuthRequest, res: Response) => {
  try {
    const summary: Record<string, unknown> = {};
    await Promise.all(
      VALID_TYPES.map(async (type) => {
        const record = await HealthRecord.findOne({ userId: req.userId, recordType: type }).sort({ recordedAt: -1 });
        if (record) summary[type] = record;
      })
    );
    return res.json({ summary });
  } catch (error: any) {
    return res.status(500).json({ error: 'Failed to fetch summary' });
  }
});

// ─── DELETE /api/health/records/:id ──────────────────────────────────────────
router.delete('/records/:id', async (req: AuthRequest, res: Response) => {
  try {
    await HealthRecord.findByIdAndDelete(req.params.id);
    return res.json({ success: true });
  } catch (error: any) {
    return res.status(500).json({ error: 'Failed to delete record' });
  }
});

export default router;
