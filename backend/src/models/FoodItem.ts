import mongoose, { Document, Schema } from 'mongoose';

export interface IFoodItem extends Document {
  _id: mongoose.Types.ObjectId;
  restaurantId: mongoose.Types.ObjectId;
  name: string;
  slug: string;
  description: string;
  category: string;
  cuisine: string;
  price: number;
  image: string;
  isVeg: boolean;
  isAvailable: boolean;
  tags: string[];
  isDemo: boolean;
  // Dynamically calculated from stored Reviews
  averageRating: number;
  totalRatings: number;
  avgTaste: number;
  avgQuantity: number;
  avgPresentation: number;
  avgValueForMoney: number;
  popularityScore: number;
  createdAt: Date;
  updatedAt: Date;
}

const FoodItemSchema = new Schema<IFoodItem>(
  {
    restaurantId: {
      type: Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    slug: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 600,
    },
    category: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    cuisine: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    price: {
      type: Number,
      required: true,
      min: 1,
      max: 100000,
    },
    image: {
      type: String,
      required: true,
    },
    isVeg: {
      type: Boolean,
      default: false,
      index: true,
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    tags: {
      type: [String],
      default: [],
    },
    isDemo: {
      type: Boolean,
      default: false,
      index: true,
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    totalRatings: {
      type: Number,
      default: 0,
      min: 0,
    },
    avgTaste: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    avgQuantity: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    avgPresentation: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    avgValueForMoney: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    popularityScore: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
    collection: 'FoodItems',
  }
);

FoodItemSchema.index({ restaurantId: 1, slug: 1 }, { unique: true });
FoodItemSchema.index({ name: 'text', description: 'text', category: 'text', cuisine: 'text' });
FoodItemSchema.index({ averageRating: -1, totalRatings: -1 });
FoodItemSchema.index({ popularityScore: -1 });

export const FoodItem = mongoose.model<IFoodItem>('FoodItem', FoodItemSchema);
