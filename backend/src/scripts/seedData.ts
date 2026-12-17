import bcrypt from 'bcryptjs';
import { Favourite } from '../models/Favourite.js';
import { FoodItem } from '../models/FoodItem.js';
import { Restaurant } from '../models/Restaurant.js';
import { RestaurantOwner } from '../models/RestaurantOwner.js';
import { Review } from '../models/Review.js';
import { User } from '../models/User.js';
import { recalculateAllRatings } from '../services/ratingService.js';
import { slugify } from '../utils/slugify.js';

interface DishSeed {
  name: string;
  description: string;
  category: string;
  cuisine: string;
  price: number;
  image: string;
  isVeg: boolean;
  tags: string[];
  ratings: number[]; // Used solely to generate individual customer Review records
  reviewNotes: string[];
}

interface RestaurantSeed {
  name: string;
  description: string;
  cuisines: string[];
  address: string;
  city: string;
  state: string;
  lng: number;
  lat: number;
  phone: string;
  priceRange: 1 | 2 | 3 | 4;
  coverImage: string;
  openingHours: string;
  dishes: DishSeed[];
}

const IMAGES = {
  biryani1: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=900&q=80',
  biryani2: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=900&q=80',
  biryani3: 'https://images.unsplash.com/photo-1633945274405-b6c8069047b0?auto=format&fit=crop&w=900&q=80',
  chicken65: 'https://images.unsplash.com/photo-1610057099443-fde8c4d50f91?auto=format&fit=crop&w=900&q=80',
  paneer: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=900&q=80',
  dosa1: 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=900&q=80',
  dosa2: 'https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=900&q=80',
  idli: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=900&q=80',
  coffee: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=900&q=80',
  burger1: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&q=80',
  burger2: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=900&q=80',
  pizza1: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=900&q=80',
  pizza2: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=900&q=80',
  pasta: 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=900&q=80',
  kebab: 'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?auto=format&fit=crop&w=900&q=80',
  curry: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=900&q=80',
  dessert: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=900&q=80',
  rest1: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1000&q=80',
  rest2: 'https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=1000&q=80',
  rest3: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1000&q=80',
  rest4: 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=1000&q=80',
  rest5: 'https://images.unsplash.com/photo-1537047902294-62a40c20a6ae?auto=format&fit=crop&w=1000&q=80',
  rest6: 'https://images.unsplash.com/photo-1590846406792-0adc7f938f1d?auto=format&fit=crop&w=1000&q=80',
};

