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
import { recalculateRestaurantRatings } from '../services/ratingService.js';
import { slugify } from '../utils/slugify.js';

const router = Router();

const createRestaurantSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(10).max(1000),
  cuisines: z.array(z.string().trim().min(2)).min(1),
  address: z.string().trim().min(5).max(250),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().max(80).optional().default(''),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  phone: z.string().trim().max(30).optional().default(''),
  priceRange: z.coerce.number().int().min(1).max(4).default(2),
  coverImage: z.string().trim().min(1),
  openingHours: z.string().trim().max(80).optional().default('11:00 AM - 11:00 PM'),
});

const updateRestaurantSchema = createRestaurantSchema.partial();

router.get('/', async (req, res, next) => {
  try {
    const q = (req.query.q as string | undefined)?.trim() || '';
    const cuisine = (req.query.cuisine as string | undefined)?.trim() || '';
    const city = (req.query.city as string | undefined)?.trim() || '';
    const sort = (req.query.sort as string | undefined) || 'popular';
    const priceRange = req.query.priceRange ? Number(req.query.priceRange) : undefined;
    const lat = req.query.lat ? Number(req.query.lat) : undefined;
    const lng = req.query.lng ? Number(req.query.lng) : undefined;
    const radiusKm = req.query.radiusKm ? Number(req.query.radiusKm) : 25;
    const limit = Math.min(Number(req.query.limit) || 24, 60);

    const filter: Record<string, unknown> = {};

    if (city && city.toLowerCase() !== 'all') {
      filter.city = new RegExp(`^${city.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
    }

    if (cuisine && cuisine.toLowerCase() !== 'all') {
      filter.cuisines = {
        $elemMatch: {
          $regex: new RegExp(cuisine.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'),
        },
      };
    }

    if (priceRange && [1, 2, 3, 4].includes(priceRange)) {
      filter.priceRange = priceRange;
    }

    if (q) {
      const safeRegex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      const matchingFoodRestaurantIds = await FoodItem.distinct('restaurantId', {
        $or: [{ name: safeRegex }, { category: safeRegex }, { cuisine: safeRegex }],
      });
      filter.$or = [
        { name: safeRegex },
        { description: safeRegex },
        { cuisines: safeRegex },
        { city: safeRegex },
        { _id: { $in: matchingFoodRestaurantIds } },
      ];
    }

    let restaurants: Array<Record<string, unknown>> = [];

    const hasGeo =
      typeof lat === 'number' &&
      !Number.isNaN(lat) &&
      typeof lng === 'number' &&
      !Number.isNaN(lng);

    if (hasGeo) {
      const pipeline: mongoose.PipelineStage[] = [
        {
          $geoNear: {
            near: { type: 'Point', coordinates: [lng, lat] },
            distanceField: 'distanceMeters',
            maxDistance: radiusKm * 1000,
            spherical: true,
            query: filter,
          },
        },
        {
          $addFields: {
            distanceKm: { $round: [{ $divide: ['$distanceMeters', 1000] }, 2] },
          },
        },
      ];

      if (sort === 'rating') {
        pipeline.push({ $sort: { overallFoodRating: -1, totalReviews: -1 } });
      } else if (sort === 'reviews') {
        pipeline.push({ $sort: { totalReviews: -1, overallFoodRating: -1 } });
      } else if (sort === 'popular') {
        pipeline.push({ $sort: { popularityScore: -1, overallFoodRating: -1 } });
      } else {
        // default for geo: nearest first
        pipeline.push({ $sort: { distanceMeters: 1 } });
      }

      pipeline.push({ $limit: limit });
      restaurants = await Restaurant.aggregate(pipeline);
    } else {
      let sortOption: Record<string, 1 | -1> = { popularityScore: -1, overallFoodRating: -1 };
      if (sort === 'rating') {
        sortOption = { overallFoodRating: -1, totalReviews: -1 };
      } else if (sort === 'reviews') {
        sortOption = { totalReviews: -1, overallFoodRating: -1 };
      } else if (sort === 'newest') {
        sortOption = { createdAt: -1 };
      }
      restaurants = await Restaurant.find(filter)
        .sort(sortOption)
        .limit(limit)
        .lean();
    }

    // Attach top 3 signature dishes for each restaurant
    const restIds = restaurants.map((r) => r._id);
    const topDishes = await FoodItem.find({
      restaurantId: { $in: restIds },
      isAvailable: true,
    })
      .sort({ averageRating: -1, totalRatings: -1 })
      .lean();

    const dishMap = new Map<string, Array<Record<string, unknown>>>();
    for (const dish of topDishes) {
      const key = String(dish.restaurantId);
      const list = dishMap.get(key) || [];
      if (list.length < 3) {
        list.push(dish);
        dishMap.set(key, list);
      }
    }

    const enriched = restaurants.map((r) => ({
      ...r,
      topDishes: dishMap.get(String(r._id)) || [],
    }));

    res.json({ restaurants: enriched, total: enriched.length });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', optionalAuth, async (req: AuthRequest, res, next) => {
  try {
    const idOrSlug = String(req.params.id);
    const restaurant = mongoose.isValidObjectId(idOrSlug)
      ? await Restaurant.findById(idOrSlug).lean()
      : await Restaurant.findOne({ slug: idOrSlug }).lean();

    if (!restaurant) {
      res.status(404).json({ error: 'Restaurant not found' });
      return;
    }

    const dishSortParam = (req.query.dishSort as string | undefined) || 'rating';
    const category = (req.query.category as string | undefined)?.trim();
    const vegOnly = req.query.vegOnly === 'true';

    const dishFilter: Record<string, unknown> = { restaurantId: restaurant._id };
    if (category && category !== 'All') {
      dishFilter.category = category;
    }
    if (vegOnly) {
      dishFilter.isVeg = true;
    }

    let dishSort: Record<string, 1 | -1> = { averageRating: -1, totalRatings: -1 };
    if (dishSortParam === 'reviews') {
      dishSort = { totalRatings: -1, averageRating: -1 };
    } else if (dishSortParam === 'price_asc') {
      dishSort = { price: 1, averageRating: -1 };
    } else if (dishSortParam === 'popular') {
      dishSort = { popularityScore: -1, averageRating: -1 };
    }

    const [dishes, allCategories, isFavourited, favDishIds] = await Promise.all([
      FoodItem.find(dishFilter).sort(dishSort).lean(),
      FoodItem.distinct('category', { restaurantId: restaurant._id }),
      req.user
        ? Favourite.exists({
            userId: req.user.id,
            targetType: 'restaurant',
            restaurantId: restaurant._id,
          })
        : Promise.resolve(null),
      req.user
        ? Favourite.find({
            userId: req.user.id,
            targetType: 'food',
            restaurantId: restaurant._id,
          }).distinct('foodItemId')
        : Promise.resolve([]),
    ]);

    res.json({
      restaurant,
      dishes,
      categories: allCategories,
      isFavourited: Boolean(isFavourited),
      favouriteDishIds: favDishIds.map((id) => String(id)),
    });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/',
  requireAuth,
  requireRole('owner', 'admin'),
  validateBody(createRestaurantSchema),
  async (req: AuthRequest, res, next) => {
    try {
      const data = req.body;
      const baseSlug = slugify(`${data.name}-${data.city}`);
      const existingCount = await Restaurant.countDocuments({
        slug: new RegExp(`^${baseSlug}`),
      });
      const slug = existingCount > 0 ? `${baseSlug}-${existingCount + 1}` : baseSlug;

      const restaurant = await Restaurant.create({
        ownerId: req.user!.id,
        name: data.name,
        slug,
        description: data.description,
        cuisines: data.cuisines,
        address: data.address,
        city: data.city,
        state: data.state,
        location: {
          type: 'Point',
          coordinates: [data.longitude, data.latitude],
        },
        phone: data.phone,
        priceRange: data.priceRange,
        coverImage: data.coverImage,
        openingHours: data.openingHours,
        isVerified: req.user!.role === 'admin',
        isDemo: false,
      });

      await recalculateRestaurantRatings(restaurant._id);
      res.status(201).json({ restaurant });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/:id',
  requireAuth,
  requireRole('owner', 'admin'),
  validateBody(updateRestaurantSchema),
  async (req: AuthRequest, res, next) => {
    try {
      const restaurant = await Restaurant.findById(req.params.id);
      if (!restaurant) {
        res.status(404).json({ error: 'Restaurant not found' });
        return;
      }

      if (
        req.user!.role !== 'admin' &&
        restaurant.ownerId.toString() !== req.user!.id
      ) {
        res.status(403).json({ error: 'You do not own this restaurant' });
        return;
      }

      const data = req.body;
      const updatePayload: Record<string, unknown> = { ...data };
      if (
        typeof data.latitude === 'number' &&
        typeof data.longitude === 'number'
      ) {
        updatePayload.location = {
          type: 'Point',
          coordinates: [data.longitude, data.latitude],
        };
      }
      delete updatePayload.latitude;
      delete updatePayload.longitude;

      const updated = await Restaurant.findByIdAndUpdate(
        restaurant._id,
        { $set: updatePayload },
        { new: true, runValidators: true }
      );

      res.json({ restaurant: updated });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
