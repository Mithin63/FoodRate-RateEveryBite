import { ArrowLeft, Upload } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../components/StateFeedback';
import { apiFetch, resolveAssetUrl, uploadImages } from '../lib/api';
import { Restaurant } from '../types';

const DEFAULT_FOOD_IMG =
  'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=900&q=80';

export function AddFoodItemPage() {
  const navigate = useNavigate();
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [restaurantId, setRestaurantId] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Biryani');
  const [cuisine, setCuisine] = useState('Indian');
  const [price, setPrice] = useState('299');
  const [isVeg, setIsVeg] = useState(false);
  const [tagsText, setTagsText] = useState('Signature, Fresh');
  const [image, setImage] = useState(DEFAULT_FOOD_IMG);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch<{ restaurants: Restaurant[] }>('/owner/dashboard')
      .then((res) => {
        setRestaurants(res.restaurants);
        if (res.restaurants[0]) setRestaurantId(res.restaurants[0]._id);
      })
      .catch((err) =>
        setError(
          err instanceof Error ? err.message : 'Unable to load your restaurants'
        )
      )
      .finally(() => setLoading(false));
  }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const urls = await uploadImages([file]);
      if (urls[0]) setImage(urls[0]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const tags = tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const res = await apiFetch<{ food: { _id: string } }>('/foods', {
        method: 'POST',
        body: JSON.stringify({
          restaurantId,
          name,
          description,
          category,
          cuisine,
          price: Number(price),
          isVeg,
          tags,
          image,
        }),
      });
      navigate(`/foods/${res.food._id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create food item');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading your restaurants..." />;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Link
        to="/owner"
        className="inline-flex items-center gap-1.5 text-sm font-semibold hover:text-saffron-600"
      >
        <ArrowLeft size={16} /> Back to Owner Studio
      </Link>

      {restaurants.length === 0 ? (
        <EmptyState
          title="Register a restaurant first"
          description="You need at least one restaurant before adding menu dishes."
          action={
            <Link to="/owner/restaurants/new" className="btn-primary text-sm">
              Register Restaurant
            </Link>
          }
        />
      ) : (
        <div className="card-warm p-6 sm:p-8 space-y-6">
          <div>
            <h1 className="font-display text-3xl font-bold">Add Food Item</h1>
            <p className="text-sm text-espresso-700/75 dark:text-cream-300/75 mt-1">
              Add a dish to your menu. Its rating will start as New and grow
              dynamically as customers review it.
            </p>
          </div>

          {error && <ErrorBanner message={error} />}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold mb-1">Restaurant</label>
              <select
                value={restaurantId}
                onChange={(e) => setRestaurantId(e.target.value)}
                className="input-warm"
              >
                {restaurants.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.name} ({r.city})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">Dish Name</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Chicken Biryani"
                  className="input-warm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Price (₹)</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="input-warm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="input-warm"
                >
                  {[
                    'Biryani',
                    'Starters',
                    'Main Course',
                    'Dosa',
                    'Breakfast',
                    'Pizza',
                    'Burgers',
                    'Desserts',
                    'Beverages',
                  ].map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Cuisine</label>
                <input
                  type="text"
                  required
                  value={cuisine}
                  onChange={(e) => setCuisine(e.target.value)}
                  className="input-warm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                Dish Description
              </label>
              <textarea
                required
                minLength={5}
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe ingredients, spice level, and serving style..."
                className="input-warm"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <label className="inline-flex items-center gap-2 text-sm font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={isVeg}
                  onChange={(e) => setIsVeg(e.target.checked)}
                  className="accent-emerald-600 w-4 h-4"
                />
                Vegetarian Dish
              </label>

              <div className="flex-1 min-w-[200px]">
                <input
                  type="text"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="Tags (comma separated)"
                  className="input-warm text-xs"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold">Food Photograph</label>
              <div className="flex flex-col sm:flex-row gap-4 items-center">
                <img
                  src={resolveAssetUrl(image)}
                  alt="Dish preview"
                  className="w-28 h-24 rounded-xl object-cover border border-cream-300"
                />
                <div className="flex-1 w-full space-y-2">
                  <input
                    type="text"
                    value={image}
                    onChange={(e) => setImage(e.target.value)}
                    className="input-warm text-xs"
                  />
                  <label className="btn-secondary text-xs cursor-pointer">
                    <Upload size={14} />
                    {uploading ? 'Uploading...' : 'Upload Dish Photo'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || uploading}
              className="btn-primary w-full py-3"
            >
              {submitting ? 'Adding Food Item...' : 'Publish Food Item'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
