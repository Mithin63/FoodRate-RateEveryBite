import {
  Camera,
  CheckCircle2,
  Edit3,
  Flame,
  Heart,
  MapPin,
  MessageSquare,
  Star,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../components/StateFeedback';
import { useAuth } from '../context/AuthContext';
import { apiFetch, resolveAssetUrl } from '../lib/api';
import { FoodItem, Restaurant, Review } from '../types';

export function FoodDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [food, setFood] = useState<FoodItem | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [distribution, setDistribution] = useState<Record<number, number>>({
    5: 0,
    4: 0,
    3: 0,
    2: 0,
    1: 0,
  });
  const [reviewPhotos, setReviewPhotos] = useState<string[]>([]);
  const [isFavourited, setIsFavourited] = useState(false);
  const [userReview, setUserReview] = useState<Review | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDish = async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch<{
        food: FoodItem;
        reviews: Review[];
        distribution: Record<number, number>;
        reviewPhotos: string[];
        isFavourited: boolean;
        userReview: Review | null;
      }>(`/foods/${id}`);
      setFood(res.food);
      setReviews(res.reviews);
      setDistribution(res.distribution);
      setReviewPhotos(res.reviewPhotos);
      setIsFavourited(res.isFavourited);
      setUserReview(res.userReview);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dish details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDish();
  }, [id]);

  const handleToggleFav = async () => {
    if (!user) {
      navigate('/auth');
      return;
    }
    if (!food) return;
    const restaurantId =
      typeof food.restaurantId === 'object'
        ? food.restaurantId._id
        : food.restaurantId;
    const res = await apiFetch<{ favourited: boolean }>('/favourites/toggle', {
      method: 'POST',
      body: JSON.stringify({
        targetType: 'food',
        restaurantId,
        foodItemId: food._id,
      }),
    });
    setIsFavourited(res.favourited);
  };

  const handleDeleteReview = async (reviewId: string) => {
    if (!confirm('Delete your review? Ratings will be recalculated automatically.')) {
      return;
    }
    await apiFetch(`/reviews/${reviewId}`, { method: 'DELETE' });
    await loadDish();
  };

  if (loading && !food) {
    return <LoadingSpinner label="Loading dish ratings and reviews..." />;
  }
  if (error) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-10">
        <ErrorBanner message={error} onRetry={loadDish} />
      </div>
    );
  }
  if (!food) return null;

  const restaurant =
    typeof food.restaurantId === 'object'
      ? (food.restaurantId as Restaurant)
      : null;

  const subMetrics = [
    { label: 'Taste', value: food.avgTaste },
    { label: 'Quantity', value: food.avgQuantity },
    { label: 'Presentation', value: food.avgPresentation },
    { label: 'Value for Money', value: food.avgValueForMoney },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Top Dish Overview Card */}
      <div className="card-warm overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-5 h-72 lg:h-auto bg-cream-200 dark:bg-espresso-800 relative">
          <img
            src={resolveAssetUrl(food.image)}
            alt={food.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute top-4 left-4 flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-white/95 text-espresso-900 shadow flex items-center gap-1.5">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  food.isVeg ? 'bg-emerald-600' : 'bg-rose-600'
                }`}
              />
              {food.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
            </span>
            {food.popularityScore >= 14 && (
              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-saffron-500 text-white shadow flex items-center gap-1">
                <Flame size={12} className="fill-current" /> Popular
              </span>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div>
            {restaurant && (
              <Link
                to={`/restaurants/${restaurant._id}`}
                className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-saffron-600 dark:text-saffron-400 hover:underline"
              >
                <MapPin size={13} />
                {restaurant.name} · {restaurant.city}
              </Link>
            )}

            <div className="flex flex-wrap items-start justify-between gap-4 mt-2">
              <h1 className="font-display text-3xl sm:text-4xl font-bold">
                {food.name}
              </h1>
              <span className="text-2xl font-extrabold text-espresso-900 dark:text-cream-50">
                ₹{food.price}
              </span>
            </div>

            <p className="mt-3 text-sm text-espresso-700/85 dark:text-cream-200/85">
              {food.description}
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-cream-100 dark:bg-espresso-800">
                {food.category}
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-cream-100 dark:bg-espresso-800">
                {food.cuisine}
              </span>
              {food.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-3 py-1 rounded-full text-xs font-semibold bg-saffron-500/10 text-saffron-700 dark:text-saffron-300"
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>

          {/* Overall + Actions */}
          <div className="pt-4 border-t border-cream-200 dark:border-espresso-800 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="px-3.5 py-2 rounded-2xl bg-saffron-500 text-white font-bold text-xl flex items-center gap-1.5 shadow">
                <Star size={20} className="fill-current" />
                {food.averageRating > 0 ? food.averageRating.toFixed(1) : 'New'}
              </div>
              <div>
                <p className="text-sm font-bold">
                  {food.averageRating > 0 ? `${food.averageRating.toFixed(1)} out of 5` : 'Not yet rated'}
                </p>
                <p className="text-xs text-espresso-700/75 dark:text-cream-300/75">
                  Based on {food.totalRatings}{' '}
                  {food.totalRatings === 1 ? 'review' : 'reviews'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleToggleFav}
                className="btn-secondary text-sm"
              >
                <Heart
                  size={16}
                  className={isFavourited ? 'fill-rose-500 text-rose-500' : ''}
                />
                {isFavourited ? 'Saved' : 'Save Dish'}
              </button>

              <Link to={`/foods/${food._id}/review`} className="btn-primary text-sm">
                {userReview ? (
                  <>
                    <Edit3 size={16} /> Edit Your Review
                  </>
                ) : (
                  <>
                    <Star size={16} /> Rate This Dish
                  </>
                )}
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Sub-ratings & Rating Distribution */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card-warm p-6 space-y-4">
          <h2 className="font-bold text-lg">Quality Breakdown</h2>
          <div className="space-y-3">
            {subMetrics.map((m) => (
              <div key={m.label} className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span>{m.label}</span>
                  <span className="text-saffron-600 dark:text-saffron-400">
                    {m.value > 0 ? `${m.value.toFixed(1)} / 5` : '—'}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-cream-200 dark:bg-espresso-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-saffron-400 to-saffron-600 transition-all"
                    style={{ width: `${(m.value / 5) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card-warm p-6 space-y-4">
          <h2 className="font-bold text-lg">Rating Distribution</h2>
          <div className="space-y-2.5">
            {[5, 4, 3, 2, 1].map((stars) => {
              const count = distribution[stars] || 0;
              const pct =
                food.totalRatings > 0
                  ? Math.round((count / food.totalRatings) * 100)
                  : 0;
              return (
                <div key={stars} className="flex items-center gap-3 text-xs">
                  <span className="w-10 font-bold flex items-center gap-1">
                    {stars} <Star size={11} className="fill-saffron-500 text-saffron-500" />
                  </span>
                  <div className="flex-1 h-2.5 rounded-full bg-cream-200 dark:bg-espresso-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-600"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-14 text-right text-espresso-700/75 dark:text-cream-300/75">
                    {count} ({pct}%)
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Customer Photos */}
      {reviewPhotos.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-bold text-lg flex items-center gap-2">
            <Camera size={18} className="text-saffron-500" />
            Customer Food Photos ({reviewPhotos.length})
          </h2>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {reviewPhotos.map((photo, idx) => (
              <img
                key={`${photo}-${idx}`}
                src={resolveAssetUrl(photo)}
                alt={`${food.name} customer photo`}
                className="w-32 h-32 rounded-2xl object-cover shrink-0 border border-cream-200 dark:border-espresso-700"
              />
            ))}
          </div>
        </section>
      )}

      {/* Customer Reviews */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold">
            Customer Reviews ({reviews.length})
          </h2>
          <Link to={`/foods/${food._id}/review`} className="btn-secondary text-sm">
            {userReview ? 'Edit Your Review' : '+ Write a Review'}
          </Link>
        </div>

        {reviews.length === 0 ? (
          <EmptyState
            title="No reviews yet for this dish"
            description="Be the first to taste and rate this item!"
            action={
              <Link to={`/foods/${food._id}/review`} className="btn-primary text-sm">
                Write First Review
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {reviews.map((review) => {
              const isOwn = user?.id === review.userId?._id;
              return (
                <div key={review._id} className="card-warm p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={resolveAssetUrl(review.userId?.avatar || '')}
                        alt={review.userId?.name || 'Reviewer'}
                        className="w-10 h-10 rounded-full object-cover border border-cream-300"
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm">
                            {review.userId?.name || review.demoAuthorName || 'Foodie'}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              review.isDemo
                                ? 'bg-cream-200 dark:bg-espresso-800 text-espresso-700 dark:text-cream-300'
                                : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1'
                            }`}
                          >
                            {!review.isDemo && <CheckCircle2 size={10} />}
                            {review.isDemo ? 'Demo Review' : 'Customer Review'}
                          </span>
                        </div>
                        <p className="text-xs text-espresso-700/70 dark:text-cream-300/70">
                          {new Date(review.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-saffron-500 text-white text-xs font-bold">
                        <Star size={12} className="fill-current" />
                        {review.rating}/5
                      </span>
                      {(isOwn || user?.role === 'admin') && (
                        <>
                          {isOwn && (
                            <Link
                              to={`/foods/${food._id}/review`}
                              className="p-1.5 rounded-lg hover:bg-cream-100 dark:hover:bg-espresso-800 text-espresso-700 dark:text-cream-200"
                              title="Edit review"
                            >
                              <Edit3 size={15} />
                            </Link>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteReview(review._id)}
                            className="p-1.5 rounded-lg hover:bg-rose-500/10 text-rose-600"
                            title="Delete review"
                          >
                            <Trash2 size={15} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Sub-ratings chips */}
                  <div className="flex flex-wrap gap-2 text-[11px]">
                    <span className="px-2.5 py-1 rounded-lg bg-cream-100 dark:bg-espresso-800">
                      Taste: <strong>{review.subRatings.taste}/5</strong>
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-cream-100 dark:bg-espresso-800">
                      Quantity: <strong>{review.subRatings.quantity}/5</strong>
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-cream-100 dark:bg-espresso-800">
                      Presentation:{' '}
                      <strong>{review.subRatings.presentation}/5</strong>
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-cream-100 dark:bg-espresso-800">
                      Value: <strong>{review.subRatings.valueForMoney}/5</strong>
                    </span>
                  </div>

                  <p className="text-sm text-espresso-900 dark:text-cream-100 leading-relaxed">
                    {review.comment}
                  </p>

                  {review.photos && review.photos.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {review.photos.map((p, idx) => (
                        <img
                          key={`${p}-${idx}`}
                          src={resolveAssetUrl(p)}
                          alt="Customer upload"
                          className="w-24 h-24 rounded-xl object-cover border border-cream-200 dark:border-espresso-700"
                        />
                      ))}
                    </div>
                  )}

                  {review.ownerResponse?.text && (
                    <div className="mt-2 p-3.5 rounded-xl bg-saffron-500/10 border border-saffron-500/25 text-xs space-y-1">
                      <p className="font-bold text-saffron-700 dark:text-saffron-300 flex items-center gap-1.5">
                        <MessageSquare size={13} />
                        Response from {restaurant?.name || 'Restaurant Owner'}
                      </p>
                      <p className="text-espresso-800 dark:text-cream-200">
                        {review.ownerResponse.text}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
