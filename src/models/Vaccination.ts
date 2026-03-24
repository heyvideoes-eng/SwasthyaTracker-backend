import mongoose, { Document, Schema } from 'mongoose';

export interface IVaccination extends Document {
  userId: string;
  vaccineName: string;
  doseNumber: number;
  totalDoses?: number;
  scheduledDate?: string;
  completedDate?: string;
  status: 'scheduled' | 'completed' | 'missed' | 'upcoming';
  facilityName?: string;
  batchNumber?: string;
  administeredBy?: string;
  notes?: string;
}

const VaccinationSchema = new Schema<IVaccination>(
  {
    userId: { type: String, required: true, index: true },
    vaccineName: { type: String, required: true },
    doseNumber: { type: Number, required: true },
    totalDoses: Number,
    scheduledDate: String,
    completedDate: String,
    status: { type: String, enum: ['scheduled', 'completed', 'missed', 'upcoming'], default: 'scheduled' },
    facilityName: String,
    batchNumber: String,
    administeredBy: String,
    notes: String,
  },
  { timestamps: true }
);

export default mongoose.model<IVaccination>('Vaccination', VaccinationSchema);
