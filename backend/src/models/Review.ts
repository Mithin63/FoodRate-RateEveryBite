import mongoose, { Document, Schema } from 'mongoose';

export interface IReview extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  restaurantId: mongoose.Types.ObjectId;
  foodItemId: mongoose.Types.ObjectId;
  rating: number;
  subRatings: {
    taste: number;
    quantity: number;
    presentation: number;
    valueForMoney: number;
  };
  comment: string;
  photos: string[];
  isDemo: boolean;
  demoAuthorName?: string;
  ownerResponse?: {
    text: string;
    respondedAt: Date;
    ownerId: mongoose.Types.ObjectId;
  };
  createdAt: Date;
  updatedAt: Date;
}

const ReviewSchema = new Schema<IReview>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    restaurantId: {
      type: Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      index: true,
    },
    foodItemId: {
      type: Schema.Types.ObjectId,
      ref: 'FoodItem',
      required: true,
      index: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    subRatings: {
      taste: { type: Number, required: true, min: 1, max: 5 },
      quantity: { type: Number, required: true, min: 1, max: 5 },
      presentation: { type: Number, required: true, min: 1, max: 5 },
      valueForMoney: { type: Number, required: true, min: 1, max: 5 },
    },
    comment: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 1500,
    },
    photos: {
      type: [String],
      default: [],
      validate: {
        validator: (arr: string[]) => arr.length <= 5,
        message: 'Maximum 5 photos per review',
      },
    },
    isDemo: {
      type: Boolean,
      default: false,
      index: true,
    },
    demoAuthorName: {
      type: String,
      trim: true,
    },
    ownerResponse: {
      text: { type: String, trim: true, maxlength: 800 },
      respondedAt: { type: Date },
      ownerId: { type: Schema.Types.ObjectId, ref: 'User' },
    },
  },
  {
    timestamps: true,
    collection: 'Reviews',
  }
);

// Prevent duplicate ratings from the same user for the same dish
ReviewSchema.index({ userId: 1, foodItemId: 1 }, { unique: true });
ReviewSchema.index({ foodItemId: 1, createdAt: -1 });
ReviewSchema.index({ restaurantId: 1, createdAt: -1 });

export const Review = mongoose.model<IReview>('Review', ReviewSchema);
