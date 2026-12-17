import mongoose, { Document, Schema } from 'mongoose';

export type OwnerVerificationStatus = 'pending' | 'verified' | 'rejected';

export interface IRestaurantOwner extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  businessName: string;
  phone: string;
  fssaiOrLicense?: string;
  verificationStatus: OwnerVerificationStatus;
  notes?: string;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const RestaurantOwnerSchema = new Schema<IRestaurantOwner>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    businessName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 30,
    },
    fssaiOrLicense: {
      type: String,
      trim: true,
      default: '',
    },
    verificationStatus: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      default: 'pending',
      index: true,
    },
    notes: {
      type: String,
      maxlength: 500,
      default: '',
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    collection: 'RestaurantOwners',
  }
);

export const RestaurantOwner = mongoose.model<IRestaurantOwner>(
  'RestaurantOwner',
  RestaurantOwnerSchema
);
