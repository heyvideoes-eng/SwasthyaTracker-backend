import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import cron from 'node-cron';

import authRoutes from './routes/auth';
import usersRoutes from './routes/users';
import healthRoutes from './routes/health';
import vaccinationsRoutes from './routes/vaccinations';
import schemesRoutes from './routes/schemes';
import notificationsRoutes from './routes/notifications';
import appointmentsRoutes from './routes/appointments';
import syncRoutes from './routes/sync';
import ocrRoutes from './routes/ocr';
import chatRoutes from './routes/chat';
import { errorHandler } from './middleware/errorHandler';

import { logger } from './services/logger';
import { sendVaccinationReminders } from './services/push';

const app = express();
const PORT = process.env.PORT || 3001;

// ─── Security Middleware ──────────────────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || '*',
  credentials: true,
}));

// ─── Rate Limiting ────────────────────────────────────────────────────────────
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  message: { error: 'Too many requests. Please try again later.' },
});
const otpLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 5,
  message: { error: 'Too many OTP requests. Please wait 10 minutes.' },
});
app.use('/api/auth/send-otp', otpLimiter);
app.use('/api', limiter);

// ─── Parsers ──────────────────────────────────────────────────────────────────
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('combined', { stream: { write: (msg) => logger.info(msg.trim()) } }));

// ─── Health Check ─────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'Swasthya Tracker Urban Power API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// ─── API Routes ───────────────────────────────────────────────────────────────
app.use('/api/auth',          authRoutes);
app.use('/api/users',         usersRoutes);
app.use('/api/health',        healthRoutes);
app.use('/api/vaccinations',  vaccinationsRoutes);
app.use('/api/schemes',       schemesRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/appointments',  appointmentsRoutes);
app.use('/api/sync',          syncRoutes);
app.use('/api/ocr',           ocrRoutes);
app.use('/api/chat',          chatRoutes);


// ─── 404 Handler ─────────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ─── Error Handler ────────────────────────────────────────────────────────────
app.use(errorHandler);

// ─── Cron Jobs ────────────────────────────────────────────────────────────────
// Every day at 9:00 AM — send vaccination reminders
cron.schedule('0 9 * * *', async () => {
  logger.info('Running vaccination reminder cron job...');
  await sendVaccinationReminders();
});


import { connectDB } from './services/mongodb';

// ... (existing code)

// ─── Start Server ─────────────────────────────────────────────────────────────
const startServer = async () => {
  try {
    await connectDB();
    app.listen(PORT, () => {
      logger.info(`🏥 Slum Health Tracker API running on port ${PORT}`);
      logger.info(`📡 Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

export default app;
