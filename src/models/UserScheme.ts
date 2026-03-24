import mongoose, { Document, Schema } from 'mongoose';

export interface IUserScheme extends Document {
  userId: string;
  schemeId: string;
  enrollmentStatus: 'applied' | 'verified' | 'rejected' | 'completed';
  appliedAt: Date;
}

const UserSchemeSchema = new Schema<IUserScheme>(
  {
    userId: { type: String, required: true, index: true },
    schemeId: { type: String, required: true, index: true },
    enrollmentStatus: { 
      type: String, 
      enum: ['applied', 'verified', 'rejected', 'completed'],
      default: 'applied'
    },
    appliedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Ensure a user can only apply for a specific scheme once
UserSchemeSchema.index({ userId: 1, schemeId: 1 }, { unique: true });

export default mongoose.model<IUserScheme>('UserScheme', UserSchemeSchema);