const RESTAURANTS: RestaurantSeed[] = [
  {
    name: 'Paradise Restaurant',
    description:
      'Iconic Hyderabad culinary landmark famed for saffron-infused Hyderabadi Dum Biryani, kebabs, and Mughlai classics.',
    cuisines: ['Indian', 'Hyderabadi', 'Biryani', 'North Indian'],
    address: 'SD Road, Secunderabad, Hyderabad',
    city: 'Hyderabad',
    state: 'Telangana',
    lng: 78.487,
    lat: 17.4417,
    phone: '+91 40 2784 3115',
    priceRange: 2,
    coverImage: IMAGES.rest1,
    openingHours: '11:00 AM - 11:30 PM',
    dishes: [
      {
        name: 'Chicken Biryani',
        description:
          'Classic Hyderabadi Kacchi Dum Biryani layered with long-grain aged basmati, tender spiced chicken, saffron, and caramelized onions.',
        category: 'Biryani',
        cuisine: 'Hyderabadi',
        price: 340,
        image: IMAGES.biryani1,
        isVeg: false,
        tags: ['Signature', 'Bestseller', 'Dum Cooked'],
        ratings: [5, 5, 5, 5, 5, 5, 5, 5, 4, 4],
        reviewNotes: [
          'Fragrant basmati rice, juicy leg piece, and balanced mirchi ka salan. Worth every rupee.',
          'The authentic saffron aroma hits the moment the handi opens. Unmatched consistency.',
          'Generous double-masala portion with tender meat falling right off the bone.',
          'My benchmark for Hyderabadi Chicken Biryani. Great raita pairing too.',
        ],
      },
      {
        name: 'Special Chicken Biryani',
        description:
          'Extra boneless marinated chicken pieces slow-cooked with saffron ghee, cashews, and aromatic spices.',
        category: 'Biryani',
        cuisine: 'Hyderabadi',
        price: 390,
        image: IMAGES.biryani2,
        isVeg: false,
        tags: ['Boneless', 'Chef Special'],
        ratings: [5, 5, 5, 4, 4, 5, 4, 5],
        reviewNotes: [
          'Love the boneless chunks and rich roasted cashew garnish.',
          'Slightly richer spice profile than the regular biryani and super filling.',
          'Tender boneless bites in every spoonful, great value for sharing.',
        ],
      },
      {
        name: 'Mutton Biryani',
        description:
          'Slow-simmered tender goat cuts sealed in dum with aged basmati, fresh mint, and house garam masala.',
        category: 'Biryani',
        cuisine: 'Hyderabadi',
        price: 450,
        image: IMAGES.biryani3,
        isVeg: false,
        tags: ['Slow Cooked', 'Royal'],
        ratings: [5, 5, 5, 5, 4, 5, 4],
        reviewNotes: [
          'Mutton pieces are melt-in-mouth tender with deep caramelized onion sweetness.',
          'Rich, aromatic, and never overly greasy. One of the best mutton biryanis in town.',
        ],
      },
      {
        name: 'Chicken 65',
        description:
          'Crispy fried boneless chicken tossed with curry leaves, green chillies, garlic, and tangy South-style tempering.',
        category: 'Starters',
        cuisine: 'Indian',
        price: 290,
        image: IMAGES.chicken65,
        isVeg: false,
        tags: ['Crispy', 'Spicy'],
        ratings: [4, 4, 5, 4, 4],
        reviewNotes: [
          'Great crunch and punchy curry leaf aroma—pairs brilliantly with biryani.',
          'Slightly on the spicy side, crispy outside and juicy inside.',
        ],
      },
      {
        name: 'Paneer Butter Masala',
        description:
          'Soft cottage cheese cubes simmered in velvety tomato-cashew makhani gravy finished with butter and fenugreek.',
        category: 'Main Course',
        cuisine: 'North Indian',
        price: 280,
        image: IMAGES.paneer,
        isVeg: true,
        tags: ['Vegetarian', 'Creamy'],
        ratings: [4, 4, 4, 5, 4, 4],
        reviewNotes: [
          'Silky gravy and super fresh paneer cubes—great vegetarian option here.',
          'Balanced sweetness and tanginess, goes well with butter naan.',
        ],
      },
    ],
  },
  {
    name: 'Bawarchi Restaurant',
    description:
      'Beloved RTC X Roads institution known for bold spices, generous portions, and traditional wood-fired Hyderabadi dum biryani.',
    cuisines: ['Hyderabadi', 'Indian', 'Biryani', 'Chinese'],
    address: 'RTC X Roads, Chikkadpally, Hyderabad',
    city: 'Hyderabad',
    state: 'Telangana',
    lng: 78.4975,
    lat: 17.4063,
    phone: '+91 40 2763 4490',
    priceRange: 2,
    coverImage: IMAGES.rest2,
    openingHours: '11:30 AM - 11:30 PM',
    dishes: [
      {
        name: 'Chicken Biryani',
        description:
          'Fiery, masala-forward Hyderabadi chicken dum biryani served steaming hot with mirchi ka salan.',
        category: 'Biryani',
        cuisine: 'Hyderabadi',
        price: 310,
        image: IMAGES.biryani2,
        isVeg: false,
        tags: ['Spicy', 'Crowd Favorite'],
        ratings: [5, 5, 4, 5, 5, 4, 5],
        reviewNotes: [
          'Robust masala flavor and unbeatable portion size for the price.',
          'The spice kick is phenomenal—true old-school Hyderabad biryani!',
        ],
      },
      {
        name: 'Mutton Dum Biryani',
        description:
          'Hearty mutton biryani infused with cloves, shahi jeera, and saffron.',
        category: 'Biryani',
        cuisine: 'Hyderabadi',
        price: 410,
        image: IMAGES.biryani3,
        isVeg: false,
        tags: ['Dum Cooked'],
        ratings: [5, 4, 5, 4, 5],
        reviewNotes: [
          'Rich bone-in pieces and wonderfully spiced long-grain rice.',
        ],
      },
      {
        name: 'Apollo Fish',
        description:
          'Boneless river fish strips sautéed in garlic, yogurt glaze, and aromatic spices.',
        category: 'Starters',
        cuisine: 'Indian',
        price: 340,
        image: IMAGES.chicken65,
        isVeg: false,
        tags: ['Seafood', 'Spicy'],
        ratings: [4, 5, 4, 4],
        reviewNotes: ['Flaky inside, tangy spiced glaze outside.'],
      },
    ],
  },
  {
    name: 'Shah Ghouse Cafe',
    description:
      'Late-night Hyderabad favourite celebrated for rich Irani chai, Haleem, and smoky dum biryanis.',
    cuisines: ['Hyderabadi', 'Mughlai', 'Biryani'],
    address: 'Tolichowki Main Road, Hyderabad',
    city: 'Hyderabad',
    state: 'Telangana',
    lng: 78.4148,
    lat: 17.3991,
    phone: '+91 40 2356 8920',
    priceRange: 2,
    coverImage: IMAGES.rest3,
    openingHours: '12:00 PM - 1:00 AM',
    dishes: [
      {
        name: 'Chicken Biryani',
        description:
          'Creamy, ghee-rich Tolichowki style chicken dum biryani with double masala option.',
        category: 'Biryani',
        cuisine: 'Hyderabadi',
        price: 320,
        image: IMAGES.biryani1,
        isVeg: false,
        tags: ['Late Night', 'Ghee Rich'],
        ratings: [5, 4, 5, 4, 5, 4],
        reviewNotes: [
          'Deeply aromatic rice and tender chicken, awesome late-night meal.',
        ],
      },
      {
        name: 'Special Mutton Haleem',
        description:
          '12-hour slow-pounded wheat, lentils, and mutton topped with pure ghee, fried onions, and cashews.',
        category: 'Main Course',
        cuisine: 'Mughlai',
        price: 280,
        image: IMAGES.curry,
        isVeg: false,
        tags: ['Signature'],
        ratings: [5, 5, 5, 4, 5],
        reviewNotes: ['Silky texture and pure ghee richness—absolute perfection.'],
      },
    ],
  },
  {
    name: 'Vidyarthi Bhavan',
    description:
      'Heritage 1943 Bengaluru tiffin hall famous for crisp golden-brown benneh (butter) masale dosas and steaming filter coffee.',
    cuisines: ['South Indian', 'Breakfast', 'Indian'],
    address: '32 Gandhi Bazaar Main Rd, Basavanagudi, Bengaluru',
    city: 'Bengaluru',
    state: 'Karnataka',
    lng: 77.5714,
    lat: 12.945,
    phone: '+91 80 2667 7588',
    priceRange: 1,
    coverImage: IMAGES.rest4,
    openingHours: '6:30 AM - 8:00 PM',
    dishes: [
      {
        name: 'Benne Masale Dosa',
        description:
          'Thick, crackling-crisp golden dosa roasted in generous butter, stuffed with spiced potato palya and served with coconut chutney.',
        category: 'Dosa',
        cuisine: 'South Indian',
        price: 95,
        image: IMAGES.dosa1,
        isVeg: true,
        tags: ['Heritage', 'Vegetarian', 'Crispy'],
        ratings: [5, 5, 5, 5, 5, 4, 5, 5],
        reviewNotes: [
          'Unbelievable crisp exterior and fluffy inside—best dosa in Bengaluru!',
          'That chutney and butter aroma is pure nostalgia.',
        ],
      },
      {
        name: 'Filter Coffee',
        description:
          'Frothy brass-davara South Indian chicory-blend filter coffee brewed fresh.',
        category: 'Beverages',
        cuisine: 'South Indian',
        price: 45,
        image: IMAGES.coffee,
        isVeg: true,
        tags: ['Classic', 'Vegetarian'],
        ratings: [5, 5, 4, 5, 5],
        reviewNotes: ['Strong, frothy, and the ideal finish after two dosas.'],
      },
    ],
  },
  {
    name: 'MTR - Mavalli Tiffin Rooms',
    description:
      'Centuries-old South Indian culinary icon inventing Rava Idli and serving iconic ghee-laced dosas.',
    cuisines: ['South Indian', 'Indian'],
    address: '14 Lalbagh Road, Mavalli, Bengaluru',
    city: 'Bengaluru',
    state: 'Karnataka',
    lng: 77.5855,
    lat: 12.9552,
    phone: '+91 80 2222 0022',
    priceRange: 2,
    coverImage: IMAGES.rest5,
    openingHours: '6:30 AM - 9:30 PM',
    dishes: [
      {
        name: 'Mysore Masala Dosa',
        description:
          'Crisp ghee dosa smeared with fiery red garlic chutney and potato filling.',
        category: 'Dosa',
        cuisine: 'South Indian',
        price: 140,
        image: IMAGES.dosa2,
        isVeg: true,
        tags: ['Ghee Roast', 'Vegetarian'],
        ratings: [5, 5, 4, 5, 4, 5],
        reviewNotes: [
          'Pure ghee richness and perfectly balanced red chutney spice.',
        ],
      },
      {
        name: 'Original Rava Idli',
        description:
          'Steamed semolina idli studded with cashews, mustard seeds, and curry leaves, served with potato sagu.',
        category: 'Breakfast',
        cuisine: 'South Indian',
        price: 110,
        image: IMAGES.idli,
        isVeg: true,
        tags: ['Inventor', 'Vegetarian'],
        ratings: [5, 4, 5, 5, 4],
        reviewNotes: ['Pillowy soft and the potato sagu is extraordinary.'],
      },
    ],
  },
  {
    name: 'Truffles Koramangala',
    description:
      'Bustling Bengaluru burger and cafe hotspot renowned for juicy gourmet burgers, steaks, and thick shakes.',
    cuisines: ['Burgers', 'American', 'Cafe'],
    address: '28 4th B Cross, 5th Block, Koramangala, Bengaluru',
    city: 'Bengaluru',
    state: 'Karnataka',
    lng: 77.6143,
    lat: 12.9336,
    phone: '+91 80 4146 6565',
    priceRange: 2,
    coverImage: IMAGES.rest6,
    openingHours: '11:30 AM - 11:00 PM',
    dishes: [
      {
        name: 'All American Cheese Burger',
        description:
          'Double-juicy grilled patty layered with melted cheddar, caramelized onions, pickles, and house burger sauce in a toasted brioche bun.',
        category: 'Burgers',
        cuisine: 'American',
        price: 270,
        image: IMAGES.burger1,
        isVeg: false,
        tags: ['Bestseller', 'Juicy'],
        ratings: [5, 5, 5, 4, 5, 5, 4],
        reviewNotes: [
          'Still the undisputed king of value gourmet burgers in Koramangala.',
          'Perfectly seared patty and generous melted cheddar.',
        ],
      },
      {
        name: 'Peri Peri Chicken Burger',
        description:
          'Crispy spiced chicken fillet topped with smoky peri-peri mayo, jalapeños, and slaw.',
        category: 'Burgers',
        cuisine: 'American',
        price: 260,
        image: IMAGES.burger2,
        isVeg: false,
        tags: ['Spicy', 'Crispy'],
        ratings: [5, 4, 4, 5, 4],
        reviewNotes: ['Crunchy chicken fillet with great tangy heat.'],
      },
    ],
  },
  {
    name: "Joey's Pizza",
    description:
      'Cult-favourite Mumbai pizzeria famous for ultra-loaded crusts, bubbling mozzarella, and bold meat & veggie toppings.',
    cuisines: ['Italian', 'Pizza'],
    address: 'DN Nagar, Andheri West, Mumbai',
    city: 'Mumbai',
    state: 'Maharashtra',
    lng: 72.8315,
    lat: 19.1264,
    phone: '+91 22 2639 4444',
    priceRange: 2,
    coverImage: IMAGES.rest1,
    openingHours: '11:00 AM - 11:30 PM',
    dishes: [
      {
        name: 'Chicken Tornado Pizza',
        description:
          'Loaded with barbeque chicken, peri-peri chicken, salami, caramelized onions, and bubbling mozzarella.',
        category: 'Pizza',
        cuisine: 'Italian',
        price: 540,
        image: IMAGES.pizza1,
        isVeg: false,
        tags: ['Loaded', 'Bestseller'],
        ratings: [5, 5, 5, 5, 4, 5, 5],
        reviewNotes: [
          'Every slice is insanely heavy with toppings and cheese. Worth the wait!',
          'Hands down the most satisfying pizza in Mumbai.',
        ],
      },
      {
        name: 'Farmhouse Supreme Pizza',
        description:
          'Fresh bell peppers, olives, sweet corn, mushrooms, and oregano over house tomato sauce.',
        category: 'Pizza',
        cuisine: 'Italian',
        price: 450,
        image: IMAGES.pizza2,
        isVeg: true,
        tags: ['Vegetarian'],
        ratings: [4, 5, 4, 4, 5],
        reviewNotes: ['Fresh crunchy veggies and super generous cheese pull.'],
      },
    ],
  },
  {
    name: 'Bademiya Colaba',
    description:
      'Historic Mumbai street-grill legend serving smoky charcoal seekh kebabs, rolls, and late-night Mughlai curries.',
    cuisines: ['Mughlai', 'Indian', 'North Indian'],
    address: 'Tulloch Road, Apollo Bunder, Colaba, Mumbai',
    city: 'Mumbai',
    state: 'Maharashtra',
    lng: 72.8319,
    lat: 18.9226,
    phone: '+91 22 2284 8038',
    priceRange: 2,
    coverImage: IMAGES.rest2,
    openingHours: '12:00 PM - 2:00 AM',
    dishes: [
      {
        name: 'Chicken Seekh Kebab Roll',
        description:
          'Charcoal-grilled minced chicken seekh wrapped in flaky roomali roti with mint chutney and pickled onions.',
        category: 'Starters',
        cuisine: 'Mughlai',
        price: 250,
        image: IMAGES.kebab,
        isVeg: false,
        tags: ['Charcoal Grilled', 'Iconic'],
        ratings: [5, 4, 5, 4, 5],
        reviewNotes: ['Smoky char and zesty mint chutney hit the spot every time.'],
      },
      {
        name: 'Chicken Biryani',
        description:
          'Mumbai-style fragrant spiced chicken biryani cooked with fried onions and coriander.',
        category: 'Biryani',
        cuisine: 'Mughlai',
        price: 360,
        image: IMAGES.biryani2,
        isVeg: false,
        tags: ['Late Night'],
        ratings: [4, 4, 5, 4, 4],
        reviewNotes: ['Hearty portions and great paired with chicken tikka.'],
      },
    ],
  },
  {
    name: "Karim's Jama Masjid",
    description:
      'Royal Mughal kitchen since 1913 in Old Delhi, crafting slow-braised kormas, nihari, and aromatic biryanis.',
    cuisines: ['Mughlai', 'North Indian', 'Biryani'],
    address: 'Gali Kababian, Jama Masjid, Old Delhi',
    city: 'Delhi',
    state: 'Delhi',
    lng: 77.2336,
    lat: 28.6499,
    phone: '+91 11 2326 4981',
    priceRange: 2,
    coverImage: IMAGES.rest3,
    openingHours: '9:00 AM - 12:00 AM',
    dishes: [
      {
        name: 'Chicken Biryani',
        description:
          'Old Delhi Mughlai chicken biryani infused with kewra water, whole spices, and tender chicken.',
        category: 'Biryani',
        cuisine: 'Mughlai',
        price: 350,
        image: IMAGES.biryani3,
        isVeg: false,
        tags: ['Heritage', 'Mughlai'],
        ratings: [5, 4, 5, 4, 4, 5],
        reviewNotes: ['Subtle kewra fragrance and wonderfully tender meat.'],
      },
      {
        name: 'Butter Chicken',
        description:
          'Charcoal-tandoor chicken tikka simmered in rich smoky tomato butter gravy.',
        category: 'Main Course',
        cuisine: 'North Indian',
        price: 390,
        image: IMAGES.curry,
        isVeg: false,
        tags: ['Classic'],
        ratings: [5, 5, 4, 5, 4],
        reviewNotes: ['Rich, smoky, and heavenly with khameeri roti.'],
      },
    ],
  },
  {
    name: 'Big Chill Cafe',
    description:
      'Iconic Delhi Italian cafe celebrated for wood-fired pizzas, creamy pastas, and indulgent cheesecakes.',
    cuisines: ['Italian', 'Pizza', 'Cafe', 'Desserts'],
    address: '68-A Khan Market, New Delhi',
    city: 'Delhi',
    state: 'Delhi',
    lng: 77.227,
    lat: 28.6001,
    phone: '+91 11 4175 7588',
    priceRange: 3,
    coverImage: IMAGES.rest5,
    openingHours: '12:00 PM - 11:30 PM',
    dishes: [
      {
        name: 'Wood Fired Margherita Pizza',
        description:
          'Thin hand-tossed sourdough crust topped with San Marzano tomato sauce, fresh buffalo mozzarella, and sweet basil.',
        category: 'Pizza',
        cuisine: 'Italian',
        price: 625,
        image: IMAGES.pizza2,
        isVeg: true,
        tags: ['Wood Fired', 'Vegetarian'],
        ratings: [5, 5, 4, 5, 5, 5],
        reviewNotes: ['Crisp blistered crust and fresh basil—classic Italian perfection.'],
      },
      {
        name: 'Penne Pink Sauce Pasta',
        description:
          'Al dente penne tossed in signature spicy tomato-cream sauce with olives and parmesan.',
        category: 'Main Course',
        cuisine: 'Italian',
        price: 575,
        image: IMAGES.pasta,
        isVeg: true,
        tags: ['Signature', 'Vegetarian'],
        ratings: [5, 5, 5, 4, 5],
        reviewNotes: ['Iconic Delhi comfort dish—rich, tangy, and generous.'],
      },
      {
        name: 'Mississippi Mud Pie',
        description:
          'Dense dark chocolate ganache tart with biscuit crust and whipped cream.',
        category: 'Desserts',
        cuisine: 'Cafe',
        price: 420,
        image: IMAGES.dessert,
        isVeg: true,
        tags: ['Dessert', 'Chocolate'],
        ratings: [5, 5, 5, 5, 4],
        reviewNotes: ['Decadent dark chocolate heaven.'],
      },
    ],
  },
  {
    name: 'Murugan Idli Shop',
    description:
      'Beloved Chennai South Indian dining room known for ultra-soft idlis, crispy ghee roast dosas, and 4 signature chutneys.',
    cuisines: ['South Indian', 'Indian'],
    address: 'GN Chetty Road, T. Nagar, Chennai',
    city: 'Chennai',
    state: 'Tamil Nadu',
    lng: 80.2341,
    lat: 13.0418,
    phone: '+91 44 2815 0000',
    priceRange: 1,
    coverImage: IMAGES.rest4,
    openingHours: '7:00 AM - 10:30 PM',
    dishes: [
      {
        name: 'Ghee Roast Dosa',
        description:
          'Paper-thin crispy golden dosa drizzled with pure cow ghee and served with 4 freshly ground chutneys and sambar.',
        category: 'Dosa',
        cuisine: 'South Indian',
        price: 135,
        image: IMAGES.dosa1,
        isVeg: true,
        tags: ['Ghee Roast', 'Vegetarian'],
        ratings: [5, 5, 5, 4, 5, 5],
        reviewNotes: [
          'The 4 chutneys make every bite an adventure—ultra crisp dosa!',
        ],
      },
      {
        name: 'Ghee Podi Idli',
        description:
          'Steamed fluffy idlis tossed generously in spicy lentil gun-powder and warm ghee.',
        category: 'Breakfast',
        cuisine: 'South Indian',
        price: 120,
        image: IMAGES.idli,
        isVeg: true,
        tags: ['Bestseller', 'Vegetarian'],
        ratings: [5, 5, 5, 5, 4],
        reviewNotes: ['Softest idlis ever, coated in aromatic spicy podi.'],
      },
    ],
  },
  {
    name: 'Dindigul Thalappakatti',
    description:
      'Legendary Tamil Nadu biryani house crafting aromatic Seeraga Samba chicken and mutton biryanis since 1957.',
    cuisines: ['South Indian', 'Biryani', 'Indian'],
    address: '2nd Avenue, Anna Nagar, Chennai',
    city: 'Chennai',
    state: 'Tamil Nadu',
    lng: 80.2101,
    lat: 13.085,
    phone: '+91 44 4200 1957',
    priceRange: 2,
    coverImage: IMAGES.rest6,
    openingHours: '11:00 AM - 11:00 PM',
    dishes: [
      {
        name: 'Chicken Biryani',
        description:
          'Distinctive Dindigul-style biryani cooked with short-grain Seeraga Samba rice, freshly ground spices, and tender chicken.',
        category: 'Biryani',
        cuisine: 'South Indian',
        price: 330,
        image: IMAGES.biryani1,
        isVeg: false,
        tags: ['Seeraga Samba', 'Heritage'],
        ratings: [5, 4, 5, 5, 4, 5],
        reviewNotes: [
          'Unique herbal spice blend and fragrant Seeraga Samba rice!',
        ],
      },
      {
        name: 'Classic Smash Burger',
        description:
          'Spiced southern-style crispy chicken smash burger with cheddar and herb mayo.',
        category: 'Burgers',
        cuisine: 'American',
        price: 230,
        image: IMAGES.burger2,
        isVeg: false,
        tags: ['Fusion'],
        ratings: [4, 4, 4, 5],
        reviewNotes: ['Surprising fusion hit with crisp spicy chicken!'],
      },
    ],
  },
];

