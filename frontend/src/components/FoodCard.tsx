import { Flame, Heart, MapPin, Star } from 'lucide-react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { resolveAssetUrl } from '../lib/api';
import { FoodItem, Restaurant } from '../types';

interface FoodCardProps {
  food: FoodItem;
  isFavourited?: boolean;
  onToggleFavourite?: (food: FoodItem) => void;
  showRestaurant?: boolean;
}

export function FoodCard({
  food,
  isFavourited = false,
  onToggleFavourite,
  showRestaurant = true,
}: FoodCardProps) {
  const restaurant =
    food.restaurant ||
    (typeof food.restaurantId === 'object' ? (food.restaurantId as Restaurant) : undefined);

  const isPopular = food.popularityScore >= 14 || food.totalRatings >= 7;

  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2 }}
      className="card-warm overflow-hidden flex flex-col group"
    >
      <div className="relative h-48 overflow-hidden bg-cream-200 dark:bg-espresso-800">
        <Link to={`/foods/${food._id}`} className="block w-full h-full">
          <img
            src={resolveAssetUrl(food.image)}
            alt={food.name}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        </Link>

        {/* Veg / Non-Veg + Popularity indicators */}
        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          <span
            className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-white/95 dark:bg-espresso-900/95 text-espresso-900 dark:text-cream-100 shadow-sm flex items-center gap-1"
            title={food.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                food.isVeg ? 'bg-emerald-600' : 'bg-rose-600'
              }`}
            />
            {food.isVeg ? 'Veg' : 'Non-Veg'}
          </span>

          {isPopular && (
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-saffron-500 text-white shadow-sm flex items-center gap-1">
              <Flame size={11} className="fill-current" />
              Popular
            </span>
          )}
        </div>

        {onToggleFavourite && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              onToggleFavourite(food);
            }}
            aria-label={isFavourited ? 'Remove from favourites' : 'Save dish to favourites'}
            className="absolute top-3 right-3 p-2 rounded-full bg-white/90 dark:bg-espresso-900/90 shadow-sm hover:scale-110 transition-transform"
          >
            <Heart
              size={16}
              className={
                isFavourited
                  ? 'fill-rose-500 text-rose-500'
                  : 'text-espresso-700 dark:text-cream-200'
              }
            />
          </button>
        )}

        <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-lg bg-espresso-950/85 text-cream-50 text-xs font-bold backdrop-blur-sm">
          ₹{food.price}
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2">
          <Link
            to={`/foods/${food._id}`}
            className="font-bold text-base text-espresso-900 dark:text-cream-50 hover:text-saffron-600 dark:hover:text-saffron-400 transition-colors line-clamp-1"
          >
            {food.name}
          </Link>
        </div>

        {showRestaurant && restaurant && (
          <Link
            to={`/restaurants/${restaurant._id}`}
            className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-espresso-700/80 dark:text-cream-300/80 hover:text-saffron-600 truncate"
          >
            <MapPin size={12} className="shrink-0 text-saffron-500" />
            <span className="truncate">
              {restaurant.name} · {restaurant.city}
            </span>
          </Link>
        )}

        <p className="mt-2 text-xs text-espresso-700/75 dark:text-cream-300/70 line-clamp-2 flex-1">
          {food.description}
        </p>

        <div className="mt-3 pt-3 border-t border-cream-200 dark:border-espresso-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-saffron-500 text-white text-xs font-bold">
              <Star size={12} className="fill-current" />
              {food.averageRating > 0 ? `${food.averageRating.toFixed(1)}/5` : 'New'}
            </span>
            <span className="text-xs text-espresso-700/75 dark:text-cream-300/75">
              ({food.totalRatings} {food.totalRatings === 1 ? 'rating' : 'ratings'})
            </span>
          </div>

          <Link
            to={`/foods/${food._id}`}
            className="text-xs font-semibold text-saffron-600 dark:text-saffron-400 hover:underline"
          >
            Details →
          </Link>
        </div>
      </div>
    </motion.div>
  );
}
