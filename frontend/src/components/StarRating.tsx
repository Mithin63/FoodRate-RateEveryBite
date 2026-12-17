import { Star } from 'lucide-react';

interface StarDisplayProps {
  rating: number;
  count?: number;
  size?: 'sm' | 'md' | 'lg';
  showCount?: boolean;
}

export function StarBadge({
  rating,
  count,
  size = 'md',
  showCount = true,
}: StarDisplayProps) {
  const sizeClasses =
    size === 'sm'
      ? 'text-xs px-2 py-0.5'
      : size === 'lg'
        ? 'text-base px-3 py-1'
        : 'text-sm px-2.5 py-0.5';

  const iconSize = size === 'sm' ? 12 : size === 'lg' ? 17 : 14;

  return (
    <div className="inline-flex items-center gap-1.5">
      <span
        className={`inline-flex items-center gap-1 rounded-lg font-bold ${
          rating >= 4.5
            ? 'bg-emerald-600 text-white'
            : rating >= 3.8
              ? 'bg-saffron-500 text-white'
              : rating > 0
                ? 'bg-amber-500 text-white'
                : 'bg-cream-200 text-espresso-700 dark:bg-espresso-800 dark:text-cream-300'
        } ${sizeClasses}`}
      >
        <Star size={iconSize} className="fill-current" />
        <span>{rating > 0 ? rating.toFixed(1) : 'New'}</span>
      </span>
      {showCount && typeof count === 'number' && (
        <span className="text-xs font-medium text-espresso-700/75 dark:text-cream-300/75">
          ({count} {count === 1 ? 'rating' : 'ratings'})
        </span>
      )}
    </div>
  );
}

interface InteractiveStarsProps {
  value: number;
  onChange: (value: number) => void;
  size?: number;
  label?: string;
}

export function InteractiveStars({
  value,
  onChange,
  size = 24,
  label,
}: InteractiveStarsProps) {
  return (
    <div className="flex items-center gap-2">
      {label && (
        <span className="text-sm font-medium text-espresso-800 dark:text-cream-200 min-w-[130px]">
          {label}
        </span>
      )}
      <div className="flex items-center gap-1" role="radiogroup" aria-label={label || 'Rating'}>
        {[1, 2, 3, 4, 5].map((star) => {
          const active = star <= value;
          return (
            <button
              key={star}
              type="button"
              onClick={() => onChange(star)}
              className="p-0.5 transition-transform hover:scale-110 focus:outline-none"
              aria-label={`Rate ${star} out of 5`}
            >
              <Star
                size={size}
                className={
                  active
                    ? 'fill-saffron-500 text-saffron-500'
                    : 'text-cream-300 dark:text-espresso-700'
                }
              />
            </button>
          );
        })}
      </div>
      <span className="text-xs font-semibold text-saffron-600 dark:text-saffron-300 ml-1">
        {value}/5
      </span>
    </div>
  );
}
