import mongoose, { Document, Schema } from 'mongoose';

export interface IAppointment extends Document {
  userId: string;
  title: string;
  dateTime: string;
  ashaWorkerId?: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  notes?: string;
}

const AppointmentSchema = new Schema<IAppointment>(
  {
    userId: { type: String, required: true, index: true },
    title: { type: String, required: true },
    dateTime: { type: String, required: true },
    ashaWorkerId: String,
    status: { type: String, enum: ['scheduled', 'completed', 'cancelled'], default: 'scheduled' },
    notes: String,
  },
  { timestamps: true }
);

export default mongoose.model<IAppointment>('Appointment', AppointmentSchema);
