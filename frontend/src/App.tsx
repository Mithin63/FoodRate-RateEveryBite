import { AnimatePresence, motion } from 'framer-motion';
import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { AddFoodItemPage } from './pages/AddFoodItemPage';
import { AddRestaurantPage } from './pages/AddRestaurantPage';
import { AddReviewPage } from './pages/AddReviewPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AuthPage } from './pages/AuthPage';
import { DiscoverPage } from './pages/DiscoverPage';
import { FavouritesPage } from './pages/FavouritesPage';
import { FoodDetailsPage } from './pages/FoodDetailsPage';
import { HomeDashboardPage } from './pages/HomeDashboardPage';
import { LandingPage } from './pages/LandingPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { OwnerDashboardPage } from './pages/OwnerDashboardPage';
import { RestaurantDetailsPage } from './pages/RestaurantDetailsPage';
import { UserProfilePage } from './pages/UserProfilePage';

function PageWrapper({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
    >
      {children}
    </motion.div>
  );
}

function AppRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route
          path="/"
          element={
            <PageWrapper>
              <LandingPage />
            </PageWrapper>
          }
        />
        <Route
          path="/auth"
          element={
            <PageWrapper>
              <AuthPage />
            </PageWrapper>
          }
        />
        <Route
          path="/login"
          element={<Navigate to="/auth" replace />}
        />
        <Route
          path="/register"
          element={<Navigate to="/auth?mode=register" replace />}
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <HomeDashboardPage />
              </PageWrapper>
            </ProtectedRoute>
          }
        />
        <Route
          path="/discover"
          element={
            <PageWrapper>
              <DiscoverPage />
            </PageWrapper>
          }
        />
        <Route
          path="/restaurants/:id"
          element={
            <PageWrapper>
              <RestaurantDetailsPage />
            </PageWrapper>
          }
        />
        <Route
          path="/foods/:id"
          element={
            <PageWrapper>
              <FoodDetailsPage />
            </PageWrapper>
          }
        />
        <Route
          path="/foods/:id/review"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <AddReviewPage />
              </PageWrapper>
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <UserProfilePage />
              </PageWrapper>
            </ProtectedRoute>
          }
        />
        <Route
          path="/favourites"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <FavouritesPage />
              </PageWrapper>
            </ProtectedRoute>
          }
        />
        <Route
          path="/leaderboard"
          element={
            <PageWrapper>
              <LeaderboardPage />
            </PageWrapper>
          }
        />
        <Route
          path="/owner"
          element={
            <ProtectedRoute roles={['owner', 'admin']}>
              <PageWrapper>
                <OwnerDashboardPage />
              </PageWrapper>
            </ProtectedRoute>
          }
        />
        <Route
          path="/owner/restaurants/new"
          element={
            <ProtectedRoute roles={['owner', 'admin']}>
              <PageWrapper>
                <AddRestaurantPage />
              </PageWrapper>
            </ProtectedRoute>
          }
        />
        <Route
          path="/owner/foods/new"
          element={
            <ProtectedRoute roles={['owner', 'admin']}>
              <PageWrapper>
                <AddFoodItemPage />
              </PageWrapper>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute roles={['admin']}>
              <PageWrapper>
                <AdminDashboardPage />
              </PageWrapper>
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <div className="min-h-screen flex flex-col">
            <Navbar />
            <main className="flex-1">
              <AppRoutes />
            </main>
            <Footer />
          </div>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
