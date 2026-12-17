import { Router } from 'express';
import { AuthRequest, requireAuth, requireRole } from '../middleware/auth.js';
import { FoodItem } from '../models/FoodItem.js';
import { Restaurant } from '../models/Restaurant.js';
import { RestaurantOwner } from '../models/RestaurantOwner.js';
import { Review } from '../models/Review.js';

const router = Router();

router.get(
  '/dashboard',
  requireAuth,
  requireRole('owner', 'admin'),
  async (req: AuthRequest, res, next) => {
    try {
      const restQuery =
        req.user!.role === 'admin' ? {} : { ownerId: req.user!.id };

      const [restaurants, ownerProfile] = await Promise.all([
        Restaurant.find(restQuery).sort({ createdAt: -1 }).lean(),
        RestaurantOwner.findOne({ userId: req.user!.id }).lean(),
      ]);

      const restIds = restaurants.map((r) => r._id);

      const [foods, reviews] = await Promise.all([
        FoodItem.find({ restaurantId: { $in: restIds } })
          .sort({ popularityScore: -1, averageRating: -1 })
          .populate('restaurantId', 'name city')
          .lean(),
        Review.find({ restaurantId: { $in: restIds } })
          .sort({ isDemo: 1, createdAt: -1 })
          .limit(30)
          .populate('userId', 'name avatar city')
          .populate('foodItemId', 'name image price')
          .populate('restaurantId', 'name')
          .lean(),
      ]);

      const totalReviews = restaurants.reduce((acc, r) => acc + r.totalReviews, 0);
      const ratedDishes = foods.filter((f) => f.totalRatings > 0);
      const avgDishRating =
        ratedDishes.length > 0
          ? Math.round(
              (ratedDishes.reduce((acc, f) => acc + f.averageRating, 0) /
                ratedDishes.length) *
                10
            ) / 10
          : 0;

      res.json({
        ownerProfile,
        stats: {
          totalRestaurants: restaurants.length,
          totalDishes: foods.length,
          totalReviews,
          avgDishRating,
        },
        restaurants,
        foods,
        reviews,
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
