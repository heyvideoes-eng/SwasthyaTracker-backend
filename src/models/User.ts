import mongoose, { Document, Schema } from 'mongoose';

export interface IUser extends Document {
  phone: string;
  name?: string;
  dob?: string;
  gender?: 'male' | 'female' | 'other';
  blood_group?: string;
  village?: string;
  district?: string;
  state?: string;
  pincode?: string;
  language?: string;
  ayushmanId?: string;
  aadhaar_last4?: string;
  expoPushToken?: string;
  is_active: boolean;
  otp?: string;
  otpExpiry?: Date;
}

const UserSchema = new Schema<IUser>(
  {
    phone: { type: String, required: true, unique: true },
    name: String,
    dob: String,
    gender: { type: String, enum: ['male', 'female', 'other'] },
    blood_group: String,
    village: String,
    district: String,
    state: String,
    pincode: String,
    language: { type: String, default: 'hindi' },
    ayushmanId: String,
    aadhaar_last4: String,
    expoPushToken: String,
    is_active: { type: Boolean, default: true },
    otp: String,
    otpExpiry: Date,
  },
  { timestamps: true }
);

export default mongoose.model<IUser>('User', UserSchema);
