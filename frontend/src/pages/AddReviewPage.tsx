import { ArrowLeft, Camera, Upload, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { InteractiveStars } from '../components/StarRating';
import { ErrorBanner, LoadingSpinner } from '../components/StateFeedback';
import { apiFetch, resolveAssetUrl, uploadImages } from '../lib/api';
import { FoodItem, Restaurant, Review } from '../types';

export function AddReviewPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [food, setFood] = useState<FoodItem | null>(null);
  const [existingReviewId, setExistingReviewId] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [taste, setTaste] = useState(5);
  const [quantity, setQuantity] = useState(5);
  const [presentation, setPresentation] = useState(5);
  const [valueForMoney, setValueForMoney] = useState(5);
  const [comment, setComment] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    apiFetch<{ food: FoodItem; userReview: Review | null }>(`/foods/${id}`)
      .then((res) => {
        setFood(res.food);
        if (res.userReview) {
          setExistingReviewId(res.userReview._id);
          setRating(res.userReview.rating);
          setTaste(res.userReview.subRatings.taste);
          setQuantity(res.userReview.subRatings.quantity);
          setPresentation(res.userReview.subRatings.presentation);
          setValueForMoney(res.userReview.subRatings.valueForMoney);
          setComment(res.userReview.comment);
          setPhotos(res.userReview.photos || []);
        }
      })
      .catch((err) =>
        setError(err instanceof Error ? err.message : 'Unable to load dish')
      )
      .finally(() => setLoading(false));
  }, [id]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    if (photos.length + files.length > 5) {
      setError('Maximum 5 photos allowed per review');
      return;
    }
    setUploading(true);
    setError('');
    try {
      const urls = await uploadImages(files);
      setPhotos((prev) => [...prev, ...urls]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Photo upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!food) return;
    setSubmitting(true);
    setError('');
    try {
      const payload = {
        foodItemId: food._id,
        rating,
        subRatings: { taste, quantity, presentation, valueForMoney },
        comment,
        photos,
      };

      if (existingReviewId) {
        await apiFetch(`/reviews/${existingReviewId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/reviews', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }

      navigate(`/foods/${food._id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save review');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Preparing review form..." />;
  if (!food) return null;

  const restaurant =
    typeof food.restaurantId === 'object'
      ? (food.restaurantId as Restaurant)
      : null;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Link
        to={`/foods/${food._id}`}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-espresso-700 dark:text-cream-300 hover:text-saffron-600"
      >
        <ArrowLeft size={16} /> Back to {food.name}
      </Link>

      <div className="card-warm p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-4 pb-5 border-b border-cream-200 dark:border-espresso-800">
          <img
            src={resolveAssetUrl(food.image)}
            alt={food.name}
            className="w-20 h-20 rounded-2xl object-cover shrink-0"
          />
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-saffron-600 dark:text-saffron-400">
              {existingReviewId ? 'Edit Your Dish Review' : 'Rate This Dish'}
            </span>
            <h1 className="font-display text-2xl font-bold">{food.name}</h1>
            {restaurant && (
              <p className="text-xs text-espresso-700/75 dark:text-cream-300/75">
                {restaurant.name} · {restaurant.city} · ₹{food.price}
              </p>
            )}
          </div>
        </div>

        {existingReviewId && (
          <div className="p-3 rounded-xl bg-saffron-500/10 text-saffron-700 dark:text-saffron-300 text-xs font-semibold">
            You already reviewed this dish. Updating your rating below prevents
            duplicate reviews and recalculates the dish average automatically.
          </div>
        )}

        {error && <ErrorBanner message={error} />}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="p-4 rounded-2xl bg-cream-50 dark:bg-espresso-800/60 space-y-4">
            <div>
              <p className="text-sm font-bold mb-2">Overall Dish Rating</p>
              <InteractiveStars value={rating} onChange={setRating} size={30} />
            </div>

            <div className="pt-3 border-t border-cream-200 dark:border-espresso-700 space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-espresso-700/75 dark:text-cream-300/75">
                Detailed Bite Breakdown
              </p>
              <InteractiveStars label="Taste" value={taste} onChange={setTaste} size={20} />
              <InteractiveStars
                label="Quantity"
                value={quantity}
                onChange={setQuantity}
                size={20}
              />
              <InteractiveStars
                label="Presentation"
                value={presentation}
                onChange={setPresentation}
                size={20}
              />
              <InteractiveStars
                label="Value for Money"
                value={valueForMoney}
                onChange={setValueForMoney}
                size={20}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold mb-1.5">
              Your Honest Review
            </label>
            <textarea
              required
              minLength={5}
              maxLength={1500}
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="How was the spice balance, freshness, portion size, and aroma?"
              className="input-warm"
            />
          </div>

          {/* Photo Upload */}
          <div className="space-y-3">
            <label className="block text-sm font-bold">
              Upload Actual Food Photos (Optional, up to 5)
            </label>
            <label className="flex items-center justify-center gap-2 p-4 rounded-2xl border-2 border-dashed border-cream-300 dark:border-espresso-700 hover:border-saffron-500 cursor-pointer transition-colors text-sm font-semibold text-espresso-700 dark:text-cream-200">
              <Camera size={18} className="text-saffron-500" />
              {uploading ? 'Uploading photos...' : 'Choose food photographs'}
              <Upload size={15} />
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                multiple
                onChange={handlePhotoUpload}
                className="hidden"
                disabled={uploading}
              />
            </label>

            {photos.length > 0 && (
              <div className="flex flex-wrap gap-3">
                {photos.map((url, idx) => (
                  <div key={`${url}-${idx}`} className="relative w-24 h-24">
                    <img
                      src={resolveAssetUrl(url)}
                      alt="Uploaded food"
                      className="w-full h-full object-cover rounded-xl border border-cream-300"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setPhotos((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="absolute -top-2 -right-2 p-1 rounded-full bg-rose-600 text-white shadow"
                      aria-label="Remove photo"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting || uploading}
            className="btn-primary w-full py-3"
          >
            {submitting
              ? 'Saving Review & Updating Ratings...'
              : existingReviewId
                ? 'Update Review'
                : 'Submit Review'}
          </button>
        </form>
      </div>
    </div>
  );
}
