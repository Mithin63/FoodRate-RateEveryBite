# FoodRate – Rate Every Bite

A full-stack dish-level restaurant discovery and rating platform built with **React, TypeScript, Vite, Tailwind CSS, Framer Motion, Leaflet/OpenStreetMap, Node.js, Express, and MongoDB**.

Unlike traditional review apps that only display a single restaurant average, **FoodRate** lets diners evaluate every individual dish—Chicken Biryani, Masale Dosa, Wood Fired Pizza, Burgers—with separate breakdowns for **Taste, Quantity, Presentation, and Value for Money**, customer food photography, GPS restaurant discovery, city-wise leaderboards, a Restaurant Owner Studio, and an Admin Moderation Panel.

## Key Features

- **Dish-Level Dynamic Ratings**: Every food item's rating and each restaurant's `overallFoodRating` are computed dynamically from stored MongoDB `Reviews` documents via aggregation pipelines (never hardcoded).
- **Duplicate Review Prevention**: Enforced both at the MongoDB unique index level (`{ userId, foodItemId }`) and API/UI level—users edit their existing review instead of submitting duplicates.
- **GPS & OpenStreetMap Discovery**: Browser geolocation + MongoDB `2dsphere` geospatial queries (`$geoNear`) and interactive Leaflet map markers.
- **14 Complete Pages**:
  1. Landing Page (`/`)
  2. Login & Registration (`/auth`)
  3. Home Dashboard (`/dashboard`)
  4. Restaurant & Dish Search (`/discover`)
  5. Restaurant Details (`/restaurants/:id`)
  6. Individual Food Details (`/foods/:id`)
  7. Add / Edit Rating & Review (`/foods/:id/review`)
  8. User Profile (`/profile`)
  9. Favourite Foods & Restaurants (`/favourites`)
  10. Restaurant Owner Dashboard (`/owner`)
  11. Add Restaurant (`/owner/restaurants/new`)
  12. Add Food Item (`/owner/foods/new`)
  13. City-Wise Food Leaderboards (`/leaderboard`)
  14. Admin Dashboard (`/admin`)

## Quick Start

1. **Install dependencies**:
   ```bash
   npm run install:all
   ```

2. **Configure MongoDB Atlas (optional for local dev)**:
   - Copy `backend/.env.example` to `backend/.env` and set `MONGODB_URI` to your MongoDB Atlas connection string.
   - If `MONGODB_URI` is left empty and `ALLOW_IN_MEMORY_DB=true`, the backend automatically runs a local embedded MongoDB instance and auto-seeds realistic demo data on startup.

3. **Run development servers (API + Frontend)**:
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:5000/api`

4. **Seed MongoDB Atlas manually**:
   ```bash
   npm run seed
   ```

5. **Run Backend Integration Tests & Production Builds**:
   ```bash
   npm run test:backend
   npm run build
   ```

## Demo Credentials (Password: `Demo@123`)

- **Customer**: `customer@foodrate.demo`
- **Restaurant Owner**: `owner@foodrate.demo`
- **Admin**: `admin@foodrate.demo`
