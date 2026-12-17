import { Router } from 'express';
import { FoodItem } from '../models/FoodItem.js';
import { Restaurant } from '../models/Restaurant.js';

const router = Router();

function computeBayesianScore(avg: number, count: number, priorMean = 4.0, minReviews = 3): number {
  if (count === 0) return 0;
  const score = (count / (count + minReviews)) * avg + (minReviews / (count + minReviews)) * priorMean;
  return Math.round(score * 100) / 100;
}

router.get('/', async (req, res, next) => {
  try {
    const city = (req.query.city as string | undefined)?.trim() || 'All';
    const type = (req.query.type as string | undefined)?.trim() || 'chicken-biryani';

    const cities = await Restaurant.distinct('city');
    const restFilter: Record<string, unknown> = {};
    if (city && city.toLowerCase() !== 'all') {
      restFilter.city = new RegExp(`^${city.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
    }

    const matchingRestaurants = await Restaurant.find(restFilter).lean();
    const restIds = matchingRestaurants.map((r) => r._id);

    if (type === 'restaurants') {
      const rankedRestaurants = matchingRestaurants
        .map((r) => ({
          ...r,
          weightedScore: computeBayesianScore(r.overallFoodRating, r.totalReviews),
        }))
        .sort((a, b) => b.weightedScore - a.weightedScore || b.totalReviews - a.totalReviews)
        .slice(0, 10);

      res.json({
        type,
        city,
        cities: cities.sort(),
        kind: 'restaurants',
        entries: rankedRestaurants,
      });
      return;
    }

    const foodFilter: Record<string, unknown> = {
      restaurantId: { $in: restIds },
      totalRatings: { $gt: 0 },
    };

    if (type === 'chicken-biryani') {
      foodFilter.name = /chicken\s+biryani/i;
    } else if (type === 'dosa') {
      foodFilter.$or = [{ name: /dosa/i }, { category: /dosa/i }];
    } else if (type === 'pizza') {
      foodFilter.$or = [{ name: /pizza/i }, { category: /pizza/i }];
    } else if (type === 'burgers') {
      foodFilter.$or = [{ name: /burger/i }, { category: /burger/i }];
    } else if (type === 'popular-dishes') {
      // No name filter: rank all dishes by popularity
    }

    const foods = await FoodItem.find(foodFilter)
      .populate('restaurantId', 'name slug city address overallFoodRating isVerified')
      .lean();

    const rankedFoods = foods
      .map((f) => ({
        ...f,
        weightedScore:
          type === 'popular-dishes'
            ? f.popularityScore
            : computeBayesianScore(f.averageRating, f.totalRatings),
      }))
      .sort((a, b) =>
        type === 'popular-dishes'
          ? b.popularityScore - a.popularityScore || b.totalRatings - a.totalRatings
          : b.weightedScore - a.weightedScore || b.totalRatings - a.totalRatings
      )
      .slice(0, 10);

    res.json({
      type,
      city,
      cities: cities.sort(),
      kind: 'foods',
      entries: rankedFoods,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
