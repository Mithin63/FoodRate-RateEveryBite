import { AlertCircle, Loader2, Utensils } from 'lucide-react';
import React from 'react';

export function LoadingSpinner({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3 text-espresso-700/80 dark:text-cream-300/80">
      <Loader2 className="w-8 h-8 animate-spin text-saffron-500" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="rounded-2xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-4 flex items-center justify-between gap-4 text-rose-800 dark:text-rose-200">
      <div className="flex items-center gap-2.5 text-sm font-medium">
        <AlertCircle size={18} className="shrink-0" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 shrink-0"
        >
          Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="card-warm p-10 text-center flex flex-col items-center justify-center">
      <div className="w-12 h-12 rounded-2xl bg-saffron-500/15 text-saffron-600 dark:text-saffron-400 flex items-center justify-center mb-3">
        <Utensils size={22} />
      </div>
      <h3 className="font-bold text-lg text-espresso-900 dark:text-cream-50">
        {title}
      </h3>
      <p className="mt-1 text-sm text-espresso-700/75 dark:text-cream-300/75 max-w-md">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
