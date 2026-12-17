import {
  CheckCircle2,
  ChefHat,
  Flame,
  MessageSquare,
  Plus,
  Send,
  Star,
  Store,
  Utensils,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../components/StateFeedback';
import { apiFetch, resolveAssetUrl } from '../lib/api';
import { FoodItem, Restaurant, Review } from '../types';

export function OwnerDashboardPage() {
  const [stats, setStats] = useState({
    totalRestaurants: 0,
    totalDishes: 0,
    totalReviews: 0,
    avgDishRating: 0,
  });
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [ownerProfile, setOwnerProfile] = useState<{
    businessName: string;
    verificationStatus: string;
  } | null>(null);
  const [priceEdits, setPriceEdits] = useState<Record<string, string>>({});
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch<{
        ownerProfile: typeof ownerProfile;
        stats: typeof stats;
        restaurants: Restaurant[];
        foods: FoodItem[];
        reviews: Review[];
      }>('/owner/dashboard');
      setOwnerProfile(res.ownerProfile);
      setStats(res.stats);
      setRestaurants(res.restaurants);
      setFoods(res.foods);
      setReviews(res.reviews);
      const prices: Record<string, string> = {};
      for (const f of res.foods) {
        prices[f._id] = String(f.price);
      }
      setPriceEdits(prices);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load owner dashboard'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDashboard();
  }, []);

  const handleUpdatePrice = async (foodId: string) => {
    const numPrice = Number(priceEdits[foodId]);
    if (!numPrice || numPrice <= 0) return;
    setSavingId(foodId);
    try {
      await apiFetch(`/foods/${foodId}`, {
        method: 'PATCH',
        body: JSON.stringify({ price: numPrice }),
      });
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update price');
    } finally {
      setSavingId(null);
    }
  };

  const handleToggleAvailability = async (food: FoodItem) => {
    setSavingId(food._id);
    try {
      await apiFetch(`/foods/${food._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isAvailable: !food.isAvailable }),
      });
      await loadDashboard();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to update availability'
      );
    } finally {
      setSavingId(null);
    }
  };

  const handleRespondToReview = async (reviewId: string) => {
    const text = (replyDrafts[reviewId] || '').trim();
    if (!text) return;
    setSavingId(reviewId);
    try {
      await apiFetch(`/reviews/${reviewId}/respond`, {
        method: 'POST',
        body: JSON.stringify({ text }),
      });
      setReplyDrafts((prev) => ({ ...prev, [reviewId]: '' }));
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send response');
    } finally {
      setSavingId(null);
    }
  };

  if (loading) return <LoadingSpinner label="Loading Restaurant Owner Studio..." />;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-saffron-600 dark:text-saffron-400">
              Restaurant Owner Dashboard
            </span>
            {ownerProfile && (
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                  ownerProfile.verificationStatus === 'verified'
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                }`}
              >
                {ownerProfile.verificationStatus}
              </span>
            )}
          </div>
          <h1 className="font-display text-3xl font-bold mt-1 flex items-center gap-2">
            <ChefHat className="text-saffron-500" />
            {ownerProfile?.businessName || 'Kitchen Management'}
          </h1>
          <p className="text-xs text-espresso-700/75 dark:text-cream-300/75 mt-1">
            Manage menus, update dish prices, monitor popularity, and respond to
            customer feedback. Customer ratings are read-only and cannot be
            altered.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link to="/owner/restaurants/new" className="btn-secondary text-sm">
            <Store size={16} /> + Register Restaurant
          </Link>
          <Link to="/owner/foods/new" className="btn-primary text-sm">
            <Plus size={16} /> Add Food Item
          </Link>
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadDashboard} />}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Owned Restaurants', value: stats.totalRestaurants, icon: Store },
          { label: 'Menu Dishes', value: stats.totalDishes, icon: Utensils },
          { label: 'Customer Reviews', value: stats.totalReviews, icon: MessageSquare },
          {
            label: 'Avg Dish Rating',
            value: stats.avgDishRating > 0 ? `${stats.avgDishRating}/5` : 'New',
            icon: Star,
          },
        ].map((card) => (
          <div key={card.label} className="card-warm p-5 flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-saffron-500/15 text-saffron-600 dark:text-saffron-400 flex items-center justify-center shrink-0">
              <card.icon size={20} />
            </div>
            <div>
              <p className="text-2xl font-extrabold">{card.value}</p>
              <p className="text-xs text-espresso-700/75 dark:text-cream-300/75">
                {card.label}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Owned Restaurants */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold">Your Restaurants</h2>
        {restaurants.length === 0 ? (
          <EmptyState
            title="No restaurants registered yet"
            description="Register your restaurant with its location and cuisines to start adding dishes."
            action={
              <Link to="/owner/restaurants/new" className="btn-primary text-sm">
                Register Restaurant
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {restaurants.map((r) => (
              <Link
                key={r._id}
                to={`/restaurants/${r._id}`}
                className="card-warm p-4 flex items-center gap-3.5 hover:border-saffron-400 transition-colors"
              >
                <img
                  src={resolveAssetUrl(r.coverImage)}
                  alt={r.name}
                  className="w-16 h-16 rounded-xl object-cover shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-bold text-sm truncate">{r.name}</h3>
                    {r.isVerified && (
                      <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-espresso-700/75 dark:text-cream-300/75 truncate">
                    {r.city} · {r.totalDishes} dishes
                  </p>
                  <p className="text-xs font-bold text-saffron-600 mt-1">
                    ★ {r.overallFoodRating.toFixed(1)} ({r.totalReviews} reviews)
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Menu & Dish Ratings Table */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold">
          Dish Ratings, Prices &amp; Popularity
        </h2>
        {foods.length === 0 ? (
          <EmptyState
            title="No dishes added yet"
            description="Add menu items with photographs and prices so customers can rate every bite."
            action={
              <Link to="/owner/foods/new" className="btn-primary text-sm">
                Add First Food Item
              </Link>
            }
          />
        ) : (
          <div className="card-warm overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-cream-100 dark:bg-espresso-800 text-xs uppercase text-espresso-700/80 dark:text-cream-300/80">
                <tr>
                  <th className="p-3.5">Dish</th>
                  <th className="p-3.5">Restaurant</th>
                  <th className="p-3.5">Rating (Read-Only)</th>
                  <th className="p-3.5">Popularity</th>
                  <th className="p-3.5">Price (₹)</th>
                  <th className="p-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-200 dark:divide-espresso-800">
                {foods.map((food) => {
                  const rest =
                    typeof food.restaurantId === 'object'
                      ? (food.restaurantId as Restaurant)
                      : null;
                  return (
                    <tr key={food._id} className="hover:bg-cream-50/70 dark:hover:bg-espresso-800/40">
                      <td className="p-3.5">
                        <Link
                          to={`/foods/${food._id}`}
                          className="flex items-center gap-3 font-semibold hover:text-saffron-600"
                        >
                          <img
                            src={resolveAssetUrl(food.image)}
                            alt={food.name}
                            className="w-10 h-10 rounded-lg object-cover shrink-0"
                          />
                          <span>{food.name}</span>
                        </Link>
                      </td>
                      <td className="p-3.5 text-xs text-espresso-700/80 dark:text-cream-300/80">
                        {rest?.name || 'Kitchen'}
                      </td>
                      <td className="p-3.5">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-saffron-500 text-white text-xs font-bold">
                          <Star size={11} className="fill-current" />
                          {food.averageRating > 0
                            ? `${food.averageRating.toFixed(1)}/5`
                            : 'New'}
                        </span>
                        <span className="ml-1.5 text-xs text-espresso-700/70 dark:text-cream-300/70">
                          ({food.totalRatings})
                        </span>
                      </td>
                      <td className="p-3.5 text-xs font-semibold">
                        <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                          <Flame size={13} />
                          {food.popularityScore.toFixed(1)}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min={1}
                            value={priceEdits[food._id] ?? food.price}
                            onChange={(e) =>
                              setPriceEdits((prev) => ({
                                ...prev,
                                [food._id]: e.target.value,
                              }))
                            }
                            className="w-20 px-2 py-1 rounded-lg border border-cream-300 dark:border-espresso-700 bg-transparent text-xs font-semibold"
                          />
                          <button
                            type="button"
                            disabled={savingId === food._id}
                            onClick={() => handleUpdatePrice(food._id)}
                            className="px-2.5 py-1 rounded-lg bg-espresso-900 dark:bg-saffron-500 text-white text-xs font-semibold"
                          >
                            Save
                          </button>
                        </div>
                      </td>
                      <td className="p-3.5">
                        <button
                          type="button"
                          disabled={savingId === food._id}
                          onClick={() => handleToggleAvailability(food)}
                          className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                            food.isAvailable
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                          }`}
                        >
                          {food.isAvailable ? 'Available' : 'Paused'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Customer Feedback & Owner Response */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold">
          Recent Customer Feedback
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reviews.map((rev) => {
            const dish =
              typeof rev.foodItemId === 'object' ? rev.foodItemId : null;
            return (
              <div key={rev._id} className="card-warm p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-sm">
                      {dish?.name || 'Dish'}{' '}
                      <span className="text-xs font-normal text-espresso-700/70 dark:text-cream-300/70">
                        · by {rev.userId?.name || 'Customer'}
                      </span>
                    </p>
                    <p className="text-xs text-espresso-800 dark:text-cream-200 mt-1">
                      &ldquo;{rev.comment}&rdquo;
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-saffron-500 text-white text-xs font-bold shrink-0">
                    <Star size={11} className="fill-current" />
                    {rev.rating}/5
                  </span>
                </div>

                {rev.ownerResponse?.text ? (
                  <div className="p-2.5 rounded-xl bg-saffron-500/10 text-xs">
                    <span className="font-bold text-saffron-700 dark:text-saffron-300">
                      Your Response:{' '}
                    </span>
                    {rev.ownerResponse.text}
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={replyDrafts[rev._id] || ''}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({
                          ...prev,
                          [rev._id]: e.target.value,
                        }))
                      }
                      placeholder="Write a polite owner response..."
                      className="input-warm py-1.5 text-xs flex-1"
                    />
                    <button
                      type="button"
                      disabled={savingId === rev._id}
                      onClick={() => handleRespondToReview(rev._id)}
                      className="btn-primary text-xs py-1.5 px-3"
                    >
                      <Send size={13} /> Reply
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