export async function runSeed(clearExisting = false): Promise<void> {
  if (clearExisting) {
    await Promise.all([
      Favourite.deleteMany({}),
      Review.deleteMany({}),
      FoodItem.deleteMany({}),
      Restaurant.deleteMany({}),
      RestaurantOwner.deleteMany({}),
      User.deleteMany({}),
    ]);
  }

  const existingRestCount = await Restaurant.countDocuments();
  if (existingRestCount > 0 && !clearExisting) {
    console.log('[Seed] Database already contains restaurants; skipping seed.');
    return;
  }

  console.log('[Seed] Seeding FoodRate demo users, restaurants, dishes, and reviews...');
  const demoPasswordHash = await bcrypt.hash('Demo@123', 10);

  // Create primary demo accounts
  const [demoCustomer, demoOwner, demoAdmin] = await User.create([
    {
      name: 'Aarav Sharma',
      email: 'customer@foodrate.demo',
      passwordHash: demoPasswordHash,
      role: 'customer',
      city: 'Hyderabad',
      bio: 'Biryani enthusiast & weekend food explorer rating every dish.',
      avatar:
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=240&q=80',
      isDemo: true,
    },
    {
      name: 'Vikram Reddy (Owner)',
      email: 'owner@foodrate.demo',
      passwordHash: demoPasswordHash,
      role: 'owner',
      city: 'Hyderabad',
      bio: 'Restaurateur managing Paradise & partner kitchens.',
      avatar:
        'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=240&q=80',
      isDemo: true,
    },
    {
      name: 'FoodRate Admin',
      email: 'admin@foodrate.demo',
      passwordHash: demoPasswordHash,
      role: 'admin',
      city: 'Hyderabad',
      bio: 'Platform moderator & verification lead.',
      avatar:
        'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=240&q=80',
      isDemo: true,
    },
  ]);

  await RestaurantOwner.create({
    userId: demoOwner._id,
    businessName: 'Heritage Hospitality Group',
    phone: '+91 40 2784 3115',
    fssaiOrLicense: 'FSSAI-DEMO-10023948',
    verificationStatus: 'verified',
    notes: 'Verified demo owner account',
    isDemo: true,
  });

  // Create additional demo reviewer accounts so every dish can have multiple distinct reviews
  const reviewerNames = [
    ['Priya Nair', 'Bengaluru'],
    ['Rohan Kulkarni', 'Mumbai'],
    ['Meera Krishnan', 'Chennai'],
    ['Karthik Varma', 'Hyderabad'],
    ['Ananya Sen', 'Delhi'],
    ['Devansh Gupta', 'Delhi'],
    ['Sneha Patel', 'Mumbai'],
    ['Siddharth Rao', 'Bengaluru'],
    ['Neha Joshi', 'Hyderabad'],
    ['Arjun Menon', 'Chennai'],
  ];

  const reviewers = await User.create(
    reviewerNames.map(([name, city], idx) => ({
      name,
      email: `reviewer${idx + 1}@foodrate.demo`,
      passwordHash: demoPasswordHash,
      role: 'customer' as const,
      city,
      avatar: `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(name)}`,
      isDemo: true,
    }))
  );

  const allReviewUsers = [demoCustomer, ...reviewers];

  let firstRestaurantId: any = null;
  let firstFoodId: any = null;
  let secondFoodId: any = null;

  for (const rSeed of RESTAURANTS) {
    const restSlug = slugify(`${rSeed.name}-${rSeed.city}`);
    const restaurant = await Restaurant.create({
      ownerId: demoOwner._id,
      name: rSeed.name,
      slug: restSlug,
      description: rSeed.description,
      cuisines: rSeed.cuisines,
      address: rSeed.address,
      city: rSeed.city,
      state: rSeed.state,
      location: {
        type: 'Point',
        coordinates: [rSeed.lng, rSeed.lat],
      },
      phone: rSeed.phone,
      priceRange: rSeed.priceRange,
      coverImage: rSeed.coverImage,
      openingHours: rSeed.openingHours,
      isVerified: true,
      isDemo: true,
    });

    if (!firstRestaurantId) firstRestaurantId = restaurant._id;

    for (const dSeed of rSeed.dishes) {
      const food = await FoodItem.create({
        restaurantId: restaurant._id,
        name: dSeed.name,
        slug: slugify(dSeed.name),
        description: dSeed.description,
        category: dSeed.category,
        cuisine: dSeed.cuisine,
        price: dSeed.price,
        image: dSeed.image,
        isVeg: dSeed.isVeg,
        isAvailable: true,
        tags: dSeed.tags,
        isDemo: true,
      });

      if (!firstFoodId) firstFoodId = food._id;
      else if (!secondFoodId) secondFoodId = food._id;

      // Insert real Review documents for each rating entry (skipping index 0 for demoCustomer on first 2 dishes so demoCustomer can still test adding a fresh review if desired? Wait: let's keep demoCustomer off Paradise Chicken Biryani so the user can test rating Paradise Chicken Biryani right after logging in with demo customer! Let's use reviewers[0..n]!)
      const reviewDocs = dSeed.ratings.map((stars, idx) => {
        const reviewer = reviewers[idx % reviewers.length];
        const note =
          dSeed.reviewNotes[idx % dSeed.reviewNotes.length] ||
          `Really enjoyed the ${dSeed.name} at ${rSeed.name}!`;
        const clamp = (v: number) => Math.max(1, Math.min(5, v));

        return {
          userId: reviewer._id,
          restaurantId: restaurant._id,
          foodItemId: food._id,
          rating: stars,
          subRatings: {
            taste: clamp(stars),
            quantity: clamp(stars - (idx % 3 === 0 ? 0 : 1)),
            presentation: clamp(stars),
            valueForMoney: clamp(stars - (idx % 4 === 0 ? 1 : 0)),
          },
          comment: note,
          photos: idx === 0 ? [dSeed.image] : [],
          isDemo: true,
          demoAuthorName: reviewer.name,
        };
      });

      await Review.insertMany(reviewDocs);
    }
  }

  // Seed initial favourites for the demo customer
  if (firstRestaurantId && firstFoodId) {
    await Favourite.create([
      {
        userId: demoCustomer._id,
        targetType: 'restaurant',
        restaurantId: firstRestaurantId,
        foodItemId: null,
      },
      {
        userId: demoCustomer._id,
        targetType: 'food',
        restaurantId: firstRestaurantId,
        foodItemId: firstFoodId,
      },
    ]);
  }

  // Dynamically compute all dish & restaurant ratings from the stored Review documents
  await recalculateAllRatings();
  console.log('[Seed] Seed complete and all ratings dynamically calculated from stored reviews.');
}
