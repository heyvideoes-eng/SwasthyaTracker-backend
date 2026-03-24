import { Router, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { authenticate, AuthRequest } from '../middleware/auth';
import Notification from '../models/Notification';
import { sendBroadcastNotification } from '../services/push';

const router = Router();
router.use(authenticate);

// ─── GET /api/notifications — Fetch user notifications ───────────────────────
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const limit = parseInt(req.query.limit as string || '30');
    
    // Fetch notifications for the user OR broadcast notifications (userId is null)
    const notifications = await Notification.find({
      $or: [
        { userId: req.userId },
        { userId: { $exists: false } },
        { userId: null }
      ]
    })
    .sort({ createdAt: -1 })
    .limit(limit);

    return res.json({ notifications });
  } catch (error: any) {
    console.error('Fetch Notifications Error:', error);
    return res.status(500).json({ error: 'Failed to fetch notifications' });
  }
});

// ─── GET /api/notifications/unread-count — Unread count ──────────────────────
router.get('/unread-count', async (req: AuthRequest, res: Response) => {
  try {
    const count = await Notification.countDocuments({
      $or: [
        { userId: req.userId },
        { userId: { $exists: false } },
        { userId: null }
      ],
      isRead: false
    });

    return res.json({ count });
  } catch (error: any) {
    return res.json({ count: 0 });
  }
});

// ─── PUT /api/notifications/:id/read — Mark as read ──────────────────────────
router.put('/:id/read', async (req: AuthRequest, res: Response) => {
  try {
    await Notification.findByIdAndUpdate(req.params.id, { isRead: true });
    return res.json({ success: true });
  } catch (error: any) {
    return res.status(500).json({ error: 'Failed' });
  }
});

// ─── PUT /api/notifications/read-all — Mark all as read ──────────────────────
router.put('/read-all', async (req: AuthRequest, res: Response) => {
  try {
    await Notification.updateMany(
      { userId: req.userId, isRead: false },
      { isRead: true }
    );
    return res.json({ success: true });
  } catch (error: any) {
    return res.status(500).json({ error: 'Failed' });
  }
});

// ─── POST /api/notifications/broadcast — Admin broadcast (internal use) ───────
router.post(
  '/broadcast',
  [
    body('title').trim().notEmpty(),
    body('body').trim().notEmpty(),
    body('type').optional().isIn(['scheme_update', 'health_alert', 'government_notice', 'general']),
  ],
  async (req: AuthRequest, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { title, body: bodyText, type = 'general' } = req.body;
    
    try {
      // Create broadcast record in DB
      await Notification.create({
        title,
        message: bodyText,
        type,
        isRead: false
        // userId remains null for broadcast
      });

      await sendBroadcastNotification(title, bodyText, type);
      return res.json({ success: true, message: 'Broadcast sent to all users' });
    } catch (error: any) {
      console.error('Broadcast Error:', error);
      return res.status(500).json({ error: 'Failed to send broadcast' });
    }
  }
);

export default router;
