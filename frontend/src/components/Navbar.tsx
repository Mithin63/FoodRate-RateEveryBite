import {
  Award,
  ChefHat,
  Compass,
  Heart,
  LogOut,
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  User as UserIcon,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { resolveAssetUrl } from '../lib/api';

export function Navbar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold transition-colors ${
      isActive
        ? 'bg-saffron-500/15 text-saffron-600 dark:text-saffron-300'
        : 'text-espresso-800 dark:text-cream-200 hover:bg-cream-200/70 dark:hover:bg-espresso-800'
    }`;

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-cream-200 dark:border-espresso-800 bg-cream-50/90 dark:bg-espresso-950/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link
          to="/"
          className="flex items-center gap-2.5 shrink-0"
          onClick={() => setMobileOpen(false)}
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-saffron-500 to-espresso-800 text-white flex items-center justify-center shadow-sm">
            <UtensilsCrossed size={19} />
          </div>
          <div>
            <span className="font-display font-bold text-lg tracking-tight text-espresso-900 dark:text-cream-50 block leading-none">
              FoodRate
            </span>
            <span className="text-[10px] font-semibold tracking-wider uppercase text-saffron-600 dark:text-saffron-400">
              Rate Every Bite
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-1">
          <NavLink to="/discover" className={navLinkClass}>
            <Compass size={16} />
            Discover
          </NavLink>
          <NavLink to="/leaderboard" className={navLinkClass}>
            <Award size={16} />
            Leaderboards
          </NavLink>
          {user && (
            <>
              <NavLink to="/dashboard" className={navLinkClass}>
                Home Feed
              </NavLink>
              <NavLink to="/favourites" className={navLinkClass}>
                <Heart size={16} />
                Favourites
              </NavLink>
            </>
          )}
          {(user?.role === 'owner' || user?.role === 'admin') && (
            <NavLink to="/owner" className={navLinkClass}>
              <ChefHat size={16} />
              Owner Studio
            </NavLink>
          )}
          {user?.role === 'admin' && (
            <NavLink to="/admin" className={navLinkClass}>
              <ShieldCheck size={16} />
              Admin
            </NavLink>
          )}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle light and dark theme"
            className="p-2.5 rounded-xl bg-cream-100 dark:bg-espresso-800 text-espresso-800 dark:text-cream-100 hover:bg-cream-200 dark:hover:bg-espresso-700 transition-colors"
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          {user ? (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                to="/profile"
                className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl bg-cream-100 dark:bg-espresso-800 hover:bg-cream-200 dark:hover:bg-espresso-700 transition-colors"
              >
                <img
                  src={resolveAssetUrl(user.avatar)}
                  alt={user.name}
                  className="w-7 h-7 rounded-full object-cover border border-saffron-400"
                />
                <div className="text-left">
                  <p className="text-xs font-bold leading-tight max-w-[110px] truncate">
                    {user.name}
                  </p>
                  <p className="text-[10px] uppercase tracking-wider text-saffron-600 dark:text-saffron-400 font-semibold">
                    {user.role}
                  </p>
                </div>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                className="p-2.5 rounded-xl text-espresso-700 dark:text-cream-300 hover:bg-rose-500/10 hover:text-rose-600 transition-colors"
              >
                <LogOut size={18} />
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link to="/auth" className="btn-secondary text-sm py-2">
                Sign In
              </Link>
              <Link to="/auth?mode=register" className="btn-primary text-sm py-2">
                Join Free
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden p-2.5 rounded-xl bg-cream-100 dark:bg-espresso-800"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-cream-200 dark:border-espresso-800 bg-cream-50 dark:bg-espresso-950 px-4 py-4 space-y-2">
          <NavLink
            to="/discover"
            className={navLinkClass}
            onClick={() => setMobileOpen(false)}
          >
            <Compass size={16} /> Discover Restaurants & Dishes
          </NavLink>
          <NavLink
            to="/leaderboard"
            className={navLinkClass}
            onClick={() => setMobileOpen(false)}
          >
            <Award size={16} /> City Food Leaderboards
          </NavLink>
          {user ? (
            <>
              <NavLink
                to="/dashboard"
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                Home Dashboard
              </NavLink>
              <NavLink
                to="/favourites"
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                <Heart size={16} /> Favourites
              </NavLink>
              <NavLink
                to="/profile"
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                <UserIcon size={16} /> Profile ({user.name})
              </NavLink>
              {(user.role === 'owner' || user.role === 'admin') && (
                <NavLink
                  to="/owner"
                  className={navLinkClass}
                  onClick={() => setMobileOpen(false)}
                >
                  <ChefHat size={16} /> Restaurant Owner Dashboard
                </NavLink>
              )}
              {user.role === 'admin' && (
                <NavLink
                  to="/admin"
                  className={navLinkClass}
                  onClick={() => setMobileOpen(false)}
                >
                  <ShieldCheck size={16} /> Admin Dashboard
                </NavLink>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="w-full text-left px-3 py-2 rounded-xl text-sm font-semibold text-rose-600 hover:bg-rose-500/10 flex items-center gap-2"
              >
                <LogOut size={16} /> Sign Out
              </button>
            </>
          ) : (
            <div className="pt-2 flex gap-2">
              <Link
                to="/auth"
                className="btn-secondary flex-1 text-sm"
                onClick={() => setMobileOpen(false)}
              >
                Sign In
              </Link>
              <Link
                to="/auth?mode=register"
                className="btn-primary flex-1 text-sm"
                onClick={() => setMobileOpen(false)}
              >
                Register
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
