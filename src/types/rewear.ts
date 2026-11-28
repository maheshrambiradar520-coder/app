export type AppView =
  | 'landing'
  | 'dashboard'
  | 'wardrobe'
  | 'style-lab'
  | 'assistant'
  | 'gap-finder'
  | 'thrift'
  | 'nearby-shops'
  | 'rent'
  | 'sell'
  | 'style-dna'
  | 'try-on'
  | 'planner'
  | 'sustainability'
  | 'social'
  | 'portals';

export type WardrobeCategory =
  | 'Shirts'
  | 'T-shirts'
  | 'Trousers'
  | 'Jeans'
  | 'Jackets'
  | 'Blazers'
  | 'Dresses'
  | 'Ethnic wear'
  | 'Sneakers'
  | 'Formal shoes'
  | 'Watches'
  | 'Accessories';

export type FormalityLevel = 'Casual' | 'Smart Casual' | 'Formal' | 'Festive';

export type OccasionType =
  | 'College'
  | 'Interview'
  | 'Office'
  | 'Wedding'
  | 'Party'
  | 'Date'
  | 'Casual outing'
  | 'Farewell'
  | 'Festival'
  | 'Travel';

export type StyleAesthetic =
  | 'Old Money'
  | 'Streetwear'
  | 'Minimalist'
  | 'Smart Casual'
  | 'Formal'
  | 'Traditional Indian'
  | 'Luxury'
  | 'Vintage'
  | 'Oversized'
  | 'Classic';

export type UserRole = 'Customer' | 'Thrift Shop Owner' | 'Rental Seller' | 'Administrator';

export interface WardrobeItem {
  id: string;
  name: string;
  category: WardrobeCategory;
  color: string;
  secondaryColors?: string[];
  pattern: string;
  brand: string;
  size: string;
  occasions: OccasionType[];
  styles: StyleAesthetic[];
  formality: FormalityLevel;
  image: string;
  favorite: boolean;
  wornCount: number;
  lastWorn?: string;
  materialNote?: string;
  purchasePrice?: number;
  season?: 'All-Season' | 'Summer' | 'Monsoon' | 'Winter';
  chestCm?: number;
  lengthCm?: number;
  aiTagged?: boolean;
  isDemo?: boolean;
}

export interface OutfitRubricBreakdown {
  occasionFit: number; // out of 35
  colorHarmony: number; // out of 30
  styleAlignment: number; // out of 25
  weatherComfort: number; // out of 10
  total: number; // out of 100
}

export interface GeneratedOutfit {
  id: string;
  title: string;
  occasion: OccasionType;
  style: StyleAesthetic;
  top?: WardrobeItem;
  bottom?: WardrobeItem;
  shoes?: WardrobeItem;
  accessory?: WardrobeItem;
  outerwear?: WardrobeItem;
  fullBody?: WardrobeItem; // for dresses or ethnic sets
  colorPalette: string[];
  rubric: OutfitRubricBreakdown;
  explanation: string;
  stylingTip?: string;
  source: 'gemini' | 'rubric';
  alternatives: {
    top?: WardrobeItem[];
    bottom?: WardrobeItem[];
    shoes?: WardrobeItem[];
    outerwear?: WardrobeItem[];
  };
  savedAt?: string;
}

export type SavedOutfit = GeneratedOutfit;

export type ThriftCategory =
  | 'Vintage Finds'
  | 'College Essentials'
  | 'Old Money'
  | 'Streetwear'
  | 'Branded Shirts'
  | 'Premium Denim'
  | 'Sneakers'
  | 'Watches'
  | 'Jackets'
  | 'Indian Ethnic Wear';

export type ConditionGrade = 'Mint (Like New)' | 'Grade A (Gently Worn)' | 'Vintage Patina';

export interface ThriftProduct {
  id: string;
  name: string;
  brand: string;
  category: ThriftCategory;
  size: string;
  condition: ConditionGrade;
  price: number;
  originalPrice: number;
  seller: string;
  location: string;
  color: string;
  image: string;
  gallery?: string[];
  description: string;
  lat?: number;
  lng?: number;
  chestCm?: number;
  waistCm?: number;
  shoulderCm?: number;
  lengthCm?: number;
  isDemo?: boolean;
  userListed?: boolean;
}

export type RentalOccasion =
  | 'Wedding'
  | 'Farewell'
  | 'Interview'
  | 'Corporate events'
  | 'Festivals'
  | 'Parties';

export interface RentalProduct {
  id: string;
  name: string;
  brand: string;
  category: string;
  occasion: RentalOccasion;
  sizes: string[];
  pricePerDay: number;
  deposit: number;
  retailValue: number;
  owner: string;
  location: string;
  image: string;
  gallery: string[];
  description: string;
  bookedRanges: Array<{ start: string; end: string }>;
  isDemo?: boolean;
  userListed?: boolean;
}

