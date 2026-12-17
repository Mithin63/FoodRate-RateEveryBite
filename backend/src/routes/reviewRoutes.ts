import { Router } from 'express';
import { z } from 'zod';
import { AuthRequest, requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { FoodItem } from '../models/FoodItem.js';
import { Restaurant } from '../models/Restaurant.js';
import { Review } from '../models/Review.js';
import { recalculateFoodAndRestaurantRatings } from '../services/ratingService.js';

const router = Router();

const createReviewSchema = z.object({
  foodItemId: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  subRatings: z.object({
    taste: z.coerce.number().int().min(1).max(5),
    quantity: z.coerce.number().int().min(1).max(5),
    presentation: z.coerce.number().int().min(1).max(5),
    valueForMoney: z.coerce.number().int().min(1).max(5),
  }),
  comment: z.string().trim().min(5).max(1500),
  photos: z.array(z.string().trim().min(1)).max(5).optional().default([]),
});

const updateReviewSchema = createReviewSchema
  .omit({ foodItemId: true })
  .partial();

const ownerResponseSchema = z.object({
  text: z.string().trim().min(2).max(800),
});

router.get('/recent', async (req, res, next) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 8, 30);
    const reviews = await Review.find()
      .sort({ isDemo: 1, createdAt: -1 })
      .limit(limit)
      .populate('userId', 'name avatar city')
      .populate('foodItemId', 'name image averageRating totalRatings price')
      .populate('restaurantId', 'name city')
      .lean();

    res.json({ reviews });
  } catch (err) {
    next(err);
  }
});

router.get('/my', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const reviews = await Review.find({ userId: req.user!.id })
      .sort({ updatedAt: -1 })
      .populate('foodItemId', 'name image price averageRating totalRatings')
      .populate('restaurantId', 'name city address')
      .lean();

    res.json({ reviews });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/',
  requireAuth,
  validateBody(createReviewSchema),
  async (req: AuthRequest, res, next) => {
    try {
      const { foodItemId, rating, subRatings, comment, photos } = req.body;

      const food = await FoodItem.findById(foodItemId);
      if (!food) {
        res.status(404).json({ error: 'Food item not found' });
        return;
      }

      const existing = await Review.findOne({
        userId: req.user!.id,
        foodItemId: food._id,
      });

      if (existing) {
        res.status(409).json({
          error:
            'You have already rated this dish. Edit your existing review instead.',
          existingReviewId: existing._id.toString(),
        });
        return;
      }

      const review = await Review.create({
        userId: req.user!.id,
        restaurantId: food.restaurantId,
        foodItemId: food._id,
        rating,
        subRatings,
        comment,
        photos,
        isDemo: false,
      });

      await recalculateFoodAndRestaurantRatings(food._id, food.restaurantId);

      const populated = await Review.findById(review._id)
        .populate('userId', 'name avatar city')
        .lean();

      res.status(201).json({ review: populated });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/:id',
  requireAuth,
  validateBody(updateReviewSchema),
  async (req: AuthRequest, res, next) => {
    try {
      const review = await Review.findById(req.params.id);
      if (!review) {
        res.status(404).json({ error: 'Review not found' });
        return;
      }

      if (review.userId.toString() !== req.user!.id) {
        res.status(403).json({ error: 'You can only edit your own reviews' });
        return;
      }

      if (req.body.rating !== undefined) review.rating = req.body.rating;
      if (req.body.subRatings !== undefined) {
        review.subRatings = {
          taste: req.body.subRatings.taste ?? review.subRatings.taste,
          quantity: req.body.subRatings.quantity ?? review.subRatings.quantity,
          presentation:
            req.body.subRatings.presentation ?? review.subRatings.presentation,
          valueForMoney:
            req.body.subRatings.valueForMoney ?? review.subRatings.valueForMoney,
        };
      }
      if (req.body.comment !== undefined) review.comment = req.body.comment;
      if (req.body.photos !== undefined) review.photos = req.body.photos;

      await review.save();
      await recalculateFoodAndRestaurantRatings(
        review.foodItemId,
        review.restaurantId
      );

      const populated = await Review.findById(review._id)
        .populate('userId', 'name avatar city')
        .lean();

      res.json({ review: populated });
    } catch (err) {
      next(err);
    }
  }
);

router.delete('/:id', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      res.status(404).json({ error: 'Review not found' });
      return;
    }

    const isAuthor = review.userId.toString() === req.user!.id;
    const isAdmin = req.user!.role === 'admin';

    if (!isAuthor && !isAdmin) {
      res.status(403).json({
        error: 'Only the review author or an admin can delete this review',
      });
      return;
    }

    const { foodItemId, restaurantId } = review;
    await Review.findByIdAndDelete(review._id);
    await recalculateFoodAndRestaurantRatings(foodItemId, restaurantId);

    res.json({ message: 'Review deleted and ratings recalculated' });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/:id/respond',
  requireAuth,
  requireRole('owner', 'admin'),
  validateBody(ownerResponseSchema),
  async (req: AuthRequest, res, next) => {
    try {
      const review = await Review.findById(req.params.id);
      if (!review) {
        res.status(404).json({ error: 'Review not found' });
        return;
      }

      const restaurant = await Restaurant.findById(review.restaurantId);
      if (!restaurant) {
        res.status(404).json({ error: 'Restaurant not found' });
        return;
      }

      if (
        req.user!.role !== 'admin' &&
        restaurant.ownerId.toString() !== req.user!.id
      ) {
        res.status(403).json({
          error: 'Only the owner of this restaurant can respond to its reviews',
        });
        return;
      }

      // Owners can ONLY set ownerResponse; ratings/comments remain untouched
      review.ownerResponse = {
        text: req.body.text,
        respondedAt: new Date(),
        ownerId: restaurant.ownerId,
      };
      await review.save();

      res.json({ review });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
