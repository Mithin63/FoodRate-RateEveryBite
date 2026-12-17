import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import {
  AuthRequest,
  optionalAuth,
  requireAuth,
  requireRole,
} from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { Favourite } from '../models/Favourite.js';
import { FoodItem } from '../models/FoodItem.js';
import { Restaurant } from '../models/Restaurant.js';
import { Review } from '../models/Review.js';
import { recalculateRestaurantRatings } from '../services/ratingService.js';
import { slugify } from '../utils/slugify.js';

const router = Router();

const createFoodSchema = z.object({
  restaurantId: z.string().min(1),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(5).max(600),
  category: z.string().trim().min(2).max(60),
  cuisine: z.string().trim().min(2).max(60),
  price: z.coerce.number().positive().max(100000),
  image: z.string().trim().min(1),
  isVeg: z.boolean().default(false),
  isAvailable: z.boolean().default(true),
  tags: z.array(z.string().trim()).optional().default([]),
});

const updateFoodSchema = createFoodSchema.omit({ restaurantId: true }).partial();

router.get('/', async (req, res, next) => {
  try {
    const q = (req.query.q as string | undefined)?.trim() || '';
    const category = (req.query.category as string | undefined)?.trim() || '';
    const cuisine = (req.query.cuisine as string | undefined)?.trim() || '';
    const city = (req.query.city as string | undefined)?.trim() || '';
    const sort = (req.query.sort as string | undefined) || 'rating';
    const vegOnly = req.query.vegOnly === 'true';
    const limit = Math.min(Number(req.query.limit) || 24, 60);

    const filter: Record<string, unknown> = { isAvailable: true };

    if (q) {
      const safeRegex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { name: safeRegex },
        { description: safeRegex },
        { category: safeRegex },
        { cuisine: safeRegex },
        { tags: safeRegex },
      ];
    }

    if (category && category !== 'All') {
      filter.category = new RegExp(
        `^${category.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`,
        'i'
      );
    }

    if (cuisine && cuisine !== 'All') {
      filter.cuisine = new RegExp(
        cuisine.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        'i'
      );
    }

    if (vegOnly) {
      filter.isVeg = true;
    }

    if (city && city.toLowerCase() !== 'all') {
      const cityRestIds = await Restaurant.find({
        city: new RegExp(`^${city.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
      }).distinct('_id');
      filter.restaurantId = { $in: cityRestIds };
    }

    let sortOption: Record<string, 1 | -1> = { averageRating: -1, totalRatings: -1 };
    if (sort === 'popular') {
      sortOption = { popularityScore: -1, averageRating: -1 };
    } else if (sort === 'reviews') {
      sortOption = { totalRatings: -1, averageRating: -1 };
    } else if (sort === 'price_asc') {
      sortOption = { price: 1, averageRating: -1 };
    } else if (sort === 'newest') {
      sortOption = { createdAt: -1 };
    }

    const foods = await FoodItem.find(filter)
      .sort(sortOption)
      .limit(limit)
      .populate('restaurantId', 'name slug city address overallFoodRating isVerified')
      .lean();

    res.json({ foods, total: foods.length });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', optionalAuth, async (req: AuthRequest, res, next) => {
  try {
    const idParam = String(req.params.id);
    if (!mongoose.isValidObjectId(idParam)) {
      res.status(400).json({ error: 'Invalid food item ID' });
      return;
    }

    const food = await FoodItem.findById(idParam)
      .populate('restaurantId')
      .lean();

    if (!food) {
      res.status(404).json({ error: 'Food item not found' });
      return;
    }

    const [reviews, ratingDistribution, isFavourited, userReview] = await Promise.all([
      Review.find({ foodItemId: food._id })
        .sort({ isDemo: 1, createdAt: -1 })
        .populate('userId', 'name avatar city')
        .lean(),
      Review.aggregate([
        { $match: { foodItemId: food._id } },
        { $group: { _id: '$rating', count: { $sum: 1 } } },
      ]),
      req.user
        ? Favourite.exists({
            userId: req.user.id,
            targetType: 'food',
            foodItemId: food._id,
          })
        : Promise.resolve(null),
      req.user
        ? Review.findOne({ userId: req.user.id, foodItemId: food._id }).lean()
        : Promise.resolve(null),
    ]);

    const distribution: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const row of ratingDistribution) {
      distribution[row._id] = row.count;
    }

    // Collect all photos uploaded in reviews
    const reviewPhotos = reviews.flatMap((r) => r.photos || []);

    res.json({
      food,
      reviews,
      distribution,
      reviewPhotos,
      isFavourited: Boolean(isFavourited),
      userReview,
    });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/',
  requireAuth,
  requireRole('owner', 'admin'),
  validateBody(createFoodSchema),
  async (req: AuthRequest, res, next) => {
    try {
      const data = req.body;
      const restaurant = await Restaurant.findById(data.restaurantId);
      if (!restaurant) {
        res.status(404).json({ error: 'Target restaurant not found' });
        return;
      }

      if (
        req.user!.role !== 'admin' &&
        restaurant.ownerId.toString() !== req.user!.id
      ) {
        res.status(403).json({
          error: 'You can only add food items to your own restaurants',
        });
        return;
      }

      const baseSlug = slugify(data.name);
      const count = await FoodItem.countDocuments({
        restaurantId: restaurant._id,
        slug: new RegExp(`^${baseSlug}`),
      });
      const slug = count > 0 ? `${baseSlug}-${count + 1}` : baseSlug;

      const food = await FoodItem.create({
        restaurantId: restaurant._id,
        name: data.name,
        slug,
        description: data.description,
        category: data.category,
        cuisine: data.cuisine,
        price: data.price,
        image: data.image,
        isVeg: data.isVeg,
        isAvailable: data.isAvailable,
        tags: data.tags,
        isDemo: false,
      });

      await recalculateRestaurantRatings(restaurant._id);
      res.status(201).json({ food });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/:id',
  requireAuth,
  requireRole('owner', 'admin'),
  validateBody(updateFoodSchema),
  async (req: AuthRequest, res, next) => {
    try {
      const food = await FoodItem.findById(req.params.id);
      if (!food) {
        res.status(404).json({ error: 'Food item not found' });
        return;
      }

      const restaurant = await Restaurant.findById(food.restaurantId);
      if (
        req.user!.role !== 'admin' &&
        restaurant?.ownerId.toString() !== req.user!.id
      ) {
        res.status(403).json({ error: 'You do not own this food item' });
        return;
      }

      // Explicitly pick only allowed editable fields; ratings cannot be modified by owners
      const allowedUpdates: Record<string, unknown> = {};
      const editableFields = [
        'name',
        'description',
        'category',
        'cuisine',
        'price',
        'image',
        'isVeg',
        'isAvailable',
        'tags',
      ] as const;

      for (const field of editableFields) {
        if (req.body[field] !== undefined) {
          allowedUpdates[field] = req.body[field];
        }
      }

      const updated = await FoodItem.findByIdAndUpdate(
        food._id,
        { $set: allowedUpdates },
        { new: true, runValidators: true }
      );

      res.json({ food: updated });
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/:id',
  requireAuth,
  requireRole('owner', 'admin'),
  async (req: AuthRequest, res, next) => {
    try {
      const food = await FoodItem.findById(req.params.id);
      if (!food) {
        res.status(404).json({ error: 'Food item not found' });
        return;
      }

      const restaurant = await Restaurant.findById(food.restaurantId);
      if (
        req.user!.role !== 'admin' &&
        restaurant?.ownerId.toString() !== req.user!.id
      ) {
        res.status(403).json({ error: 'You do not own this food item' });
        return;
      }

      await Review.deleteMany({ foodItemId: food._id });
      await Favourite.deleteMany({ foodItemId: food._id });
      await FoodItem.findByIdAndDelete(food._id);

      if (restaurant) {
        await recalculateRestaurantRatings(restaurant._id);
      }

      res.json({ message: 'Food item deleted successfully' });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