export type RentalTrackingStage =
  | 'Booked'
  | 'Confirmed'
  | 'Picked Up'
  | 'Return Pending'
  | 'Returned'
  | 'Deposit Released';

export interface RentalBooking {
  id: string;
  productId: string;
  productName: string;
  productImage: string;
  size: string;
  pickupDate: string;
  returnDate: string;
  days: number;
  rentalFee: number;
  deposit: number;
  deliveryFee: number;
  totalPayable: number;
  fulfillment: 'Pickup in Chickpet' | 'Bengaluru Doorstep Delivery';
  stage: RentalTrackingStage;
  createdAt: string;
  isSimulated: true;
}

export interface PartnerShop {
  id: string;
  name: string;
  type: 'Thrift Shop' | 'Fashion Boutique' | 'Rental Shop' | 'Vintage Store' | 'Alteration Studio';
  area: string;
  address: string;
  distanceKm: number;
  priceRange: string;
  categories: string[];
  sampleInventory: string[];
  mapX: number; // percentage for clean Bengaluru interactive demonstration map
  mapY: number;
  isDemo: true;
}

export interface SellerListing {
  id: string;
  name: string;
  category: ThriftCategory;
  brand: string;
  condition: ConditionGrade;
  originalPrice: number;
  salePrice: number;
  rentalPricePerDay?: number;
  size: string;
  description: string;
  pickupLocation: string;
  image: string;
  gallery?: string[];
  lat?: number;
  lng?: number;
  listingType: 'Sale' | 'Rent' | 'Sale & Rent';
  status: 'Active' | 'Paused' | 'Sold' | 'Rented';
  deposit?: number;
  chestCm?: number;
  waistCm?: number;
  shoulderCm?: number;
  lengthCm?: number;
  visibleDefects?: string;
  views: number;
  createdAt: string;
}

export interface RegisteredStore {
  id: string;
  ownerId: string;
  name: string;
  storeType: string;
  address: string;
  city: string;
  lat: number;
  lng: number;
  googlePlaceId?: string;
  verified: boolean;
}

export interface CustomerOffer {
  id: string;
  listingId: string;
  listingName: string;
  buyerName: string;
  offerAmount: number;
  type: 'Purchase Offer' | '3-Day Rental Request';
  status: 'Pending' | 'Accepted' | 'Declined';
  createdAt: string;
}

export interface UserProfile {
  name: string;
  city: string;
  area: string;
  fashionGender: 'Menswear' | 'Womenswear' | 'Gender-Fluid';
  preferredStyles: StyleAesthetic[];
  shirtSize: string;
  waistSize: string;
  shoeSize: string;
  heightCm?: number;
  weightKg?: number;
  undertone: 'Warm' | 'Cool' | 'Neutral';
  preferredFit: 'Tailored Slim' | 'Relaxed Drape' | 'Oversized Street' | 'Classic Structured';
  favoriteColors: string[];
  monthlyBudget: number;
  onboardingCompleted: boolean;
  isProSubscriber: boolean;
}

export interface PlannedOutfitEntry {
  id: string;
  date: string; // YYYY-MM-DD
  eventTitle: string;
  occasion: OccasionType;
  outfitId: string;
  worn: boolean;
}

export interface SocialPost {
  id: string;
  creator: string;
  handle: string;
  location: string;
  title: string;
  collection:
    | 'Trending'
    | 'College'
    | 'Streetwear'
    | 'Old Money'
    | 'Minimal'
    | 'Wedding'
    | 'Budget Challenge'
    | 'Sustainable';
  budgetLabel: string;
  image: string;
  likes: number;
  liked: boolean;
  saved: boolean;
  inspiredStyle: StyleAesthetic;
  inspiredOccasion: OccasionType;
  keyPieces: string[];
}

export interface WardrobeGap {
  id: string;
  missingItemName: string;
  category: WardrobeCategory;
  color: string;
  reason: string;
  compatibleWardrobeItems: WardrobeItem[];
  outfitsUnlocked: number;
  estimatedNewBudget: number;
  matchingThriftIds: string[];
  matchingRentalIds: string[];
}

export interface CartItem {
  product: ThriftProduct;
  quantity: number;
}

export type PaymentMethodType = 'Cash on Delivery' | 'Simulated Online Checkout (Demo)';

export interface ThriftOrder {
  id: string;
  receiptNumber?: string;
  items: CartItem[];
  total: number;
  createdAt: string;
  deliveryAddress: string;
  customerName?: string;
  customerPhone?: string;
  postalCode?: string;
  paymentMethod?: PaymentMethodType;
  isSimulated: true;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone?: 'default' | 'success' | 'warning';
}
