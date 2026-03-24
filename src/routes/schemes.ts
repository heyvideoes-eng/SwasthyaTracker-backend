import { Router, Response, Request } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import Scheme from '../models/Scheme';
import User from '../models/User';
import mongoose from 'mongoose';

const router = Router();

// ─── GET /api/schemes — All active government schemes ─────────────────────────
router.get('/', async (req: Request, res: Response) => {
  try {
    const { category } = req.query;
    const query: any = { isActive: true };
    
    if (category) {
      query.category = category as string;
    }

    const schemes = await Scheme.find(query).sort({ name: 1 });

    return res.json({ schemes });
  } catch (error: any) {
    console.error('Fetch Schemes Error:', error);
    return res.status(500).json({ error: 'Failed to fetch schemes' });
  }
});

// ─── GET /api/schemes/eligible — Schemes filtered by user profile ─────────────
router.get('/eligible', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const user = await User.findById(req.userId);

    const allSchemes = await Scheme.find({ isActive: true });

    // Simple eligibility filter by category based on profile
    let eligible = allSchemes;

    if (user) {
      const age = user.dob
        ? Math.floor((Date.now() - new Date(user.dob).getTime()) / (365.25 * 24 * 3600 * 1000))
        : null;

      eligible = allSchemes.filter((s) => {
        if (s.category === 'maternal' && user.gender !== 'female') return false;
        if (s.category === 'child' && age !== null && age > 18) return false;
        if (s.category === 'elderly' && age !== null && age < 60) return false;
        return true;
      });
    }

    return res.json({ schemes: eligible, profile_used: !!user });
  } catch (error: any) {
    console.error('Fetch Eligible Schemes Error:', error);
    return res.status(500).json({ error: 'Error calculating eligibility' });
  }
});

import UserScheme from '../models/UserScheme';

// ... (existing code)

// ─── POST /api/schemes/:id/enroll — Mark a scheme enrollment ──────────────────
router.post('/:id/enroll', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id: schemeId } = req.params;
    const userId = req.userId!;

    const enrollment = await UserScheme.findOneAndUpdate(
      { userId, schemeId },
      { userId, schemeId, enrollmentStatus: 'applied' },
      { upsert: true, new: true }
    );

    return res.json({ enrollment });
  } catch (error: any) {
    console.error('Enroll Error:', error);
    return res.status(500).json({ error: 'Failed to enroll' });
  }
});

// ─── GET /api/schemes/ayushman/check — Ayushman eligibility check ─────────────
router.get('/ayushman/check', authenticate, async (req: AuthRequest, res: Response) => {
  const isEligible = Math.random() > 0.3; // 70% eligible for demo
  return res.json({
    eligible: isEligible,
    source: 'stub',
    message: isEligible
      ? 'You appear to be eligible for Ayushman Bharat (PMJAY). Visit your nearest empanelled hospital with your Aadhaar card.'
      : 'Based on available data, you may not be listed. Please visit your nearest Common Service Centre (CSC) to verify.',
    helpline: '14555',
  });
});

export default router;
