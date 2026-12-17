import { Heart } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FoodCard } from '../components/FoodCard';
import { RestaurantCard } from '../components/RestaurantCard';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../components/StateFeedback';
import { apiFetch } from '../lib/api';
import { FoodItem, Restaurant } from '../types';

export function FavouritesPage() {
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [tab, setTab] = useState<'foods' | 'restaurants'>('foods');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadFavourites = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch<{ foods: FoodItem[]; restaurants: Restaurant[] }>(
        '/favourites'
      );
      setFoods(res.foods);
      setRestaurants(res.restaurants);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load favourites');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadFavourites();
  }, []);

  const handleUnfavouriteFood = async (food: FoodItem) => {
    const restaurantId =
      typeof food.restaurantId === 'object'
        ? food.restaurantId._id
        : food.restaurantId;
    await apiFetch('/favourites/toggle', {
      method: 'POST',
      body: JSON.stringify({
        targetType: 'food',
        restaurantId,
        foodItemId: food._id,
      }),
    });
    setFoods((prev) => prev.filter((f) => f._id !== food._id));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold flex items-center gap-2.5">
            <Heart className="text-rose-500 fill-rose-500" size={26} />
            Your Saved Favourites
          </h1>
          <p className="text-sm text-espresso-700/75 dark:text-cream-300/75 mt-1">
            Quick access to the dishes and restaurants you love most.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('foods')}
            className={`px-4 py-2 rounded-xl text-sm font-bold ${
              tab === 'foods'
                ? 'bg-saffron-500 text-white'
                : 'bg-cream-100 dark:bg-espresso-800'
            }`}
          >
            Favourite Dishes ({foods.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('restaurants')}
            className={`px-4 py-2 rounded-xl text-sm font-bold ${
              tab === 'restaurants'
                ? 'bg-saffron-500 text-white'
                : 'bg-cream-100 dark:bg-espresso-800'
            }`}
          >
            Favourite Restaurants ({restaurants.length})
          </button>
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadFavourites} />}
      {loading && <LoadingSpinner label="Loading your saved favourites..." />}

      {!loading && !error && (
        <>
          {tab === 'foods' ? (
            foods.length === 0 ? (
              <EmptyState
                title="No saved dishes yet"
                description="Browse menus and tap the heart icon on dishes you want to remember."
                action={
                  <Link to="/discover" className="btn-primary text-sm">
                    Discover Dishes
                  </Link>
                }
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {foods.map((food) => (
                  <FoodCard
                    key={food._id}
                    food={food}
                    isFavourited
                    onToggleFavourite={handleUnfavouriteFood}
                  />
                ))}
              </div>
            )
          ) : restaurants.length === 0 ? (
            <EmptyState
              title="No saved restaurants yet"
              description="Save restaurants you visit often to see their latest dish scores."
              action={
                <Link to="/discover" className="btn-primary text-sm">
                  Discover Restaurants
                </Link>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {restaurants.map((rest) => (
                <RestaurantCard key={rest._id} restaurant={rest} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
