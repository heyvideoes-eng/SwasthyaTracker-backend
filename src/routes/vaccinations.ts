import { Router, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { authenticate, AuthRequest } from '../middleware/auth';
import Vaccination from '../models/Vaccination';
import User from '../models/User';

const router = Router();
router.use(authenticate);

const VACCINATION_SCHEDULE = [
  { vaccine: 'BCG', dose: 1, age_weeks: 0, description: 'At birth' },
  { vaccine: 'OPV', dose: 0, age_weeks: 0, description: 'At birth (zero dose)' },
  { vaccine: 'Hepatitis B', dose: 1, age_weeks: 0, description: 'At birth' },
  { vaccine: 'OPV', dose: 1, age_weeks: 6, description: '6 weeks' },
  { vaccine: 'Pentavalent', dose: 1, age_weeks: 6, description: '6 weeks' },
  { vaccine: 'Rotavirus', dose: 1, age_weeks: 6, description: '6 weeks' },
  { vaccine: 'Pneumococcal', dose: 1, age_weeks: 6, description: '6 weeks' },
  { vaccine: 'OPV', dose: 2, age_weeks: 10, description: '10 weeks' },
  { vaccine: 'Pentavalent', dose: 2, age_weeks: 10, description: '10 weeks' },
  { vaccine: 'Rotavirus', dose: 2, age_weeks: 10, description: '10 weeks' },
  { vaccine: 'OPV', dose: 3, age_weeks: 14, description: '14 weeks' },
  { vaccine: 'Pentavalent', dose: 3, age_weeks: 14, description: '14 weeks' },
  { vaccine: 'Rotavirus', dose: 3, age_weeks: 14, description: '14 weeks' },
  { vaccine: 'Pneumococcal', dose: 3, age_weeks: 14, description: '14 weeks' },
  { vaccine: 'Measles & Rubella', dose: 1, age_weeks: 39, description: '9 months' },
  { vaccine: 'JE', dose: 1, age_weeks: 39, description: '9 months (endemic areas)' },
  { vaccine: 'Vitamin A', dose: 1, age_weeks: 39, description: '9 months' },
  { vaccine: 'DPT Booster', dose: 1, age_weeks: 75, description: '18 months' },
  { vaccine: 'Measles & Rubella', dose: 2, age_weeks: 75, description: '18 months' },
  { vaccine: 'OPV Booster', dose: 1, age_weeks: 75, description: '18 months' },
  { vaccine: 'DPT Booster', dose: 2, age_weeks: 260, description: '5 years' },
  { vaccine: 'TT', dose: 1, age_weeks: 520, description: '10 years' },
  { vaccine: 'TT', dose: 2, age_weeks: 833, description: '16 years' },
];

// ─── GET /api/vaccinations ────────────────────────────────────────────────────
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const vaccinations = await Vaccination.find({ userId: req.userId }).sort({ scheduledDate: 1 });
    return res.json({ vaccinations });
  } catch (error: any) {
    return res.status(500).json({ error: 'Failed to fetch vaccinations' });
  }
});

// ─── GET /api/vaccinations/schedule ──────────────────────────────────────────
router.get('/schedule', async (req: AuthRequest, res: Response) => {
  try {
    const user = await User.findById(req.userId).select('dob');
    if (!user?.dob) {
      return res.json({ schedule: VACCINATION_SCHEDULE, note: 'Add your date of birth to get personalised dates.' });
    }
    const dob = new Date(user.dob);
    const personalizedSchedule = VACCINATION_SCHEDULE.map((v) => {
      const dueDate = new Date(dob);
      dueDate.setDate(dob.getDate() + v.age_weeks * 7);
      return { ...v, due_date: dueDate.toISOString().split('T')[0], is_past: dueDate < new Date() };
    });
    return res.json({ schedule: personalizedSchedule, dob: user.dob });
  } catch (error: any) {
    return res.status(500).json({ error: 'Failed to generate schedule' });
  }
});

// ─── POST /api/vaccinations ───────────────────────────────────────────────────
router.post(
  '/',
  [
    body('vaccineName').trim().notEmpty(),
    body('doseNumber').isInt({ min: 0 }),
    body('scheduledDate').optional().isISO8601(),
    body('status').optional().isIn(['scheduled', 'completed', 'missed', 'upcoming']),
  ],
  async (req: AuthRequest, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    try {
      const vaccination = await Vaccination.create({ userId: req.userId, ...req.body });
      return res.status(201).json({ vaccination });
    } catch (error: any) {
      return res.status(500).json({ error: 'Failed to save vaccination' });
    }
  }
);

// ─── POST /api/vaccinations/:id/complete ──────────────────────────────────────
router.post('/:id/complete', async (req: AuthRequest, res: Response) => {
  const { completedDate, facilityName, batchNumber } = req.body;
  try {
    const vaccination = await Vaccination.findByIdAndUpdate(
      req.params.id,
      { status: 'completed', completedDate: completedDate || new Date().toISOString().split('T')[0], facilityName, batchNumber },
      { new: true }
    );
    if (!vaccination) return res.status(404).json({ error: 'Vaccination not found' });
    return res.json({ vaccination });
  } catch (error: any) {
    return res.status(500).json({ error: 'Failed to update vaccination' });
  }
});

// ─── PUT /api/vaccinations/:id ────────────────────────────────────────────────
router.put('/:id', async (req: AuthRequest, res: Response) => {
  const allowedFields = ['vaccineName', 'doseNumber', 'scheduledDate', 'completedDate', 'facilityName', 'batchNumber', 'status', 'notes'];
  const updates: Record<string, unknown> = {};
  allowedFields.forEach((f) => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });

  try {
    const vaccination = await Vaccination.findByIdAndUpdate(req.params.id, updates, { new: true });
    return res.json({ vaccination });
  } catch (error: any) {
    return res.status(500).json({ error: 'Failed to update vaccination' });
  }
});

export default router;
