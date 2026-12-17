import { Award, Compass, Flame, Heart, MapPin, Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FoodCard } from '../components/FoodCard';
import { RestaurantCard } from '../components/RestaurantCard';
import { ErrorBanner, LoadingSpinner } from '../components/StateFeedback';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { FoodItem, Restaurant } from '../types';

export function HomeDashboardPage() {
  const { user } = useAuth();
  const [selectedCity, setSelectedCity] = useState(user?.city || 'Hyderabad');
  const [cityRestaurants, setCityRestaurants] = useState<Restaurant[]>([]);
  const [topDishes, setTopDishes] = useState<FoodItem[]>([]);
  const [favFoodIds, setFavFoodIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadFeed = async (city: string) => {
    setLoading(true);
    setError('');
    try {
      const [restRes, foodRes, favRes] = await Promise.all([
        apiFetch<{ restaurants: Restaurant[] }>(
          `/restaurants?city=${encodeURIComponent(city)}&sort=rating&limit=6`
        ),
        apiFetch<{ foods: FoodItem[] }>(
          `/foods?city=${encodeURIComponent(city)}&sort=popular&limit=8`
        ),
        apiFetch<{ foods: FoodItem[] }>('/favourites'),
      ]);

      setCityRestaurants(restRes.restaurants);
      setTopDishes(foodRes.foods);
      setFavFoodIds(new Set(favRes.foods.map((f) => f._id)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadFeed(selectedCity);
  }, [selectedCity]);

  const handleToggleFavFood = async (food: FoodItem) => {
    const restaurantId =
      typeof food.restaurantId === 'object'
        ? food.restaurantId._id
        : food.restaurantId;
    try {
      const res = await apiFetch<{ favourited: boolean }>('/favourites/toggle', {
        method: 'POST',
        body: JSON.stringify({
          targetType: 'food',
          restaurantId,
          foodItemId: food._id,
        }),
      });
      setFavFoodIds((prev) => {
        const next = new Set(prev);
        if (res.favourited) next.add(food._id);
        else next.delete(food._id);
        return next;
      });
    } catch {
      // ignore
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      {/* Header */}
      <div className="card-warm p-6 sm:p-8 bg-gradient-to-r from-saffron-500/10 via-cream-100 to-cream-50 dark:from-saffron-500/15 dark:via-espresso-900 dark:to-espresso-950 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-saffron-600 dark:text-saffron-400">
            Personal Food Feed
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1">
            Hungry in {selectedCity === 'All' ? 'India' : selectedCity},{' '}
            {user?.name?.split(' ')[0]}?
          </h1>
          <p className="text-sm text-espresso-700/80 dark:text-cream-300/80 mt-1">
            Explore the highest-rated individual dishes near you and save your
            go-to cravings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-white dark:bg-espresso-900 px-3 py-2 rounded-xl border border-cream-300 dark:border-espresso-700">
            <MapPin size={16} className="text-saffron-500" />
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="bg-transparent text-sm font-semibold focus:outline-none"
            >
              {['All', 'Hyderabad', 'Bengaluru', 'Mumbai', 'Delhi', 'Chennai'].map(
                (city) => (
                  <option key={city} value={city} className="text-espresso-900">
                    {city === 'All' ? 'All Cities' : city}
                  </option>
                )
              )}
            </select>
          </div>
          <Link to="/discover" className="btn-primary text-sm">
            <Compass size={16} /> Discover Nearby
          </Link>
        </div>
      </div>

      {/* Quick Links */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link
          to="/leaderboard"
          className="card-warm p-4 hover:border-saffron-400 transition-colors flex items-center gap-3"
        >
          <div className="w-10 h-10 rounded-xl bg-saffron-500/15 text-saffron-600 flex items-center justify-center">
            <Award size={20} />
          </div>
          <div>
            <p className="font-bold text-sm">City Leaderboards</p>
            <p className="text-xs text-espresso-700/75 dark:text-cream-300/75">
              Top 10 Chicken Biryani, Dosa &amp; more
            </p>
          </div>
        </Link>

        <Link
          to="/favourites"
          className="card-warm p-4 hover:border-saffron-400 transition-colors flex items-center gap-3"
        >
          <div className="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-600 flex items-center justify-center">
            <Heart size={20} />
          </div>
          <div>
            <p className="font-bold text-sm">Your Favourites</p>
            <p className="text-xs text-espresso-700/75 dark:text-cream-300/75">
              {favFoodIds.size} saved dishes ready to order
            </p>
          </div>
        </Link>

        <Link
          to="/profile"
          className="card-warm p-4 hover:border-saffron-400 transition-colors flex items-center gap-3"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-600 flex items-center justify-center">
            <Star size={20} />
          </div>
          <div>
            <p className="font-bold text-sm">Your Review History</p>
            <p className="text-xs text-espresso-700/75 dark:text-cream-300/75">
              Edit ratings &amp; upload food photos
            </p>
          </div>
        </Link>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => loadFeed(selectedCity)} />}
      {loading && <LoadingSpinner label="Curating top dishes for you..." />}

      {!loading && !error && (
        <>
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold flex items-center gap-2">
                <Flame size={22} className="text-saffron-500" />
                Top Rated Dishes in {selectedCity === 'All' ? 'All Cities' : selectedCity}
              </h2>
              <Link
                to={`/discover?city=${encodeURIComponent(selectedCity)}`}
                className="text-sm font-semibold text-saffron-600 hover:underline"
              >
                See all →
              </Link>
            </div>

            {topDishes.length === 0 ? (
              <p className="text-sm text-espresso-700/75">
                No dishes listed in this city yet. Switch to All Cities to explore.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {topDishes.map((food) => (
                  <FoodCard
                    key={food._id}
                    food={food}
                    isFavourited={favFoodIds.has(food._id)}
                    onToggleFavourite={handleToggleFavFood}
                  />
                ))}
              </div>
            )}
          </section>

          <section className="space-y-4">
            <h2 className="font-display text-2xl font-bold">
              Best Restaurants in {selectedCity === 'All' ? 'All Cities' : selectedCity}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {cityRestaurants.map((r) => (
                <RestaurantCard key={r._id} restaurant={r} />
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
