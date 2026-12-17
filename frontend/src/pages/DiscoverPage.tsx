import { Map as MapIcon, Navigation, Search, SlidersHorizontal, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { FoodCard } from '../components/FoodCard';
import { RestaurantCard } from '../components/RestaurantCard';
import { RestaurantMap } from '../components/RestaurantMap';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../components/StateFeedback';
import { apiFetch } from '../lib/api';
import { FoodItem, Restaurant } from '../types';

const CUISINES = [
  'All',
  'Indian',
  'Hyderabadi',
  'South Indian',
  'North Indian',
  'Mughlai',
  'Chinese',
  'Italian',
  'Pizza',
  'Burgers',
];

const CITIES = ['All', 'Hyderabad', 'Bengaluru', 'Mumbai', 'Delhi', 'Chennai'];

export function DiscoverPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [cuisine, setCuisine] = useState(searchParams.get('cuisine') || 'All');
  const [city, setCity] = useState(searchParams.get('city') || 'All');
  const [sort, setSort] = useState('popular');
  const [viewMode, setViewMode] = useState<'restaurants' | 'foods'>('restaurants');
  const [showMap, setShowMap] = useState(true);
  const [radiusKm, setRadiusKm] = useState(25);

  const initialLat = searchParams.get('lat');
  const initialLng = searchParams.get('lng');
  const [gpsLocation, setGpsLocation] = useState<[number, number] | null>(
    initialLat && initialLng
      ? [Number(initialLat), Number(initialLng)]
      : null
  );
  const [locating, setLocating] = useState(false);

  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchResults = async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set('q', query.trim());
      if (cuisine !== 'All') params.set('cuisine', cuisine);
      if (city !== 'All') params.set('city', city);
      params.set('sort', sort);

      if (gpsLocation) {
        params.set('lat', String(gpsLocation[0]));
        params.set('lng', String(gpsLocation[1]));
        params.set('radiusKm', String(radiusKm));
      }

      const [restRes, foodRes] = await Promise.all([
        apiFetch<{ restaurants: Restaurant[] }>(
          `/restaurants?${params.toString()}`
        ),
        apiFetch<{ foods: FoodItem[] }>(
          `/foods?q=${encodeURIComponent(query.trim())}&cuisine=${encodeURIComponent(cuisine)}&city=${encodeURIComponent(city)}&sort=${sort === 'nearest' ? 'rating' : sort}`
        ),
      ]);

      setRestaurants(restRes.restaurants);
      setFoods(foodRes.foods);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchResults();
  }, [cuisine, city, sort, gpsLocation, radiusKm]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams(searchParams);
    if (query.trim()) next.set('q', query.trim());
    else next.delete('q');
    setSearchParams(next);
    void fetchResults();
  };

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setCity('All');
        setSort('nearest');
        setGpsLocation([
          Number(pos.coords.latitude.toFixed(5)),
          Number(pos.coords.longitude.toFixed(5)),
        ]);
      },
      () => {
        setLocating(false);
        setError(
          'Location permission denied. You can still filter by city manually.'
        );
      },
      { timeout: 8000 }
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">
            Discover Restaurants &amp; Dishes
          </h1>
          <p className="text-sm text-espresso-700/80 dark:text-cream-300/80 mt-1">
            Find kitchens near you via GPS &amp; OpenStreetMap, or search individual
            dishes by cuisine and rating.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode('restaurants')}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors ${
              viewMode === 'restaurants'
                ? 'bg-saffron-500 text-white'
                : 'bg-cream-100 dark:bg-espresso-800'
            }`}
          >
            Restaurants ({restaurants.length})
          </button>
          <button
            type="button"
            onClick={() => setViewMode('foods')}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors ${
              viewMode === 'foods'
                ? 'bg-saffron-500 text-white'
                : 'bg-cream-100 dark:bg-espresso-800'
            }`}
          >
            Dishes ({foods.length})
          </button>
          <button
            type="button"
            onClick={() => setShowMap((prev) => !prev)}
            className="btn-secondary text-sm py-2"
          >
            <MapIcon size={16} />
            {showMap ? 'Hide Map' : 'Show Map'}
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="card-warm p-4 space-y-4">
        <form
          onSubmit={handleSearchSubmit}
          className="flex flex-col md:flex-row gap-3"
        >
          <div className="flex-1 relative">
            <Search
              size={18}
              className="absolute left-3.5 top-3 text-saffron-500"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search restaurants or food items (e.g. Chicken Biryani, Dosa, Paradise)..."
              className="input-warm pl-10"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              value={city}
              onChange={(e) => {
                setCity(e.target.value);
                if (e.target.value !== 'All') setGpsLocation(null);
              }}
              className="input-warm w-auto min-w-[140px]"
            >
              {CITIES.map((c) => (
                <option key={c} value={c}>
                  {c === 'All' ? 'All Cities' : c}
                </option>
              ))}
            </select>

            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="input-warm w-auto min-w-[155px]"
            >
              <option value="popular">Most Popular</option>
              <option value="rating">Highest Rated</option>
              <option value="reviews">Most Reviewed</option>
              {gpsLocation && <option value="nearest">Nearest First</option>}
            </select>

            <button
              type="button"
              onClick={handleDetectLocation}
              disabled={locating}
              className="btn-secondary text-sm whitespace-nowrap"
            >
              <Navigation size={15} className="text-saffron-500" />
              {locating ? 'Detecting...' : 'Near Me (GPS)'}
            </button>

            <button type="submit" className="btn-primary text-sm">
              Search
            </button>
          </div>
        </form>

        {/* Active GPS pill */}
        {gpsLocation && (
          <div className="flex flex-wrap items-center gap-3 text-xs bg-saffron-500/10 text-saffron-700 dark:text-saffron-300 px-3 py-2 rounded-xl">
            <span className="font-semibold flex items-center gap-1.5">
              <Navigation size={13} />
              GPS Active ({gpsLocation[0]}, {gpsLocation[1]})
            </span>
            <label className="flex items-center gap-2">
              Radius:
              <select
                value={radiusKm}
                onChange={(e) => setRadiusKm(Number(e.target.value))}
                className="bg-white dark:bg-espresso-900 rounded-lg px-2 py-0.5 border border-saffron-300"
              >
                <option value={5}>5 km</option>
                <option value={15}>15 km</option>
                <option value={25}>25 km</option>
                <option value={100}>100 km</option>
              </select>
            </label>
            <button
              type="button"
              onClick={() => setGpsLocation(null)}
              className="ml-auto inline-flex items-center gap-1 font-bold hover:underline"
            >
              <X size={13} /> Clear GPS
            </button>
          </div>
        )}

        {/* Cuisine Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <SlidersHorizontal size={15} className="text-espresso-700/60 shrink-0" />
          {CUISINES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCuisine(c)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                cuisine === c
                  ? 'bg-espresso-900 text-white dark:bg-saffron-500'
                  : 'bg-cream-100 dark:bg-espresso-800 hover:bg-cream-200 dark:hover:bg-espresso-700'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive OpenStreetMap */}
      {showMap && (
        <div className="space-y-2">
          <RestaurantMap
            restaurants={restaurants}
            userLocation={gpsLocation}
            heightClass="h-72 sm:h-80"
            onRestaurantClick={(id) => navigate(`/restaurants/${id}`)}
          />
          <p className="text-xs text-espresso-700/70 dark:text-cream-300/70">
            Interactive OpenStreetMap · Click any restaurant pin to view its
            dish-by-dish ratings.
          </p>
        </div>
      )}

      {error && <ErrorBanner message={error} onRetry={fetchResults} />}
      {loading && <LoadingSpinner label="Finding matching restaurants and dishes..." />}

      {!loading && !error && (
        <>
          {viewMode === 'restaurants' ? (
            restaurants.length === 0 ? (
              <EmptyState
                title="No matching restaurants found"
                description="Try clearing your GPS radius, switching cities, or searching another cuisine."
                action={
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setCuisine('All');
                      setCity('All');
                      setGpsLocation(null);
                    }}
                    className="btn-primary text-sm"
                  >
                    Reset Filters
                  </button>
                }
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {restaurants.map((restaurant) => (
                  <RestaurantCard key={restaurant._id} restaurant={restaurant} />
                ))}
              </div>
            )
          ) : foods.length === 0 ? (
            <EmptyState
              title="No matching dishes found"
              description="Try a different food name or cuisine filter."
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {foods.map((food) => (
                <FoodCard key={food._id} food={food} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
