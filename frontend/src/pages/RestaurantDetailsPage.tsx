import {
  CheckCircle2,
  Clock,
  Flame,
  Heart,
  MapPin,
  Phone,
  Star,
  Utensils,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { RestaurantMap } from '../components/RestaurantMap';
import { ErrorBanner, LoadingSpinner } from '../components/StateFeedback';
import { useAuth } from '../context/AuthContext';
import { apiFetch, resolveAssetUrl } from '../lib/api';
import { FoodItem, Restaurant } from '../types';

export function RestaurantDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [dishes, setDishes] = useState<FoodItem[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [isFavourited, setIsFavourited] = useState(false);
  const [favDishIds, setFavDishIds] = useState<Set<string>>(new Set());

  const [dishSort, setDishSort] = useState('rating');
  const [category, setCategory] = useState('All');
  const [vegOnly, setVegOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadRestaurant = async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        dishSort,
        category,
        vegOnly: String(vegOnly),
      });
      const res = await apiFetch<{
        restaurant: Restaurant;
        dishes: FoodItem[];
        categories: string[];
        isFavourited: boolean;
        favouriteDishIds: string[];
      }>(`/restaurants/${id}?${params.toString()}`);

      setRestaurant(res.restaurant);
      setDishes(res.dishes);
      setCategories(res.categories);
      setIsFavourited(res.isFavourited);
      setFavDishIds(new Set(res.favouriteDishIds));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load restaurant');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadRestaurant();
  }, [id, dishSort, category, vegOnly]);

  const toggleRestaurantFav = async () => {
    if (!user) {
      navigate('/auth');
      return;
    }
    if (!restaurant) return;
    const res = await apiFetch<{ favourited: boolean }>('/favourites/toggle', {
      method: 'POST',
      body: JSON.stringify({
        targetType: 'restaurant',
        restaurantId: restaurant._id,
      }),
    });
    setIsFavourited(res.favourited);
  };

  const toggleDishFav = async (foodId: string) => {
    if (!user) {
      navigate('/auth');
      return;
    }
    if (!restaurant) return;
    const res = await apiFetch<{ favourited: boolean }>('/favourites/toggle', {
      method: 'POST',
      body: JSON.stringify({
        targetType: 'food',
        restaurantId: restaurant._id,
        foodItemId: foodId,
      }),
    });
    setFavDishIds((prev) => {
      const next = new Set(prev);
      if (res.favourited) next.add(foodId);
      else next.delete(foodId);
      return next;
    });
  };

  if (loading && !restaurant) {
    return <LoadingSpinner label="Loading restaurant menu & dish ratings..." />;
  }
  if (error) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-10">
        <ErrorBanner message={error} onRetry={loadRestaurant} />
      </div>
    );
  }
  if (!restaurant) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Restaurant Hero Banner */}
      <div className="card-warm overflow-hidden">
        <div className="relative h-60 sm:h-72 bg-espresso-900">
          <img
            src={resolveAssetUrl(restaurant.coverImage)}
            alt={restaurant.name}
            className="w-full h-full object-cover opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-espresso-950 via-espresso-950/40 to-transparent" />

          <div className="absolute top-4 right-4 flex items-center gap-2">
            {restaurant.isDemo && (
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-espresso-900/80 text-cream-100 backdrop-blur-sm">
                Demo Restaurant
              </span>
            )}
            <button
              type="button"
              onClick={toggleRestaurantFav}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/95 dark:bg-espresso-900/95 text-xs font-bold shadow hover:scale-105 transition-transform"
            >
              <Heart
                size={15}
                className={
                  isFavourited
                    ? 'fill-rose-500 text-rose-500'
                    : 'text-espresso-700 dark:text-cream-200'
                }
              />
              {isFavourited ? 'Saved' : 'Save Restaurant'}
            </button>
          </div>

          <div className="absolute bottom-5 left-5 right-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-white">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                {restaurant.isVerified && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500 text-white">
                    <CheckCircle2 size={12} /> Verified Kitchen
                  </span>
                )}
                {restaurant.cuisines.map((c) => (
                  <span
                    key={c}
                    className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/20 backdrop-blur-sm"
                  >
                    {c}
                  </span>
                ))}
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold">
                {restaurant.name}
              </h1>
              <p className="text-sm text-cream-100/90 flex items-center gap-1.5 mt-1">
                <MapPin size={15} className="text-saffron-400 shrink-0" />
                {restaurant.address}, {restaurant.city}
              </p>
            </div>

            <div className="bg-white/95 dark:bg-espresso-900/95 text-espresso-900 dark:text-cream-50 px-4 py-3 rounded-2xl shadow-lg flex items-center gap-3 self-start sm:self-auto">
              <div className="px-2.5 py-1.5 rounded-xl bg-emerald-600 text-white font-bold text-lg flex items-center gap-1">
                <Star size={17} className="fill-current" />
                {restaurant.overallFoodRating > 0
                  ? restaurant.overallFoodRating.toFixed(1)
                  : 'New'}
              </div>
              <div>
                <p className="text-xs font-bold">Overall Food Rating</p>
                <p className="text-[11px] text-espresso-700/75 dark:text-cream-300/75">
                  Calculated from {restaurant.totalReviews} dish reviews
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
          <div className="lg:col-span-2 space-y-2">
            <p className="text-sm text-espresso-800 dark:text-cream-200">
              {restaurant.description}
            </p>
            <div className="flex flex-wrap gap-4 text-xs text-espresso-700/80 dark:text-cream-300/80 pt-1">
              <span className="inline-flex items-center gap-1.5">
                <Clock size={14} className="text-saffron-500" />
                {restaurant.openingHours}
              </span>
              {restaurant.phone && (
                <span className="inline-flex items-center gap-1.5">
                  <Phone size={14} className="text-saffron-500" />
                  {restaurant.phone}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Utensils size={14} className="text-saffron-500" />
                {restaurant.totalDishes} rated menu items
              </span>
            </div>
          </div>

          <div>
            <RestaurantMap
              restaurants={[restaurant]}
              center={[
                restaurant.location.coordinates[1],
                restaurant.location.coordinates[0],
              ]}
              zoom={14}
              heightClass="h-40"
            />
          </div>
        </div>
      </div>

      {/* Individual Food Ratings Section */}
      <section className="space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold">
              Dish-by-Dish Ratings ({dishes.length})
            </h2>
            <p className="text-xs text-espresso-700/75 dark:text-cream-300/75 mt-0.5">
              Every food item carries an independent rating calculated dynamically
              from customer reviews.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-cream-100 dark:bg-espresso-800 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={vegOnly}
                onChange={(e) => setVegOnly(e.target.checked)}
                className="accent-emerald-600"
              />
              Veg Only
            </label>

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="input-warm w-auto text-sm py-2"
            >
              <option value="All">All Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={dishSort}
              onChange={(e) => setDishSort(e.target.value)}
              className="input-warm w-auto text-sm py-2"
            >
              <option value="rating">Sort: Highest Rated</option>
              <option value="reviews">Sort: Most Reviewed</option>
              <option value="price_asc">Sort: Lowest Price</option>
              <option value="popular">Sort: Most Popular</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {dishes.map((dish) => {
            const isPopular = dish.popularityScore >= 14 || dish.totalRatings >= 7;
            const isFav = favDishIds.has(dish._id);

            return (
              <div
                key={dish._id}
                className="card-warm p-4 flex gap-4 items-stretch hover:border-saffron-400 transition-colors"
              >
                <Link
                  to={`/foods/${dish._id}`}
                  className="w-28 sm:w-32 h-28 sm:h-32 rounded-xl overflow-hidden shrink-0 bg-cream-200 dark:bg-espresso-800 relative"
                >
                  <img
                    src={resolveAssetUrl(dish.image)}
                    alt={dish.name}
                    className="w-full h-full object-cover"
                  />
                  {!dish.isAvailable && (
                    <div className="absolute inset-0 bg-black/60 text-white text-[11px] font-bold flex items-center justify-center">
                      Unavailable
                    </div>
                  )}
                </Link>

                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                            dish.isVeg ? 'bg-emerald-600' : 'bg-rose-600'
                          }`}
                          title={dish.isVeg ? 'Veg' : 'Non-Veg'}
                        />
                        <Link
                          to={`/foods/${dish._id}`}
                          className="font-bold text-base hover:text-saffron-600 truncate"
                        >
                          {dish.name}
                        </Link>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleDishFav(dish._id)}
                        className="p-1.5 rounded-lg hover:bg-cream-100 dark:hover:bg-espresso-800 shrink-0"
                        aria-label="Favourite dish"
                      >
                        <Heart
                          size={16}
                          className={
                            isFav
                              ? 'fill-rose-500 text-rose-500'
                              : 'text-espresso-700/60 dark:text-cream-300/60'
                          }
                        />
                      </button>
                    </div>

                    {/* Dish Rating Row */}
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-saffron-500 text-white text-xs font-bold">
                        <Star size={12} className="fill-current" />
                        {dish.averageRating > 0
                          ? `${dish.averageRating.toFixed(1)}/5`
                          : 'New'}
                      </span>
                      <span className="text-xs font-medium text-espresso-700/80 dark:text-cream-300/80">
                        ({dish.totalRatings}{' '}
                        {dish.totalRatings === 1 ? 'rating' : 'ratings'})
                      </span>
                      {isPopular && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[11px] font-bold">
                          <Flame size={11} className="fill-current" />
                          Popular
                        </span>
                      )}
                    </div>

                    <p className="mt-2 text-xs text-espresso-700/75 dark:text-cream-300/75 line-clamp-2">
                      {dish.description}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 pt-2 border-t border-cream-200 dark:border-espresso-800">
                    <span className="font-bold text-sm text-espresso-900 dark:text-cream-50">
                      ₹{dish.price}
                    </span>
                    <div className="flex items-center gap-2">
                      <Link
                        to={`/foods/${dish._id}/review`}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-saffron-500/15 text-saffron-700 dark:text-saffron-300 hover:bg-saffron-500 hover:text-white transition-colors"
                      >
                        Rate Dish
                      </Link>
                      <Link
                        to={`/foods/${dish._id}`}
                        className="text-xs font-semibold text-espresso-800 dark:text-cream-200 hover:text-saffron-600"
                      >
                        Reviews →
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
