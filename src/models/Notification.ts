import mongoose, { Document, Schema } from 'mongoose';

export interface INotification extends Document {
  userId?: string; // Null for broadcast
  title: string;
  message: string;
  type: 'vaccine' | 'scheme_update' | 'health_alert' | 'government_notice' | 'general';
  isRead: boolean;
  createdAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    userId: { type: String, index: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: { 
      type: String, 
      enum: ['vaccine', 'scheme_update', 'health_alert', 'government_notice', 'general'],
      default: 'general'
    },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model<INotification>('Notification', NotificationSchema);
