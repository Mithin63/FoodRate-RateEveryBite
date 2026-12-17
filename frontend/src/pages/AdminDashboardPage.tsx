import { CheckCircle2, ShieldCheck, Star, Trash2, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ErrorBanner, LoadingSpinner } from '../components/StateFeedback';
import { apiFetch } from '../lib/api';
import { Restaurant, Review } from '../types';

interface OwnerRecord {
  _id: string;
  businessName: string;
  phone: string;
  verificationStatus: 'pending' | 'verified' | 'rejected';
  userId: { _id: string; name: string; email: string; city: string };
}

export function AdminDashboardPage() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalRestaurants: 0,
    totalFoods: 0,
    totalReviews: 0,
    realReviewsCount: 0,
    demoReviewsCount: 0,
  });
  const [owners, setOwners] = useState<OwnerRecord[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAdmin = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch<{
        stats: typeof stats;
        owners: OwnerRecord[];
        restaurants: Restaurant[];
        recentReviews: Review[];
      }>('/admin/overview');
      setStats(res.stats);
      setOwners(res.owners);
      setRestaurants(res.restaurants);
      setReviews(res.recentReviews);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load admin overview'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAdmin();
  }, []);

  const handleVerifyOwner = async (
    ownerId: string,
    status: 'verified' | 'rejected'
  ) => {
    await apiFetch(`/admin/owners/${ownerId}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await loadAdmin();
  };

  const handleToggleRestaurantVerify = async (rest: Restaurant) => {
    await apiFetch(`/admin/restaurants/${rest._id}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ isVerified: !rest.isVerified }),
    });
    await loadAdmin();
  };

  const handleDeleteReview = async (reviewId: string) => {
    if (!confirm('Remove this review and recalculate dish/restaurant ratings?')) {
      return;
    }
    await apiFetch(`/reviews/${reviewId}`, { method: 'DELETE' });
    await loadAdmin();
  };

  if (loading) return <LoadingSpinner label="Loading Admin Moderation Panel..." />;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-saffron-600 dark:text-saffron-400">
          Platform Administration
        </span>
        <h1 className="font-display text-3xl font-bold mt-1 flex items-center gap-2">
          <ShieldCheck className="text-saffron-500" />
          Admin Control Dashboard
        </h1>
        <p className="text-sm text-espresso-700/75 dark:text-cream-300/75 mt-1">
          Verify restaurant partners, inspect real vs. demo data counts, and
          moderate customer reviews.
        </p>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadAdmin} />}

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Users', value: stats.totalUsers },
          { label: 'Restaurants', value: stats.totalRestaurants },
          { label: 'Food Items', value: stats.totalFoods },
          { label: 'Total Reviews', value: stats.totalReviews },
          { label: 'Live Reviews', value: stats.realReviewsCount },
          { label: 'Demo Reviews', value: stats.demoReviewsCount },
        ].map((s) => (
          <div key={s.label} className="card-warm p-4 text-center">
            <p className="text-2xl font-extrabold text-saffron-600 dark:text-saffron-400">
              {s.value}
            </p>
            <p className="text-xs font-semibold text-espresso-700/75 dark:text-cream-300/75">
              {s.label}
            </p>
          </div>
        ))}
      </div>

      {/* Restaurant Owner Verification */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold">
          Restaurant Owner Verifications
        </h2>
        <div className="card-warm overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-cream-100 dark:bg-espresso-800 text-xs uppercase">
              <tr>
                <th className="p-3.5">Business</th>
                <th className="p-3.5">Owner</th>
                <th className="p-3.5">Phone</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-200 dark:divide-espresso-800">
              {owners.map((o) => (
                <tr key={o._id}>
                  <td className="p-3.5 font-semibold">{o.businessName}</td>
                  <td className="p-3.5 text-xs">
                    {o.userId?.name} ({o.userId?.email})
                  </td>
                  <td className="p-3.5 text-xs">{o.phone}</td>
                  <td className="p-3.5">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        o.verificationStatus === 'verified'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : o.verificationStatus === 'rejected'
                            ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                            : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {o.verificationStatus}
                    </span>
                  </td>
                  <td className="p-3.5 flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleVerifyOwner(o._id, 'verified')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                    >
                      <CheckCircle2 size={13} /> Verify
                    </button>
                    <button
                      type="button"
                      onClick={() => handleVerifyOwner(o._id, 'rejected')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-semibold"
                    >
                      <XCircle size={13} /> Reject
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Restaurants Verification */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold">
          Restaurants Directory ({restaurants.length})
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {restaurants.map((r) => (
            <div
              key={r._id}
              className="card-warm p-4 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="font-bold text-sm truncate">{r.name}</p>
                <p className="text-xs text-espresso-700/75 dark:text-cream-300/75">
                  {r.city} · ★ {r.overallFoodRating.toFixed(1)} ({r.totalReviews})
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleToggleRestaurantVerify(r)}
                className={`px-3 py-1 rounded-lg text-xs font-bold shrink-0 ${
                  r.isVerified
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                }`}
              >
                {r.isVerified ? 'Verified' : 'Approve'}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Review Moderation */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold">
          Review Moderation Queue
        </h2>
        <div className="space-y-3">
          {reviews.map((rev) => {
            const dish =
              typeof rev.foodItemId === 'object' ? rev.foodItemId : null;
            const rest =
              typeof rev.restaurantId === 'object' ? rev.restaurantId : null;
            return (
              <div
                key={rev._id}
                className="card-warm p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold text-sm">
                      {dish?.name || 'Dish'}
                    </span>
                    <span className="text-espresso-700/75 dark:text-cream-300/75">
                      at {rest?.name || 'Restaurant'}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-saffron-500 text-white font-bold">
                      <Star size={11} className="fill-current" />
                      {rev.rating}/5
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        rev.isDemo
                          ? 'bg-cream-200 dark:bg-espresso-800'
                          : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {rev.isDemo ? 'Demo' : 'Live'}
                    </span>
                  </div>
                  <p className="text-xs text-espresso-800 dark:text-cream-200">
                    &ldquo;{rev.comment}&rdquo; — {rev.userId?.name}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleDeleteReview(rev._id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-500/10 text-rose-600 hover:bg-rose-600 hover:text-white text-xs font-bold shrink-0 transition-colors"
                >
                  <Trash2 size={14} /> Remove
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
