import { ChefHat, Lock, Mail, MapPin, Phone, ShieldCheck, User as UserIcon } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ErrorBanner } from '../components/StateFeedback';
import { getHomeRouteForRole, useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (cfg: {
            client_id: string;
            callback: (resp: { credential: string }) => void;
          }) => void;
          renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
        };
      };
    };
  }
}

export function AuthPage() {
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [role, setRole] = useState<'customer' | 'owner'>('customer');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [city, setCity] = useState('Hyderabad');
  const [businessName, setBusinessName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleConfig, setGoogleConfig] = useState<{
    googleEnabled: boolean;
    googleClientId: string | null;
  }>({ googleEnabled: false, googleClientId: null });

  const { login, register, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;

  useEffect(() => {
    apiFetch<{ googleEnabled: boolean; googleClientId: string | null }>(
      '/auth/config'
    )
      .then(setGoogleConfig)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!googleConfig.googleEnabled || !googleConfig.googleClientId) return;
    const container = document.getElementById('google-signin-btn');
    if (!container) return;

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = () => {
      if (window.google?.accounts?.id && googleConfig.googleClientId) {
        window.google.accounts.id.initialize({
          client_id: googleConfig.googleClientId,
          callback: async (resp) => {
            try {
              const loggedUser = await loginWithGoogle(resp.credential, role);
              navigate(from || getHomeRouteForRole(loggedUser.role), {
                replace: true,
              });
            } catch (err) {
              setError(
                err instanceof Error ? err.message : 'Google Sign-In failed'
              );
            }
          },
        });
        window.google.accounts.id.renderButton(container, {
          theme: 'outline',
          size: 'large',
          width: 340,
        });
      }
    };
    document.body.appendChild(script);
    return () => {
      script.remove();
    };
  }, [googleConfig, loginWithGoogle, navigate, from, role]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user =
        mode === 'login'
          ? await login(email, password)
          : await register({
              name,
              email,
              password,
              role,
              city,
              businessName: role === 'owner' ? businessName : undefined,
              phone: role === 'owner' ? phone : undefined,
            });
      navigate(from || getHomeRouteForRole(user.role), { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  const quickFillDemo = async (demoEmail: string) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword('Demo@123');
    setError('');
    setSubmitting(true);
    try {
      const user = await login(demoEmail, 'Demo@123');
      navigate(from || getHomeRouteForRole(user.role), { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-7 card-warm p-6 sm:p-8 space-y-6">
        <div className="flex rounded-xl p-1 bg-cream-100 dark:bg-espresso-800">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`flex-1 py-2.5 rounded-lg text-sm font-bold transition-all ${
              mode === 'login'
                ? 'bg-white dark:bg-espresso-950 shadow-sm text-saffron-600'
                : 'text-espresso-700 dark:text-cream-300'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`flex-1 py-2.5 rounded-lg text-sm font-bold transition-all ${
              mode === 'register'
                ? 'bg-white dark:bg-espresso-950 shadow-sm text-saffron-600'
                : 'text-espresso-700 dark:text-cream-300'
            }`}
          >
            Create Account
          </button>
        </div>

        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">
            {mode === 'login'
              ? 'Welcome back to FoodRate'
              : 'Join FoodRate – Rate Every Bite'}
          </h1>
          <p className="text-sm text-espresso-700/75 dark:text-cream-300/75 mt-1">
            {mode === 'login'
              ? 'Sign in to rate dishes, save favourites, or manage your restaurant.'
              : 'Create a customer or restaurant owner account in seconds.'}
          </p>
        </div>

        {error && <ErrorBanner message={error} />}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider mb-2">
                  Account Type
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setRole('customer')}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      role === 'customer'
                        ? 'border-saffron-500 bg-saffron-500/10'
                        : 'border-cream-300 dark:border-espresso-700'
                    }`}
                  >
                    <div className="font-bold text-sm flex items-center gap-1.5">
                      <UserIcon size={15} className="text-saffron-500" />
                      Food Lover
                    </div>
                    <p className="text-xs text-espresso-700/75 dark:text-cream-300/75 mt-0.5">
                      Rate &amp; review dishes
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('owner')}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      role === 'owner'
                        ? 'border-saffron-500 bg-saffron-500/10'
                        : 'border-cream-300 dark:border-espresso-700'
                    }`}
                  >
                    <div className="font-bold text-sm flex items-center gap-1.5">
                      <ChefHat size={15} className="text-saffron-500" />
                      Restaurant Owner
                    </div>
                    <p className="text-xs text-espresso-700/75 dark:text-cream-300/75 mt-0.5">
                      List menus &amp; reply
                    </p>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1">Full Name</label>
                  <div className="relative">
                    <UserIcon
                      size={16}
                      className="absolute left-3.5 top-3 text-espresso-700/50"
                    />
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                      className="input-warm pl-10"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">City</label>
                  <div className="relative">
                    <MapPin
                      size={16}
                      className="absolute left-3.5 top-3 text-espresso-700/50"
                    />
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Hyderabad"
                      className="input-warm pl-10"
                    />
                  </div>
                </div>
              </div>

              {role === 'owner' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold mb-1">
                      Business / Kitchen Name
                    </label>
                    <input
                      type="text"
                      required
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      placeholder="e.g. Spice Courtyard"
                      className="input-warm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">
                      Contact Phone
                    </label>
                    <div className="relative">
                      <Phone
                        size={16}
                        className="absolute left-3.5 top-3 text-espresso-700/50"
                      />
                      <input
                        type="text"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="input-warm pl-10"
                      />
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          <div>
            <label className="block text-xs font-bold mb-1">Email Address</label>
            <div className="relative">
              <Mail
                size={16}
                className="absolute left-3.5 top-3 text-espresso-700/50"
              />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="input-warm pl-10"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Password</label>
            <div className="relative">
              <Lock
                size={16}
                className="absolute left-3.5 top-3 text-espresso-700/50"
              />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="input-warm pl-10"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-primary w-full py-3"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
          </button>
        </form>

        {/* Google Login (only active when GOOGLE_CLIENT_ID is configured) */}
        <div className="pt-2 border-t border-cream-200 dark:border-espresso-800">
          {googleConfig.googleEnabled ? (
            <div className="flex flex-col items-center gap-2">
              <span className="text-xs text-espresso-700/70 dark:text-cream-300/70">
                Or continue with Google
              </span>
              <div id="google-signin-btn" />
            </div>
          ) : (
            <p className="text-xs text-center text-espresso-700/70 dark:text-cream-300/70">
              Google Sign-In automatically activates when{' '}
              <code className="px-1.5 py-0.5 rounded bg-cream-200 dark:bg-espresso-800">
                GOOGLE_CLIENT_ID
              </code>{' '}
              is configured in <code className="px-1">backend/.env</code>.
            </p>
          )}
        </div>
      </div>

      {/* Demo Credentials Panel */}
      <div className="lg:col-span-5 space-y-4">
        <div className="card-warm p-6 space-y-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-saffron-600 dark:text-saffron-400">
              Instant Demo Access
            </span>
            <h2 className="font-bold text-lg mt-1">
              Test Every Role in One Click
            </h2>
            <p className="text-xs text-espresso-700/75 dark:text-cream-300/75 mt-1">
              Seeded demo accounts (password:{' '}
              <code className="font-semibold">Demo@123</code>) let you explore
              customer reviews, the restaurant owner studio, and admin moderation.
            </p>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => quickFillDemo('customer@foodrate.demo')}
              disabled={submitting}
              className="w-full p-3.5 rounded-xl border border-cream-300 dark:border-espresso-700 hover:border-saffron-500 text-left transition-all flex items-center justify-between"
            >
              <div>
                <p className="font-bold text-sm flex items-center gap-1.5">
                  <UserIcon size={15} className="text-saffron-500" />
                  Customer Demo (Aarav)
                </p>
                <p className="text-xs text-espresso-700/75 dark:text-cream-300/75">
                  customer@foodrate.demo
                </p>
              </div>
              <span className="text-xs font-bold text-saffron-600">Sign In →</span>
            </button>

            <button
              type="button"
              onClick={() => quickFillDemo('owner@foodrate.demo')}
              disabled={submitting}
              className="w-full p-3.5 rounded-xl border border-cream-300 dark:border-espresso-700 hover:border-saffron-500 text-left transition-all flex items-center justify-between"
            >
              <div>
                <p className="font-bold text-sm flex items-center gap-1.5">
                  <ChefHat size={15} className="text-saffron-500" />
                  Restaurant Owner Demo
                </p>
                <p className="text-xs text-espresso-700/75 dark:text-cream-300/75">
                  owner@foodrate.demo
                </p>
              </div>
              <span className="text-xs font-bold text-saffron-600">Sign In →</span>
            </button>

            <button
              type="button"
              onClick={() => quickFillDemo('admin@foodrate.demo')}
              disabled={submitting}
              className="w-full p-3.5 rounded-xl border border-cream-300 dark:border-espresso-700 hover:border-saffron-500 text-left transition-all flex items-center justify-between"
            >
              <div>
                <p className="font-bold text-sm flex items-center gap-1.5">
                  <ShieldCheck size={15} className="text-saffron-500" />
                  Admin Moderator Demo
                </p>
                <p className="text-xs text-espresso-700/75 dark:text-cream-300/75">
                  admin@foodrate.demo
                </p>
              </div>
              <span className="text-xs font-bold text-saffron-600">Sign In →</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
