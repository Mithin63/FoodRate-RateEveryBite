import mongoose, { Document, Schema } from 'mongoose';

export type UserRole = 'customer' | 'owner' | 'admin';

export interface IUser extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  email: string;
  passwordHash?: string;
  role: UserRole;
  avatar: string;
  city: string;
  googleId?: string;
  bio?: string;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      select: false,
    },
    role: {
      type: String,
      enum: ['customer', 'owner', 'admin'],
      default: 'customer',
      index: true,
    },
    avatar: {
      type: String,
      default:
        'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=240&q=80',
    },
    city: {
      type: String,
      default: 'Hyderabad',
      trim: true,
    },
    googleId: {
      type: String,
      sparse: true,
      unique: true,
    },
    bio: {
      type: String,
      maxlength: 300,
      default: '',
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    collection: 'Users',
  }
);

export const User = mongoose.model<IUser>('User', UserSchema);
