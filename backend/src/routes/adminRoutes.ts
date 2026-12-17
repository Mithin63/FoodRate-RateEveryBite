import { Router } from 'express';
import { z } from 'zod';
import { AuthRequest, requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { FoodItem } from '../models/FoodItem.js';
import { Restaurant } from '../models/Restaurant.js';
import { RestaurantOwner } from '../models/RestaurantOwner.js';
import { Review } from '../models/Review.js';
import { User } from '../models/User.js';

const router = Router();

const verifySchema = z.object({
  status: z.enum(['pending', 'verified', 'rejected']),
  notes: z.string().trim().max(500).optional(),
});

const restaurantVerifySchema = z.object({
  isVerified: z.boolean(),
});

router.use(requireAuth, requireRole('admin'));

router.get('/overview', async (_req: AuthRequest, res, next) => {
  try {
    const [
      totalUsers,
      totalRestaurants,
      totalFoods,
      totalReviews,
      realReviewsCount,
      demoReviewsCount,
      owners,
      restaurants,
      recentReviews,
      users,
    ] = await Promise.all([
      User.countDocuments(),
      Restaurant.countDocuments(),
      FoodItem.countDocuments(),
      Review.countDocuments(),
      Review.countDocuments({ isDemo: false }),
      Review.countDocuments({ isDemo: true }),
      RestaurantOwner.find()
        .sort({ createdAt: -1 })
        .populate('userId', 'name email city')
        .lean(),
      Restaurant.find()
        .sort({ isVerified: 1, createdAt: -1 })
        .populate('ownerId', 'name email')
        .lean(),
      Review.find()
        .sort({ isDemo: 1, createdAt: -1 })
        .limit(30)
        .populate('userId', 'name email avatar')
        .populate('foodItemId', 'name')
        .populate('restaurantId', 'name city')
        .lean(),
      User.find()
        .sort({ createdAt: -1 })
        .limit(30)
        .select('name email role city isDemo createdAt')
        .lean(),
    ]);

    res.json({
      stats: {
        totalUsers,
        totalRestaurants,
        totalFoods,
        totalReviews,
        realReviewsCount,
        demoReviewsCount,
      },
      owners,
      restaurants,
      recentReviews,
      users,
    });
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/owners/:id/verify',
  validateBody(verifySchema),
  async (req, res, next) => {
    try {
      const owner = await RestaurantOwner.findByIdAndUpdate(
        req.params.id,
        {
          $set: {
            verificationStatus: req.body.status,
            ...(req.body.notes !== undefined ? { notes: req.body.notes } : {}),
          },
        },
        { new: true }
      );

      if (!owner) {
        res.status(404).json({ error: 'Restaurant owner profile not found' });
        return;
      }

      if (req.body.status === 'verified') {
        await Restaurant.updateMany(
          { ownerId: owner.userId },
          { $set: { isVerified: true } }
        );
      } else if (req.body.status === 'rejected') {
        await Restaurant.updateMany(
          { ownerId: owner.userId },
          { $set: { isVerified: false } }
        );
      }

      res.json({ owner });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/restaurants/:id/verify',
  validateBody(restaurantVerifySchema),
  async (req, res, next) => {
    try {
      const restaurant = await Restaurant.findByIdAndUpdate(
        req.params.id,
        { $set: { isVerified: req.body.isVerified } },
        { new: true }
      );

      if (!restaurant) {
        res.status(404).json({ error: 'Restaurant not found' });
        return;
      }

      res.json({ restaurant });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
