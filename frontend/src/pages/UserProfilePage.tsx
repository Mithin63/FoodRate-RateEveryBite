import { Camera, Edit3, Heart, MapPin, Star, Trash2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FoodCard } from '../components/FoodCard';
import { RestaurantCard } from '../components/RestaurantCard';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../components/StateFeedback';
import { useAuth } from '../context/AuthContext';
import { apiFetch, resolveAssetUrl, uploadImages } from '../lib/api';
import { FoodItem, Restaurant, Review } from '../types';

export function UserProfilePage() {
  const { user, setUser } = useAuth();
  const [stats, setStats] = useState({
    totalReviews: 0,
    totalRatings: 0,
    favouriteRestaurants: 0,
    favouriteDishes: 0,
  });
  const [reviews, setReviews] = useState<Review[]>([]);
  const [favRestaurants, setFavRestaurants] = useState<Restaurant[]>([]);
  const [favFoods, setFavFoods] = useState<FoodItem[]>([]);
  const [tab, setTab] = useState<'reviews' | 'foods' | 'restaurants'>('reviews');
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [city, setCity] = useState(user?.city || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [avatar, setAvatar] = useState(user?.avatar || '');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadProfile = async () => {
    setLoading(true);
    setError('');
    try {
      const [meRes, revRes, favRes] = await Promise.all([
        apiFetch<{ user: typeof user; stats: typeof stats }>('/auth/me'),
        apiFetch<{ reviews: Review[] }>('/reviews/my'),
        apiFetch<{ restaurants: Restaurant[]; foods: FoodItem[] }>('/favourites'),
      ]);
      if (meRes.user) {
        setUser(meRes.user);
        setName(meRes.user.name);
        setCity(meRes.user.city);
        setBio(meRes.user.bio || '');
        setAvatar(meRes.user.avatar);
      }
      setStats(meRes.stats);
      setReviews(revRes.reviews);
      setFavRestaurants(favRes.restaurants);
      setFavFoods(favRes.foods);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load profile');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadProfile();
  }, []);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    try {
      const urls = await uploadImages([files[0]]);
      if (urls[0]) setAvatar(urls[0]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Avatar upload failed');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await apiFetch<{ user: NonNullable<typeof user> }>('/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({ name, city, bio, avatar }),
      });
      setUser(res.user);
      setEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Profile update failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    if (!confirm('Delete this review?')) return;
    await apiFetch(`/reviews/${reviewId}`, { method: 'DELETE' });
    await loadProfile();
  };

  if (loading) return <LoadingSpinner label="Loading your FoodRate profile..." />;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {error && <ErrorBanner message={error} onRetry={loadProfile} />}

      {/* Profile Header */}
      <div className="card-warm p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <div className="relative">
            <img
              src={resolveAssetUrl(avatar || user?.avatar || '')}
              alt={user?.name}
              className="w-20 h-20 sm:w-24 sm:h-24 rounded-full object-cover border-4 border-saffron-400"
            />
            {editing && (
              <label className="absolute bottom-0 right-0 p-1.5 rounded-full bg-saffron-500 text-white cursor-pointer shadow">
                <Camera size={14} />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </label>
            )}
          </div>
          <div>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase bg-saffron-500/15 text-saffron-700 dark:text-saffron-300">
              {user?.role}
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1">
              {user?.name}
            </h1>
            <p className="text-xs text-espresso-700/75 dark:text-cream-300/75 flex items-center gap-1 mt-0.5">
              <MapPin size={12} className="text-saffron-500" />
              {user?.city} · {user?.email}
            </p>
            {user?.bio && (
              <p className="text-sm text-espresso-800 dark:text-cream-200 mt-2 max-w-xl">
                {user.bio}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setEditing((prev) => !prev)}
          className="btn-secondary text-sm"
        >
          <Edit3 size={15} />
          {editing ? 'Cancel Edit' : 'Edit Profile'}
        </button>
      </div>

      {editing && (
        <form onSubmit={handleSaveProfile} className="card-warm p-6 space-y-4">
          <h2 className="font-bold text-lg">Update Profile</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-warm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">City</label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="input-warm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Bio</label>
            <input
              type="text"
              maxLength={300}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell others what dishes you love..."
              className="input-warm"
            />
          </div>
          <button type="submit" disabled={saving} className="btn-primary text-sm">
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Reviews', value: stats.totalReviews },
          { label: 'Total Ratings', value: stats.totalRatings },
          { label: 'Favourite Dishes', value: stats.favouriteDishes },
          { label: 'Favourite Restaurants', value: stats.favouriteRestaurants },
        ].map((s) => (
          <div key={s.label} className="card-warm p-4 text-center">
            <p className="text-2xl font-extrabold text-saffron-600 dark:text-saffron-400">
              {s.value}
            </p>
            <p className="text-xs font-semibold text-espresso-700/80 dark:text-cream-300/80 mt-0.5">
              {s.label}
            </p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-cream-200 dark:border-espresso-800 pb-3">
        <button
          type="button"
          onClick={() => setTab('reviews')}
          className={`px-4 py-2 rounded-xl text-sm font-bold ${
            tab === 'reviews'
              ? 'bg-saffron-500 text-white'
              : 'bg-cream-100 dark:bg-espresso-800'
          }`}
        >
          Review History ({reviews.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('foods')}
          className={`px-4 py-2 rounded-xl text-sm font-bold ${
            tab === 'foods'
              ? 'bg-saffron-500 text-white'
              : 'bg-cream-100 dark:bg-espresso-800'
          }`}
        >
          Favourite Dishes ({favFoods.length})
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
          Favourite Restaurants ({favRestaurants.length})
        </button>
      </div>

      {tab === 'reviews' &&
        (reviews.length === 0 ? (
          <EmptyState
            title="No reviews written yet"
            description="Discover a restaurant and rate your favourite dish to build your foodie journal."
            action={
              <Link to="/discover" className="btn-primary text-sm">
                Explore Dishes
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {reviews.map((rev) => {
              const dish =
                typeof rev.foodItemId === 'object' ? rev.foodItemId : null;
              const rest =
                typeof rev.restaurantId === 'object' ? rev.restaurantId : null;
              return (
                <div
                  key={rev._id}
                  className="card-warm p-5 flex flex-col sm:flex-row gap-4 justify-between"
                >
                  <div className="flex gap-4">
                    {dish && (
                      <img
                        src={resolveAssetUrl(dish.image)}
                        alt={dish.name}
                        className="w-20 h-20 rounded-xl object-cover shrink-0"
                      />
                    )}
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        {dish && (
                          <Link
                            to={`/foods/${dish._id}`}
                            className="font-bold text-base hover:text-saffron-600"
                          >
                            {dish.name}
                          </Link>
                        )}
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-saffron-500 text-white text-xs font-bold">
                          <Star size={11} className="fill-current" />
                          {rev.rating}/5
                        </span>
                      </div>
                      {rest && (
                        <p className="text-xs text-espresso-700/75 dark:text-cream-300/75">
                          {rest.name} · {rest.city}
                        </p>
                      )}
                      <p className="text-sm mt-1">{rev.comment}</p>
                    </div>
                  </div>
                  <div className="flex sm:flex-col items-end justify-between gap-2 shrink-0">
                    <span className="text-xs text-espresso-700/60 dark:text-cream-300/60">
                      {new Date(rev.updatedAt).toLocaleDateString()}
                    </span>
                    <div className="flex items-center gap-2">
                      {dish && (
                        <Link
                          to={`/foods/${dish._id}/review`}
                          className="btn-secondary text-xs py-1.5 px-3"
                        >
                          <Edit3 size={13} /> Edit
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteReview(rev._id)}
                        className="p-2 rounded-lg text-rose-600 hover:bg-rose-500/10"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ))}

      {tab === 'foods' &&
        (favFoods.length === 0 ? (
          <EmptyState
            title="No favourite dishes yet"
            description="Tap the heart icon on any dish to bookmark it here."
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {favFoods.map((food) => (
              <FoodCard key={food._id} food={food} isFavourited />
            ))}
          </div>
        ))}

      {tab === 'restaurants' &&
        (favRestaurants.length === 0 ? (
          <EmptyState
            title="No favourite restaurants yet"
            description="Save your go-to spots to quickly inspect their top-rated dishes."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {favRestaurants.map((rest) => (
              <RestaurantCard key={rest._id} restaurant={rest} />
            ))}
          </div>
        ))}
    </div>
  );
}
