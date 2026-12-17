export type UserRole = 'customer' | 'owner' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar: string;
  city: string;
  bio?: string;
  createdAt?: string;
}

export interface Restaurant {
  _id: string;
  ownerId: string;
  name: string;
  slug: string;
  description: string;
  cuisines: string[];
  address: string;
  city: string;
  state?: string;
  location: {
    type: 'Point';
    coordinates: [number, number]; // [lng, lat]
  };
  phone?: string;
  priceRange: 1 | 2 | 3 | 4;
  coverImage: string;
  openingHours: string;
  isVerified: boolean;
  isDemo: boolean;
  overallFoodRating: number;
  totalReviews: number;
  totalDishes: number;
  popularityScore: number;
  distanceKm?: number;
  topDishes?: FoodItem[];
  weightedScore?: number;
}

export interface FoodItem {
  _id: string;
  restaurantId: string | Restaurant;
  restaurant?: Restaurant;
  name: string;
  slug: string;
  description: string;
  category: string;
  cuisine: string;
  price: number;
  image: string;
  isVeg: boolean;
  isAvailable: boolean;
  tags: string[];
  isDemo: boolean;
  averageRating: number;
  totalRatings: number;
  avgTaste: number;
  avgQuantity: number;
  avgPresentation: number;
  avgValueForMoney: number;
  popularityScore: number;
  weightedScore?: number;
}

export interface SubRatings {
  taste: number;
  quantity: number;
  presentation: number;
  valueForMoney: number;
}

export interface Review {
  _id: string;
  userId: {
    _id: string;
    name: string;
    avatar: string;
    city?: string;
  };
  restaurantId: string | { _id: string; name: string; city: string; address?: string };
  foodItemId:
    | string
    | {
        _id: string;
        name: string;
        image: string;
        price: number;
        averageRating: number;
        totalRatings: number;
      };
  rating: number;
  subRatings: SubRatings;
  comment: string;
  photos: string[];
  isDemo: boolean;
  demoAuthorName?: string;
  ownerResponse?: {
    text: string;
    respondedAt: string;
    ownerId: string;
  };
  createdAt: string;
  updatedAt: string;
}
