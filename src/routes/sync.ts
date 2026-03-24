import { Router } from 'express';
import mongoose from 'mongoose';
import User from '../models/User';
import HealthRecord from '../models/HealthRecord';
import Appointment from '../models/Appointment';
import Vaccination from '../models/Vaccination';

const router = Router();

const MODEL_MAP: Record<string, any> = {
  'users': User,
  'health_records': HealthRecord,
  'appointments': Appointment,
  'vaccinations': Vaccination,
};

/**
 * PULL CHANGES
 * Fetches changes since last sync timestamp.
 */
router.get('/pull', async (req, res) => {
  const { lastPulledAt } = req.query;
  const lastTimestamp = lastPulledAt ? new Date(lastPulledAt as string) : new Date(0);
  const currentTimestamp = new Date().toISOString();

  try {
    const changes: any = {};
    
    for (const [key, model] of Object.entries(MODEL_MAP)) {
      const docs = await model.find({
        updatedAt: { $gt: lastTimestamp }
      });

      changes[key] = {
        created: docs.filter((doc: any) => doc.createdAt > lastTimestamp),
        updated: docs.filter((doc: any) => doc.createdAt <= lastTimestamp),
        deleted: [] // Soft delete logic not implemented yet
      };
    }

    res.json({ changes, timestamp: currentTimestamp });
  } catch (error: any) {
    console.error('Pull Error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * PUSH CHANGES
 * Receives local changes and upserts them to MongoDB.
 */
router.post('/push', async (req, res) => {
  const { changes } = req.body;

  try {
    for (const [col, data] of Object.entries(changes as any)) {
      const model = MODEL_MAP[col];
      if (!model) continue;

      const { created, updated, deleted } = data as any;

      // Handle Created & Updated (Upsert)
      const allToUpsert = [...created, ...updated];
      for (const doc of allToUpsert) {
        const id = doc._id || doc.id;
        delete doc._id;
        delete doc.id;

        if (id && mongoose.Types.ObjectId.isValid(id)) {
          await model.findByIdAndUpdate(id, doc, { upsert: true });
        } else {
          await model.create(doc);
        }
      }

      // Handle Deleted
      for (const id of deleted) {
        if (mongoose.Types.ObjectId.isValid(id)) {
          await model.findByIdAndDelete(id);
        }
      }
    }

    res.json({ status: 'ok' });
  } catch (error: any) {
    console.error('Push Error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
