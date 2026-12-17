import { Award, Info, MapPin, Star, Trophy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../components/StateFeedback';
import { apiFetch, resolveAssetUrl } from '../lib/api';
import { FoodItem, Restaurant } from '../types';

const LEADERBOARD_TABS = [
  { id: 'chicken-biryani', label: 'Top 10 Chicken Biryani' },
  { id: 'dosa', label: 'Best-Rated Dosa' },
  { id: 'pizza', label: 'Best-Rated Pizza' },
  { id: 'burgers', label: 'Best-Rated Burgers' },
  { id: 'popular-dishes', label: 'Most Popular Dishes' },
  { id: 'restaurants', label: 'Best-Rated Restaurants' },
];

export function LeaderboardPage() {
  const [type, setType] = useState('chicken-biryani');
  const [city, setCity] = useState('All');
  const [cities, setCities] = useState<string[]>([]);
  const [kind, setKind] = useState<'foods' | 'restaurants'>('foods');
  const [entries, setEntries] = useState<Array<FoodItem | Restaurant>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadLeaderboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch<{
        kind: 'foods' | 'restaurants';
        cities: string[];
        entries: Array<FoodItem | Restaurant>;
      }>(
        `/leaderboards?type=${encodeURIComponent(type)}&city=${encodeURIComponent(city)}`
      );
      setKind(res.kind);
      setCities(res.cities);
      setEntries(res.entries);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load leaderboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadLeaderboard();
  }, [type, city]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-saffron-600 dark:text-saffron-400 inline-flex items-center gap-1">
            <Trophy size={14} /> City-Wise Food Leaderboards
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold mt-1">
            Top Rated Dishes &amp; Restaurants
          </h1>
          <p className="text-sm text-espresso-700/75 dark:text-cream-300/75 mt-1">
            Ranked fairly using weighted score + review volume so 1-review spikes
            never outrank proven favourites.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-white dark:bg-espresso-900 px-3.5 py-2 rounded-xl border border-cream-300 dark:border-espresso-700">
          <MapPin size={16} className="text-saffron-500" />
          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="bg-transparent text-sm font-semibold focus:outline-none"
          >
            <option value="All">All Cities</option>
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2">
        {LEADERBOARD_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setType(t.id)}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
              type === t.id
                ? 'bg-saffron-500 text-white shadow-sm'
                : 'bg-cream-100 dark:bg-espresso-800 hover:bg-cream-200 dark:hover:bg-espresso-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="rounded-xl bg-cream-100 dark:bg-espresso-900/70 border border-cream-200 dark:border-espresso-800 px-4 py-3 text-xs text-espresso-700/85 dark:text-cream-300/85 flex items-center gap-2">
        <Info size={15} className="text-saffron-500 shrink-0" />
        Every entry shows both its average rating and total review count so you
        can judge sample confidence before ordering.
      </div>

      {error && <ErrorBanner message={error} onRetry={loadLeaderboard} />}
      {loading && <LoadingSpinner label="Calculating city rankings..." />}

      {!loading && !error && (
        <>
          {entries.length === 0 ? (
            <EmptyState
              title="No ranked items in this city yet"
              description="Try switching to All Cities or add a review to kickstart the leaderboard."
            />
          ) : (
            <div className="space-y-3">
              {entries.map((entry, idx) => {
                const rank = idx + 1;
                if (kind === 'restaurants') {
                  const rest = entry as Restaurant;
                  return (
                    <Link
                      key={rest._id}
                      to={`/restaurants/${rest._id}`}
                      className="card-warm p-4 flex items-center gap-4 hover:border-saffron-400 transition-colors"
                    >
                      <div
                        className={`w-10 h-10 rounded-xl font-extrabold flex items-center justify-center shrink-0 ${
                          rank === 1
                            ? 'bg-amber-400 text-espresso-950'
                            : rank === 2
                              ? 'bg-slate-300 text-espresso-950'
                              : rank === 3
                                ? 'bg-amber-700 text-white'
                                : 'bg-cream-200 dark:bg-espresso-800 text-espresso-800 dark:text-cream-200'
                        }`}
                      >
                        #{rank}
                      </div>
                      <img
                        src={resolveAssetUrl(rest.coverImage)}
                        alt={rest.name}
                        className="w-16 h-16 rounded-xl object-cover shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-base truncate">{rest.name}</h3>
                        <p className="text-xs text-espresso-700/75 dark:text-cream-300/75">
                          {rest.city} · {rest.cuisines.slice(0, 3).join(', ')}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-sm font-bold">
                          <Star size={13} className="fill-current" />
                          {rest.overallFoodRating.toFixed(1)}/5
                        </span>
                        <p className="text-[11px] text-espresso-700/75 dark:text-cream-300/75 mt-1">
                          {rest.totalReviews} dish reviews
                        </p>
                      </div>
                    </Link>
                  );
                }

                const food = entry as FoodItem;
                const rest =
                  typeof food.restaurantId === 'object'
                    ? (food.restaurantId as Restaurant)
                    : null;

                return (
                  <Link
                    key={food._id}
                    to={`/foods/${food._id}`}
                    className="card-warm p-4 flex items-center gap-4 hover:border-saffron-400 transition-colors"
                  >
                    <div
                      className={`w-10 h-10 rounded-xl font-extrabold flex items-center justify-center shrink-0 ${
                        rank === 1
                          ? 'bg-amber-400 text-espresso-950'
                          : rank === 2
                            ? 'bg-slate-300 text-espresso-950'
                            : rank === 3
                              ? 'bg-amber-700 text-white'
                              : 'bg-cream-200 dark:bg-espresso-800 text-espresso-800 dark:text-cream-200'
                      }`}
                    >
                      {rank <= 3 ? <Award size={18} /> : `#${rank}`}
                    </div>

                    <img
                      src={resolveAssetUrl(food.image)}
                      alt={food.name}
                      className="w-16 h-16 rounded-xl object-cover shrink-0"
                    />

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-saffron-600">
                          #{rank}
                        </span>
                        <h3 className="font-bold text-base truncate">{food.name}</h3>
                      </div>
                      {rest && (
                        <p className="text-xs text-espresso-700/75 dark:text-cream-300/75 truncate">
                          {rest.name} · {rest.city} · ₹{food.price}
                        </p>
                      )}
                    </div>

                    <div className="text-right shrink-0">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-saffron-500 text-white text-sm font-bold">
                        <Star size={13} className="fill-current" />
                        {food.averageRating.toFixed(1)}/5
                      </span>
                      <p className="text-[11px] text-espresso-700/75 dark:text-cream-300/75 mt-1">
                        {food.totalRatings} {food.totalRatings === 1 ? 'review' : 'reviews'}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
