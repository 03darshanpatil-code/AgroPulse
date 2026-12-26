export type Language = 'en' | 'kn' | 'hi' | 'te' | 'ta' | 'mr';

export type Unit = 'kg' | 'quintal' | 'tonne';

export type CropStatus = 'available' | 'sold' | 'unavailable';

export type ModerationStatus = 'active' | 'flagged' | 'removed';

export type VerificationStatus = 'verified' | 'pending' | 'unverified';

export type RequirementStatus = 'active' | 'expired';

export type SuggestionStatus = 'pending' | 'approved' | 'rejected';

export type UserRole = 'farmer' | 'admin';

export interface Farmer {
  id: string;
  fullName: string;
  mobile: string;
  email: string;
  village: string;
  district: string;
  state: string;
  preferredLanguage: Language;
  farmingExperience: number;
  mainCrops: string[];
  photoUrl: string;
  active: boolean;
  createdAt: string;
}

/** Legacy seed shape used only to populate the database on first run; never stored as plain text. */
export interface FarmerRecord extends Farmer {
  password: string;
}

export interface FarmerRegistrationInput {
  fullName: string;
  mobile: string;
  email?: string;
  password: string;
  village: string;
  district: string;
  state: string;
  preferredLanguage: Language;
}

export interface FarmerProfileInput {
  fullName: string;
  mobile: string;
  email: string;
  village: string;
  district: string;
  state: string;
  preferredLanguage: Language;
  farmingExperience: number;
  mainCrops: string[];
  photoUrl: string;
}

export interface AuthSession {
  role: UserRole;
  userId: string;
  name: string;
  email: string;
}

export interface CropCategory {
  id: string;
  name: string;
  description?: string;
  isActive?: boolean;
}

export interface Crop {
  id: string;
  farmerId: string;
  cropName: string;
  categoryId: string;
  image: string;
  quantity: number;
  unit: Unit;
  expectedPrice: number;
  priceUnit: Unit;
  harvestDate: string;
  village: string;
  district: string;
  description: string;
  status: CropStatus;
  createdAt: string;
  updatedAt?: string;
  moderationStatus: ModerationStatus;
  moderationNote?: string;
}

export interface CropInput {
  cropName: string;
  categoryId: string;
  image: string;
  quantity: number;
  unit: Unit;
  expectedPrice: number;
  priceUnit: Unit;
  harvestDate: string;
  village: string;
  district: string;
  description: string;
  status?: CropStatus;
}

export type BuyerCategory =
  | 'Vegetable Wholesaler'
  | 'Fruit Wholesaler'
  | 'Retailer'
  | 'Grocery Store'
  | 'Supermarket'
  | 'Food Processing Company'
  | 'Restaurant'
  | 'Agricultural Trader'
  | 'Other';

export interface Buyer {
  id: string;
  businessName: string;
  businessCategory: BuyerCategory;
  contactPerson: string;
  phone: string;
  whatsapp: string;
  address: string;
  village: string;
  district: string;
  state: string;
  requiredCrops: string[];
  quantityRequired: number;
  quantityUnit: Unit;
  expectedPrice: number | null;
  priceUnit: Unit;
  preferredLocation: string;
  requirementDescription: string;
  description: string;
  verificationStatus: VerificationStatus;
  requirementStatus: RequirementStatus;
  expiryDate: string;
  latitude?: number;
  longitude?: number;
  isSample: boolean;
  source: 'sample' | 'admin' | 'suggestion';
  createdAt: string;
  updatedAt?: string;
}

export interface BuyerInput {
  businessName: string;
  businessCategory: BuyerCategory;
  contactPerson: string;
  phone: string;
  whatsapp: string;
  address: string;
  village: string;
  district: string;
  state: string;
  requiredCrops: string[];
  quantityRequired: number;
  quantityUnit: Unit;
  expectedPrice: number | null;
  priceUnit?: Unit;
  preferredLocation: string;
  requirementDescription: string;
  description: string;
  verificationStatus: VerificationStatus;
  requirementStatus: RequirementStatus;
  expiryDate: string;
  latitude?: number;
  longitude?: number;
  isSample?: boolean;
  source?: Buyer['source'];
}

export interface BuyerRequirement {
  id: string;
  buyerId: string;
  buyerName: string;
  buyerCategory: BuyerCategory;
  cropNames: string[];
  quantityRequired: number;
  quantityUnit: Unit;
  expectedPrice: number | null;
  priceUnit: Unit;
  village: string;
  district: string;
  preferredLocation: string;
  status: RequirementStatus;
  expiryDate: string;
  createdAt: string;
  isSample: boolean;
}

export interface BuyerSuggestion {
  id: string;
  farmerId: string;
  farmerName: string;
  businessName: string;
  contactPerson: string;
  phone: string;
  whatsapp: string;
  businessCategory: BuyerCategory;
  businessAddress: string;
  village: string;
  district: string;
  state: string;
  requiredCrops: string[];
  quantityRequired: number;
  quantityUnit: Unit;
  expectedPrice?: number;
  additionalInfo: string;
  consent: boolean;
  status: SuggestionStatus;
  reviewerNote: string;
  createdAt: string;
  reviewedAt?: string;
  publishedBuyerId?: string;
}

export interface SuggestionInput {
  farmerId: string;
  farmerName: string;
  businessName: string;
  contactPerson: string;
  phone: string;
  whatsapp: string;
  businessCategory: BuyerCategory;
  businessAddress: string;
  village: string;
  district: string;
  state?: string;
  requiredCrops: string[];
  quantityRequired: number;
  quantityUnit: Unit;
  expectedPrice?: number;
  additionalInfo: string;
  consent: boolean;
}

export interface PasswordResetRequest {
  id: string;
  farmerId: string;
  farmerName: string;
  farmerMobile: string;
  farmerEmail: string;
  status: 'pending' | 'completed';
  createdAt: string;
  completedAt?: string;
}

export interface MarketPrice {
  id: string;
  cropName: string;
  categoryId: string;
  marketName: string;
  location: string;
  district: string;
  minPrice: number;
  maxPrice: number;
  modalPrice: number;
  unit: Unit;
  lastUpdated: string;
  source: string;
  isSample: boolean;
}

export interface LocationInfo {
  name: string;
  district: string;
  latitude: number;
  longitude: number;
}
