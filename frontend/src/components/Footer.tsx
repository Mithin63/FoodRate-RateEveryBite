import { UtensilsCrossed } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t border-cream-200 dark:border-espresso-800 bg-cream-100/70 dark:bg-espresso-950 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-4 gap-8 text-sm">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-lg bg-saffron-500 text-white flex items-center justify-center">
              <UtensilsCrossed size={16} />
            </div>
            <span className="font-display font-bold text-lg">
              FoodRate – Rate Every Bite
            </span>
          </div>
          <p className="text-espresso-700/80 dark:text-cream-300/75 max-w-md">
            Don&apos;t guess from a generic restaurant score. Discover verified ratings for
            every single dish—biryani, dosa, pizza, burgers, and more—calculated
            transparently from real customer reviews.
          </p>
        </div>

        <div>
          <h4 className="font-bold text-espresso-900 dark:text-cream-100 mb-3">
            Explore
          </h4>
          <ul className="space-y-2 text-espresso-700/80 dark:text-cream-300/75">
            <li>
              <Link to="/discover" className="hover:text-saffron-600">
                Discover Restaurants
              </Link>
            </li>
            <li>
              <Link to="/leaderboard" className="hover:text-saffron-600">
                City Food Leaderboards
              </Link>
            </li>
            <li>
              <Link to="/auth" className="hover:text-saffron-600">
                Rate a Dish
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="font-bold text-espresso-900 dark:text-cream-100 mb-3">
            For Restaurants
          </h4>
          <ul className="space-y-2 text-espresso-700/80 dark:text-cream-300/75">
            <li>
              <Link to="/auth?mode=register" className="hover:text-saffron-600">
                Partner Registration
              </Link>
            </li>
            <li>
              <Link to="/owner" className="hover:text-saffron-600">
                Owner Dashboard
              </Link>
            </li>
            <li>
              <Link to="/owner/restaurants/new" className="hover:text-saffron-600">
                List Your Restaurant
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-cream-200 dark:border-espresso-800 py-4 text-center text-xs text-espresso-700/70 dark:text-cream-300/60">
        FoodRate – Rate Every Bite · Powered by MongoDB, Express, React &amp; OpenStreetMap
      </div>
    </footer>
  );
}
