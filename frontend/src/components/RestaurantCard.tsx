import { CheckCircle2, MapPin, Navigation, Star } from 'lucide-react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { resolveAssetUrl } from '../lib/api';
import { Restaurant } from '../types';

interface RestaurantCardProps {
  restaurant: Restaurant;
}

export function RestaurantCard({ restaurant }: RestaurantCardProps) {
  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2 }}
      className="card-warm overflow-hidden flex flex-col group"
    >
      <Link
        to={`/restaurants/${restaurant._id}`}
        className="relative h-48 overflow-hidden block bg-cream-200 dark:bg-espresso-800"
      >
        <img
          src={resolveAssetUrl(restaurant.coverImage)}
          alt={restaurant.name}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-espresso-950/75 via-transparent to-transparent" />

        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          {restaurant.isVerified && (
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white/95 text-espresso-900 shadow-sm inline-flex items-center gap-1">
              <CheckCircle2 size={12} className="text-emerald-600" />
              Verified
            </span>
          )}
          {restaurant.isDemo && (
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-espresso-900/80 text-cream-100 backdrop-blur-sm">
              Demo Data
            </span>
          )}
        </div>

        {typeof restaurant.distanceKm === 'number' && (
          <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-saffron-500 text-white text-xs font-bold inline-flex items-center gap-1 shadow-sm">
            <Navigation size={11} />
            {restaurant.distanceKm} km
          </div>
        )}

        <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2 text-white">
          <div className="min-w-0">
            <h3 className="font-bold text-lg truncate">{restaurant.name}</h3>
            <p className="text-xs text-cream-100/90 flex items-center gap-1 truncate">
              <MapPin size={12} className="shrink-0 text-saffron-300" />
              {restaurant.city}
            </p>
          </div>
          <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold shadow">
            <Star size={12} className="fill-current" />
            {restaurant.overallFoodRating > 0
              ? restaurant.overallFoodRating.toFixed(1)
              : 'New'}
          </span>
        </div>
      </Link>

      <div className="p-4 flex-1 flex flex-col">
        <div className="flex flex-wrap gap-1.5">
          {restaurant.cuisines.slice(0, 3).map((cuisine) => (
            <span
              key={cuisine}
              className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-cream-100 dark:bg-espresso-800 text-espresso-700 dark:text-cream-200 border border-cream-200 dark:border-espresso-700"
            >
              {cuisine}
            </span>
          ))}
        </div>

        {restaurant.topDishes && restaurant.topDishes.length > 0 && (
          <div className="mt-3 space-y-1.5 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-espresso-700/60 dark:text-cream-300/60">
              Top Rated Dishes
            </p>
            {restaurant.topDishes.slice(0, 3).map((dish) => (
              <Link
                key={dish._id}
                to={`/foods/${dish._id}`}
                className="flex items-center justify-between text-xs py-1 px-2 rounded-lg hover:bg-cream-100 dark:hover:bg-espresso-800 transition-colors"
              >
                <span className="font-medium text-espresso-900 dark:text-cream-100 truncate pr-2">
                  {dish.name}
                </span>
                <span className="shrink-0 inline-flex items-center gap-1 font-bold text-saffron-600 dark:text-saffron-400">
                  <Star size={11} className="fill-current" />
                  {dish.averageRating > 0 ? dish.averageRating.toFixed(1) : 'New'}
                  <span className="text-[10px] font-normal text-espresso-700/70 dark:text-cream-300/70">
                    ({dish.totalRatings})
                  </span>
                </span>
              </Link>
            ))}
          </div>
        )}

        <div className="mt-3 pt-3 border-t border-cream-200 dark:border-espresso-800 flex items-center justify-between text-xs">
          <span className="text-espresso-700/75 dark:text-cream-300/75">
            {restaurant.totalReviews} dish reviews · {restaurant.totalDishes} items
          </span>
          <Link
            to={`/restaurants/${restaurant._id}`}
            className="font-semibold text-saffron-600 dark:text-saffron-400 hover:underline"
          >
            View Menu →
          </Link>
        </div>
      </div>
    </motion.div>
  );
}
