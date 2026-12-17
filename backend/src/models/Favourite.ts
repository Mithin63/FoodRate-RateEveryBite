import mongoose, { Document, Schema } from 'mongoose';

export interface IFavourite extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  targetType: 'restaurant' | 'food';
  restaurantId: mongoose.Types.ObjectId;
  foodItemId?: mongoose.Types.ObjectId;
  createdAt: Date;
}

const FavouriteSchema = new Schema<IFavourite>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    targetType: {
      type: String,
      enum: ['restaurant', 'food'],
      required: true,
    },
    restaurantId: {
      type: Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
    },
    foodItemId: {
      type: Schema.Types.ObjectId,
      ref: 'FoodItem',
      default: null,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'Favourites',
  }
);

FavouriteSchema.index(
  { userId: 1, targetType: 1, restaurantId: 1, foodItemId: 1 },
  { unique: true }
);

export const Favourite = mongoose.model<IFavourite>('Favourite', FavouriteSchema);
