import type { BuyerCategory, Language, LocationInfo, Unit } from '../types';

export const DEMO_FARMER_CREDENTIALS = {
  email: 'farmer@agropulse.in',
  mobile: '9876543210',
  password: 'farmer123',
};

export const LOCATIONS: LocationInfo[] = [
  { name: 'Doddaballapura', district: 'Bengaluru Rural', latitude: 13.2945, longitude: 77.5377 },
  { name: 'Devanahalli', district: 'Bengaluru Rural', latitude: 13.2437, longitude: 77.7085 },
  { name: 'Hoskote', district: 'Bengaluru Rural', latitude: 13.0707, longitude: 77.7982 },
  { name: 'Nelamangala', district: 'Bengaluru Rural', latitude: 13.0997, longitude: 77.3936 },
  { name: 'Yelahanka', district: 'Bengaluru Urban', latitude: 13.1007, longitude: 77.5963 },
  { name: 'Whitefield', district: 'Bengaluru Urban', latitude: 12.9698, longitude: 77.7499 },
  { name: 'Bengaluru', district: 'Bengaluru Urban', latitude: 12.9716, longitude: 77.5946 },
  { name: 'Jigani', district: 'Bengaluru Urban', latitude: 12.7861, longitude: 77.6387 },
  { name: 'Anekal', district: 'Bengaluru Urban', latitude: 12.7114, longitude: 77.6965 },
  { name: 'Magadi', district: 'Ramanagara', latitude: 12.9577, longitude: 77.2231 },
  { name: 'Ramanagara', district: 'Ramanagara', latitude: 12.7217, longitude: 77.2807 },
  { name: 'Kanakapura', district: 'Ramanagara', latitude: 12.5467, longitude: 77.4231 },
  { name: 'Chikkaballapura', district: 'Chikkaballapura', latitude: 13.4355, longitude: 77.7315 },
  { name: 'Tumakuru', district: 'Tumakuru', latitude: 13.3392, longitude: 77.114 },
];

export const DISTRICTS: string[] = Array.from(new Set(LOCATIONS.map((l) => l.district)));

export const UNITS: Unit[] = ['kg', 'quintal', 'tonne'];

export const BUYER_CATEGORIES: BuyerCategory[] = [
  'Vegetable Wholesaler',
  'Fruit Wholesaler',
  'Retailer',
  'Grocery Store',
  'Supermarket',
  'Food Processing Company',
  'Restaurant',
  'Agricultural Trader',
  'Other',
];

export const BUYER_CATEGORY_KEYS: Record<BuyerCategory, string> = {
  'Vegetable Wholesaler': 'buyerCategories.vegetableWholesaler',
  'Fruit Wholesaler': 'buyerCategories.fruitWholesaler',
  Retailer: 'buyerCategories.retailer',
  'Grocery Store': 'buyerCategories.groceryStore',
  Supermarket: 'buyerCategories.supermarket',
  'Food Processing Company': 'buyerCategories.foodProcessing',
  Restaurant: 'buyerCategories.restaurant',
  'Agricultural Trader': 'buyerCategories.agriculturalTrader',
  Other: 'buyerCategories.other',
};

export const SAMPLE_CROP_IMAGES: { src: string; label: string }[] = [
  { src: '/images/ragi.jpg', label: 'Ragi' },
  { src: '/images/tomato.jpg', label: 'Tomato' },
  { src: '/images/maize.jpg', label: 'Maize' },
  { src: '/images/onion.jpg', label: 'Onion' },
  { src: '/images/coconut.jpg', label: 'Coconut' },
  { src: '/images/sugarcane.jpg', label: 'Sugarcane' },
  { src: '/images/rice.jpg', label: 'Rice' },
  { src: '/images/greens.jpg', label: 'Greens' },
  { src: '/images/potato.jpg', label: 'Potato' },
];

export const MAIN_CROP_OPTIONS = [
  'Ragi',
  'Tomato',
  'Onion',
  'Maize',
  'Coconut',
  'Sugarcane',
  'Rice',
  'Potato',
  'Greens',
  'Red Gram',
  'Banana',
  'Mango',
  'Arecanut',
  'Flowers',
];

export const LANGUAGES: { code: Language; native: string; english: string }[] = [
  { code: 'en', native: 'English', english: 'English' },
  { code: 'kn', native: 'ಕನ್ನಡ', english: 'Kannada' },
  { code: 'hi', native: 'हिन्दी', english: 'Hindi' },
  { code: 'te', native: 'తెలుగు', english: 'Telugu' },
  { code: 'ta', native: 'தமிழ்', english: 'Tamil' },
  { code: 'mr', native: 'मराठी', english: 'Marathi' },
];

export const LOCALE_MAP: Record<Language, string> = {
  en: 'en-IN',
  kn: 'kn-IN',
  hi: 'hi-IN',
  te: 'te-IN',
  ta: 'ta-IN',
  mr: 'mr-IN',
};

export const SAMPLE_DATASET_DATE = '2026-12-22';
export const MARKET_SOURCE = 'AgroPulse sample dataset';

export const STORAGE_PREFIX = 'agropulse:v1:';
