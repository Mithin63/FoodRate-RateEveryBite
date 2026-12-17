import mongoose from 'mongoose';
import { FoodItem } from '../models/FoodItem.js';
import { Restaurant } from '../models/Restaurant.js';
import { Review } from '../models/Review.js';
import { roundOne, roundTwo } from '../utils/slugify.js';

/**
 * Dynamically recalculates a FoodItem's ratings and its parent Restaurant's
 * overall food rating strictly from stored Review documents in MongoDB.
 */
export async function recalculateFoodAndRestaurantRatings(
  foodItemId: mongoose.Types.ObjectId | string,
  restaurantId?: mongoose.Types.ObjectId | string
): Promise<void> {
  const foodObjId = new mongoose.Types.ObjectId(foodItemId);

  const foodStats = await Review.aggregate([
    { $match: { foodItemId: foodObjId } },
    {
      $group: {
        _id: '$foodItemId',
        totalRatings: { $sum: 1 },
        avgRating: { $avg: '$rating' },
        avgTaste: { $avg: '$subRatings.taste' },
        avgQuantity: { $avg: '$subRatings.quantity' },
        avgPresentation: { $avg: '$subRatings.presentation' },
        avgValueForMoney: { $avg: '$subRatings.valueForMoney' },
      },
    },
  ]);

  const foodDoc = await FoodItem.findById(foodObjId).select('restaurantId');
  const resolvedRestaurantId = restaurantId
    ? new mongoose.Types.ObjectId(restaurantId)
    : foodDoc?.restaurantId;

  if (foodDoc) {
    if (foodStats.length > 0) {
      const s = foodStats[0];
      // Popularity balances average rating with review volume (log-scaled)
      const popularityScore = roundTwo(
        s.avgRating * Math.log10(s.totalRatings + 1) * 10 + s.totalRatings * 0.5
      );
      await FoodItem.findByIdAndUpdate(foodObjId, {
        averageRating: roundOne(s.avgRating),
        totalRatings: s.totalRatings,
        avgTaste: roundOne(s.avgTaste),
        avgQuantity: roundOne(s.avgQuantity),
        avgPresentation: roundOne(s.avgPresentation),
        avgValueForMoney: roundOne(s.avgValueForMoney),
        popularityScore,
      });
    } else {
      await FoodItem.findByIdAndUpdate(foodObjId, {
        averageRating: 0,
        totalRatings: 0,
        avgTaste: 0,
        avgQuantity: 0,
        avgPresentation: 0,
        avgValueForMoney: 0,
        popularityScore: 0,
      });
    }
  }

  if (resolvedRestaurantId) {
    await recalculateRestaurantRatings(resolvedRestaurantId);
  }
}

export async function recalculateRestaurantRatings(
  restaurantId: mongoose.Types.ObjectId | string
): Promise<void> {
  const restObjId = new mongoose.Types.ObjectId(restaurantId);

  const [reviewStats, totalDishes] = await Promise.all([
    Review.aggregate([
      { $match: { restaurantId: restObjId } },
      {
        $group: {
          _id: '$restaurantId',
          totalReviews: { $sum: 1 },
          avgRating: { $avg: '$rating' },
        },
      },
    ]),
    FoodItem.countDocuments({ restaurantId: restObjId }),
  ]);

  if (reviewStats.length > 0) {
    const r = reviewStats[0];
    const popularityScore = roundTwo(
      r.avgRating * Math.log10(r.totalReviews + 1) * 12 + r.totalReviews * 0.4
    );
    await Restaurant.findByIdAndUpdate(restObjId, {
      overallFoodRating: roundOne(r.avgRating),
      totalReviews: r.totalReviews,
      totalDishes,
      popularityScore,
    });
  } else {
    await Restaurant.findByIdAndUpdate(restObjId, {
      overallFoodRating: 0,
      totalReviews: 0,
      totalDishes,
      popularityScore: 0,
    });
  }
}

export async function recalculateAllRatings(): Promise<void> {
  const foods = await FoodItem.find().select('_id restaurantId');
  for (const food of foods) {
    await recalculateFoodAndRestaurantRatings(food._id, food.restaurantId);
  }
  const restaurants = await Restaurant.find().select('_id');
  for (const rest of restaurants) {
    await recalculateRestaurantRatings(rest._id);
  }
}
