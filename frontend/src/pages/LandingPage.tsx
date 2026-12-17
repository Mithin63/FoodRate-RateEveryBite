import { motion } from 'framer-motion';
import {
  Award,
  Clock,
  Compass,
  Flame,
  MapPin,
  Navigation,
  Search,
  Sparkles,
  Star,
  TrendingUp,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FoodCard } from '../components/FoodCard';
import { RestaurantCard } from '../components/RestaurantCard';
import { ErrorBanner, LoadingSpinner } from '../components/StateFeedback';
import { useAuth } from '../context/AuthContext';
import { apiFetch, resolveAssetUrl } from '../lib/api';
import { FoodItem, Restaurant, Review } from '../types';

export function LandingPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [topFoods, setTopFoods] = useState<FoodItem[]>([]);
  const [trendingFoods, setTrendingFoods] = useState<FoodItem[]>([]);
  const [recentReviews, setRecentReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [locating, setLocating] = useState(false);

  const loadData = async (coords?: { lat: number; lng: number }) => {
    setLoading(true);
    setError('');
    try {
      const geoParams = coords
        ? `&lat=${coords.lat}&lng=${coords.lng}&radiusKm=50&sort=nearest`
        : '&sort=popular';

      const [restRes, topRes, trendRes, revRes] = await Promise.all([
        apiFetch<{ restaurants: Restaurant[] }>(`/restaurants?limit=6${geoParams}`),
        apiFetch<{ foods: FoodItem[] }>('/foods?sort=rating&limit=4'),
        apiFetch<{ foods: FoodItem[] }>('/foods?sort=popular&limit=4'),
        apiFetch<{ reviews: Review[] }>('/reviews/recent?limit=4'),
      ]);

      setRestaurants(restRes.restaurants);
      setTopFoods(topRes.foods);
      setTrendingFoods(trendRes.foods);
      setRecentReviews(revRes.reviews);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load FoodRate data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(`/discover?q=${encodeURIComponent(searchQuery.trim())}`);
  };

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      navigate('/discover');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        navigate(
          `/discover?lat=${pos.coords.latitude.toFixed(5)}&lng=${pos.coords.longitude.toFixed(5)}`
        );
      },
      () => {
        setLocating(false);
        navigate('/discover');
      },
      { timeout: 6000 }
    );
  };

  return (
    <div className="space-y-16 pb-12">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-cream-100 via-cream-50 to-saffron-50 dark:from-espresso-950 dark:via-espresso-900 dark:to-espresso-950 border-b border-cream-200 dark:border-espresso-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-saffron-500/15 text-saffron-700 dark:text-saffron-300 text-xs font-bold">
              <Sparkles size={14} />
              Dish-Level Ratings · Not Just Restaurant Averages
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-espresso-900 dark:text-cream-50 leading-[1.1]">
              Know the best <span className="text-saffron-500">dish</span>{' '}
              before every bite.
            </h1>

            <p className="text-base sm:text-lg text-espresso-700/85 dark:text-cream-200/80 max-w-2xl">
              Other apps give a restaurant a single 4.2★ score. FoodRate lets
              you see that <strong className="text-espresso-900 dark:text-white">Chicken Biryani is 4.8/5</strong> while
              other items vary—based on real taste, quantity, presentation &amp; value reviews.
            </p>

            {/* Search & Location Bar */}
            <form
              onSubmit={handleSearch}
              className="p-2 rounded-2xl bg-white dark:bg-espresso-900 border border-cream-300 dark:border-espresso-700 shadow-warm-lg flex flex-col sm:flex-row gap-2"
            >
              <div className="flex-1 flex items-center gap-2.5 px-3">
                <Search size={19} className="text-saffron-500 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search 'Chicken Biryani', 'Paradise Restaurant', 'Dosa'..."
                  className="w-full py-2.5 bg-transparent text-sm focus:outline-none text-espresso-900 dark:text-cream-100"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDetectLocation}
                  disabled={locating}
                  className="btn-secondary text-xs sm:text-sm py-2.5 whitespace-nowrap"
                >
                  <Navigation size={15} className="text-saffron-500" />
                  {locating ? 'Locating...' : 'Detect My Location'}
                </button>
                <button type="submit" className="btn-primary text-sm py-2.5 px-6">
                  Search
                </button>
              </div>
            </form>

            {/* Quick action pills */}
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
              <span className="font-semibold text-espresso-700/70 dark:text-cream-300/70">
                Popular searches:
              </span>
              {['Chicken Biryani', 'Dosa', 'Pizza', 'Burgers', 'Hyderabad'].map(
                (term) => (
                  <Link
                    key={term}
                    to={`/discover?q=${encodeURIComponent(term)}`}
                    className="px-3 py-1 rounded-full bg-white dark:bg-espresso-800 border border-cream-300 dark:border-espresso-700 hover:border-saffron-400 font-medium transition-colors"
                  >
                    {term}
                  </Link>
                )
              )}
            </div>
          </motion.div>

          {/* Example Showcase Card (Paradise Restaurant live snapshot) */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="lg:col-span-5"
          >
            <div className="card-warm p-5 sm:p-6 space-y-4 relative">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-saffron-600 dark:text-saffron-400">
                    Why FoodRate Works
                  </span>
                  <h2 className="font-bold text-lg text-espresso-900 dark:text-cream-50">
                    Paradise Restaurant, Hyderabad
                  </h2>
                </div>
                <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-cream-200 dark:bg-espresso-800 text-espresso-800 dark:text-cream-200">
                  Demo Showcase
                </span>
              </div>

              <div className="space-y-2.5">
                {[
                  { name: 'Chicken Biryani', score: '4.8/5', badge: 'Top Pick' },
                  { name: 'Mutton Biryani', score: '4.7/5', badge: 'Royal' },
                  { name: 'Special Chicken Biryani', score: '4.6/5', badge: 'Boneless' },
                  { name: 'Chicken 65', score: '4.2/5', badge: 'Starter' },
                  { name: 'Paneer Butter Masala', score: '4.1/5', badge: 'Veg' },
                ].map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between p-3 rounded-xl bg-cream-50 dark:bg-espresso-800/80 border border-cream-200 dark:border-espresso-700"
                  >
                    <div>
                      <p className="font-semibold text-sm">{item.name}</p>
                      <span className="text-[11px] text-espresso-700/70 dark:text-cream-300/70">
                        {item.badge}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-saffron-500 text-white text-xs font-bold">
                      <Star size={12} className="fill-current" />
                      {item.score}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-1 flex items-center justify-between gap-3">
                <Link to="/leaderboard" className="text-xs font-bold text-saffron-600 dark:text-saffron-400 hover:underline inline-flex items-center gap-1">
                  <Award size={14} /> Explore Top 10 Biryani Leaderboard →
                </Link>
                {!user && (
                  <Link to="/auth" className="text-xs font-semibold text-espresso-700 dark:text-cream-300 hover:underline">
                    Sign In to Rate
                  </Link>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-16">
        {error && <ErrorBanner message={error} onRetry={() => loadData()} />}
        {loading && <LoadingSpinner label="Serving fresh ratings from MongoDB..." />}

        {!loading && !error && (
          <>
            {/* Popular Restaurants Nearby */}
            <section className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-saffron-600 dark:text-saffron-400 inline-flex items-center gap-1">
                    <Compass size={14} /> Popular Restaurants Nearby
                  </span>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold mt-1">
                    Top kitchens rated by dish quality
                  </h2>
                </div>
                <Link to="/discover" className="btn-secondary text-sm">
                  Explore All &amp; Map →
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {restaurants.map((restaurant) => (
                  <RestaurantCard key={restaurant._id} restaurant={restaurant} />
                ))}
              </div>
            </section>

            {/* Top-Rated Food Items */}
            <section className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-saffron-600 dark:text-saffron-400 inline-flex items-center gap-1">
                    <Star size={14} className="fill-current" /> Top-Rated Food Items
                  </span>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold mt-1">
                    Highest-rated individual dishes
                  </h2>
                </div>
                <Link to="/leaderboard" className="btn-secondary text-sm">
                  View City Leaderboards →
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {topFoods.map((food) => (
                  <FoodCard key={food._id} food={food} />
                ))}
              </div>
            </section>

            {/* Trending Dishes */}
            <section className="space-y-6">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-saffron-600 dark:text-saffron-400 inline-flex items-center gap-1">
                  <TrendingUp size={14} /> Trending Dishes
                </span>
                <h2 className="font-display text-2xl sm:text-3xl font-bold mt-1">
                  Most popular dishes right now
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {trendingFoods.map((food) => (
                  <FoodCard key={food._id} food={food} />
                ))}
              </div>
            </section>

            {/* Recently Reviewed Food */}
            <section className="space-y-6">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-saffron-600 dark:text-saffron-400 inline-flex items-center gap-1">
                  <Clock size={14} /> Recently Reviewed Food
                </span>
                <h2 className="font-display text-2xl sm:text-3xl font-bold mt-1">
                  Fresh bites from our community
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {recentReviews.map((review) => {
                  const dish =
                    typeof review.foodItemId === 'object' ? review.foodItemId : null;
                  const rest =
                    typeof review.restaurantId === 'object' ? review.restaurantId : null;
                  return (
                    <div
                      key={review._id}
                      className="card-warm p-4 flex gap-4 items-start"
                    >
                      {dish && (
                        <Link to={`/foods/${dish._id}`} className="shrink-0">
                          <img
                            src={resolveAssetUrl(dish.image)}
                            alt={dish.name}
                            className="w-20 h-20 rounded-xl object-cover"
                          />
                        </Link>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          {dish && (
                            <Link
                              to={`/foods/${dish._id}`}
                              className="font-bold text-sm hover:text-saffron-600 truncate"
                            >
                              {dish.name}
                            </Link>
                          )}
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-saffron-500 text-white text-xs font-bold shrink-0">
                            <Star size={11} className="fill-current" />
                            {review.rating}/5
                          </span>
                        </div>
                        {rest && (
                          <p className="text-xs text-espresso-700/75 dark:text-cream-300/75 flex items-center gap-1 mt-0.5">
                            <MapPin size={11} className="text-saffron-500" />
                            {rest.name} · {rest.city}
                          </p>
                        )}
                        <p className="text-xs text-espresso-800 dark:text-cream-200 mt-2 line-clamp-2">
                          &ldquo;{review.comment}&rdquo;
                        </p>
                        <div className="mt-2 flex items-center justify-between text-[11px] text-espresso-700/70 dark:text-cream-300/70">
                          <span>By {review.userId?.name || 'Foodie'}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full font-semibold ${
                              review.isDemo
                                ? 'bg-cream-200 dark:bg-espresso-800'
                                : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            }`}
                          >
                            {review.isDemo ? 'Demo Review' : 'Verified Customer'}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
