import { ArrowLeft, Navigation, Upload } from 'lucide-react';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { RestaurantMap } from '../components/RestaurantMap';
import { ErrorBanner } from '../components/StateFeedback';
import { apiFetch, resolveAssetUrl, uploadImages } from '../lib/api';

const CUISINE_OPTIONS = [
  'Indian',
  'Hyderabadi',
  'South Indian',
  'North Indian',
  'Mughlai',
  'Chinese',
  'Italian',
  'Pizza',
  'Burgers',
  'Cafe',
  'Desserts',
];

const DEFAULT_COVER =
  'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1000&q=80';

export function AddRestaurantPage() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [cuisines, setCuisines] = useState<string[]>(['Indian']);
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Hyderabad');
  const [stateName, setStateName] = useState('Telangana');
  const [phone, setPhone] = useState('');
  const [priceRange, setPriceRange] = useState(2);
  const [openingHours, setOpeningHours] = useState('11:00 AM - 11:00 PM');
  const [latitude, setLatitude] = useState(17.4239);
  const [longitude, setLongitude] = useState(78.4738);
  const [coverImage, setCoverImage] = useState(DEFAULT_COVER);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const toggleCuisine = (c: string) => {
    setCuisines((prev) =>
      prev.includes(c)
        ? prev.length > 1
          ? prev.filter((item) => item !== c)
          : prev
        : [...prev, c]
    );
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setLatitude(Number(pos.coords.latitude.toFixed(6)));
      setLongitude(Number(pos.coords.longitude.toFixed(6)));
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const urls = await uploadImages([file]);
      if (urls[0]) setCoverImage(urls[0]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await apiFetch<{ restaurant: { _id: string } }>('/restaurants', {
        method: 'POST',
        body: JSON.stringify({
          name,
          description,
          cuisines,
          address,
          city,
          state: stateName,
          phone,
          priceRange,
          openingHours,
          latitude,
          longitude,
          coverImage,
        }),
      });
      navigate(`/restaurants/${res.restaurant._id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to register restaurant');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Link
        to="/owner"
        className="inline-flex items-center gap-1.5 text-sm font-semibold hover:text-saffron-600"
      >
        <ArrowLeft size={16} /> Back to Owner Studio
      </Link>

      <div className="card-warm p-6 sm:p-8 space-y-6">
        <div>
          <h1 className="font-display text-3xl font-bold">
            Register Your Restaurant
          </h1>
          <p className="text-sm text-espresso-700/75 dark:text-cream-300/75 mt-1">
            Add your restaurant details and pinpoint its exact location on
            OpenStreetMap.
          </p>
        </div>

        {error && <ErrorBanner message={error} />}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1">
                Restaurant Name
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Deccan Spice Kitchen"
                className="input-warm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Phone</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="input-warm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Description</label>
            <textarea
              required
              minLength={10}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What makes your kitchen and signature dishes special?"
              className="input-warm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-2">
              Cuisines (Select at least one)
            </label>
            <div className="flex flex-wrap gap-2">
              {CUISINE_OPTIONS.map((c) => {
                const selected = cuisines.includes(c);
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => toggleCuisine(c)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                      selected
                        ? 'bg-saffron-500 text-white'
                        : 'bg-cream-100 dark:bg-espresso-800'
                    }`}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold mb-1">
                Street Address
              </label>
              <input
                type="text"
                required
                minLength={5}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Road No. 12, Banjara Hills"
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1">State</label>
              <input
                type="text"
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                className="input-warm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">
                Price Range
              </label>
              <select
                value={priceRange}
                onChange={(e) => setPriceRange(Number(e.target.value))}
                className="input-warm"
              >
                <option value={1}>₹ Budget</option>
                <option value={2}>₹₹ Moderate</option>
                <option value={3}>₹₹₹ Upscale</option>
                <option value={4}>₹₹₹₹ Fine Dining</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">
                Opening Hours
              </label>
              <input
                type="text"
                value={openingHours}
                onChange={(e) => setOpeningHours(e.target.value)}
                className="input-warm"
              />
            </div>
          </div>

          {/* Map Location Picker */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold">
                Pin Restaurant Coordinates (Click map or detect GPS)
              </label>
              <button
                type="button"
                onClick={handleUseGps}
                className="btn-secondary text-xs py-1.5 px-3"
              >
                <Navigation size={13} className="text-saffron-500" /> Use My GPS
              </button>
            </div>
            <RestaurantMap
              center={[latitude, longitude]}
              selectableLocation={[latitude, longitude]}
              onSelectLocation={(lat, lng) => {
                setLatitude(lat);
                setLongitude(lng);
              }}
              heightClass="h-60"
            />
            <p className="text-xs text-espresso-700/75 dark:text-cream-300/75">
              Coordinates: {latitude}, {longitude}
            </p>
          </div>

          {/* Cover Photo */}
          <div className="space-y-2">
            <label className="block text-xs font-bold">Cover Photograph</label>
            <div className="flex flex-col sm:flex-row gap-4 items-center">
              <img
                src={resolveAssetUrl(coverImage)}
                alt="Cover preview"
                className="w-32 h-24 rounded-xl object-cover border border-cream-300"
              />
              <div className="flex-1 w-full space-y-2">
                <input
                  type="text"
                  value={coverImage}
                  onChange={(e) => setCoverImage(e.target.value)}
                  placeholder="Image URL or upload below"
                  className="input-warm text-xs"
                />
                <label className="btn-secondary text-xs cursor-pointer">
                  <Upload size={14} />
                  {uploading ? 'Uploading...' : 'Upload Restaurant Photo'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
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
            {submitting ? 'Registering Restaurant...' : 'Register Restaurant'}
          </button>
        </form>
      </div>
    </div>
  );
}
