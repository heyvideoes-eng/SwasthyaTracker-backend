import mongoose, { Document, Schema } from 'mongoose';

export interface IScheme extends Document {
  name: string;
  description: string;
  category?: string;
  eligibility?: string;
  benefits?: string;
  isActive: boolean;
}

const SchemeSchema = new Schema<IScheme>(
  {
    name: { type: String, required: true },
    description: { type: String, required: true },
    category: String,
    eligibility: String,
    benefits: String,
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model<IScheme>('Scheme', SchemeSchema);
