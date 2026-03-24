import mongoose, { Document, Schema } from 'mongoose';

export interface IHealthRecord extends Document {
  userId: string;
  recordType: string;
  value: string;
  unit: string;
  recordedAt: string;
}

const HealthRecordSchema = new Schema<IHealthRecord>(
  {
    userId: { type: String, required: true, index: true },
    recordType: { type: String, required: true },
    value: { type: String, required: true },
    unit: { type: String, required: true },
    recordedAt: { type: String, default: () => new Date().toISOString() },
  },
  { timestamps: true }
);

export default mongoose.model<IHealthRecord>('HealthRecord', HealthRecordSchema);
