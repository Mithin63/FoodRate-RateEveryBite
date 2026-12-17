import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';
import { LoadingSpinner } from './StateFeedback';

interface ProtectedRouteProps {
  children: React.ReactNode;
  roles?: UserRole[];
}

export function ProtectedRoute({ children, roles }: ProtectedRouteProps) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingSpinner label="Checking your session..." />;
  }

  if (!user) {
    return <Navigate to="/auth" state={{ from: location.pathname }} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="card-warm p-8">
          <h2 className="text-xl font-bold mb-2">Access Restricted</h2>
          <p className="text-sm text-espresso-700/80 dark:text-cream-300/80">
            This page requires {roles.join(' or ')} permissions. Your account
            role is currently <span className="font-semibold">{user.role}</span>.
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
