import { Router } from 'express';
import { z } from 'zod';
import { AuthRequest, requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { Favourite } from '../models/Favourite.js';
import { FoodItem } from '../models/FoodItem.js';
import { Restaurant } from '../models/Restaurant.js';

const router = Router();

const toggleSchema = z.object({
  targetType: z.enum(['restaurant', 'food']),
  restaurantId: z.string().min(1),
  foodItemId: z.string().optional(),
});

router.get('/', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const [restaurantFavs, foodFavs] = await Promise.all([
      Favourite.find({ userId: req.user!.id, targetType: 'restaurant' })
        .sort({ createdAt: -1 })
        .populate('restaurantId')
        .lean(),
      Favourite.find({ userId: req.user!.id, targetType: 'food' })
        .sort({ createdAt: -1 })
        .populate('foodItemId')
        .populate('restaurantId', 'name city overallFoodRating')
        .lean(),
    ]);

    res.json({
      restaurants: restaurantFavs
        .map((f) => f.restaurantId)
        .filter(Boolean),
      foods: foodFavs
        .filter((f) => f.foodItemId)
        .map((f) => ({
          ...(f.foodItemId as unknown as Record<string, unknown>),
          restaurant: f.restaurantId,
        })),
    });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/toggle',
  requireAuth,
  validateBody(toggleSchema),
  async (req: AuthRequest, res, next) => {
    try {
      const { targetType, restaurantId, foodItemId } = req.body;

      if (targetType === 'food') {
        if (!foodItemId) {
          res.status(400).json({ error: 'foodItemId is required for food favourites' });
          return;
        }
        const food = await FoodItem.findById(foodItemId);
        if (!food) {
          res.status(404).json({ error: 'Food item not found' });
          return;
        }

        const existing = await Favourite.findOne({
          userId: req.user!.id,
          targetType: 'food',
          restaurantId: food.restaurantId,
          foodItemId: food._id,
        });

        if (existing) {
          await Favourite.findByIdAndDelete(existing._id);
          res.json({ favourited: false });
          return;
        }

        await Favourite.create({
          userId: req.user!.id,
          targetType: 'food',
          restaurantId: food.restaurantId,
          foodItemId: food._id,
        });
        res.status(201).json({ favourited: true });
        return;
      }

      const restaurant = await Restaurant.findById(restaurantId);
      if (!restaurant) {
        res.status(404).json({ error: 'Restaurant not found' });
        return;
      }

      const existing = await Favourite.findOne({
        userId: req.user!.id,
        targetType: 'restaurant',
        restaurantId: restaurant._id,
        foodItemId: null,
      });

      if (existing) {
        await Favourite.findByIdAndDelete(existing._id);
        res.json({ favourited: false });
        return;
      }

      await Favourite.create({
        userId: req.user!.id,
        targetType: 'restaurant',
        restaurantId: restaurant._id,
        foodItemId: null,
      });
      res.status(201).json({ favourited: true });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
