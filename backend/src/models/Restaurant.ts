import mongoose, { Document, Schema } from 'mongoose';

export interface IRestaurant extends Document {
  _id: mongoose.Types.ObjectId;
  ownerId: mongoose.Types.ObjectId;
  name: string;
  slug: string;
  description: string;
  cuisines: string[];
  address: string;
  city: string;
  state: string;
  location: {
    type: 'Point';
    coordinates: [number, number]; // [longitude, latitude]
  };
  phone: string;
  priceRange: 1 | 2 | 3 | 4;
  coverImage: string;
  gallery: string[];
  openingHours: string;
  isVerified: boolean;
  isDemo: boolean;
  // Dynamically computed from stored Reviews & FoodItems
  overallFoodRating: number;
  totalReviews: number;
  totalDishes: number;
  popularityScore: number;
  createdAt: Date;
  updatedAt: Date;
}

const RestaurantSchema = new Schema<IRestaurant>(
  {
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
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
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
    cuisines: {
      type: [String],
      required: true,
      validate: {
        validator: (val: string[]) => Array.isArray(val) && val.length > 0,
        message: 'At least one cuisine is required',
      },
    },
    address: {
      type: String,
      required: true,
      trim: true,
      maxlength: 250,
    },
    city: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    state: {
      type: String,
      default: '',
      trim: true,
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
        required: true,
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true,
        validate: {
          validator: (coords: number[]) =>
            Array.isArray(coords) &&
            coords.length === 2 &&
            coords[0] >= -180 &&
            coords[0] <= 180 &&
            coords[1] >= -90 &&
            coords[1] <= 90,
          message: 'Coordinates must be [longitude, latitude]',
        },
      },
    },
    phone: {
      type: String,
      default: '',
      trim: true,
    },
    priceRange: {
      type: Number,
      enum: [1, 2, 3, 4],
      default: 2,
    },
    coverImage: {
      type: String,
      required: true,
    },
    gallery: {
      type: [String],
      default: [],
    },
    openingHours: {
      type: String,
      default: '11:00 AM - 11:00 PM',
    },
    isVerified: {
      type: Boolean,
      default: false,
      index: true,
    },
    isDemo: {
      type: Boolean,
      default: false,
      index: true,
    },
    overallFoodRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    totalReviews: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalDishes: {
      type: Number,
      default: 0,
      min: 0,
    },
    popularityScore: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
    collection: 'Restaurants',
  }
);

RestaurantSchema.index({ location: '2dsphere' });
RestaurantSchema.index({ name: 'text', description: 'text', cuisines: 'text', city: 'text' });
RestaurantSchema.index({ city: 1, overallFoodRating: -1 });
RestaurantSchema.index({ popularityScore: -1 });

export const Restaurant = mongoose.model<IRestaurant>('Restaurant', RestaurantSchema);
