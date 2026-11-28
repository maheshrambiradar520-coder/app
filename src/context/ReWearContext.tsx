import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  AppView,
  CartItem,
  CustomerOffer,
  GeneratedOutfit,
  OccasionType,
  PaymentMethodType,
  PlannedOutfitEntry,
  RegisteredStore,
  RentalBooking,
  RentalProduct,
  RentalTrackingStage,
  SellerListing,
  SocialPost,
  StyleAesthetic,
  ThriftOrder,
  ThriftProduct,
  ToastMessage,
  UserProfile,
  UserRole,
  WardrobeItem,
} from '../types/rewear';
import {
  DEFAULT_USER_PROFILE,
  INITIAL_BOOKINGS,
  INITIAL_CUSTOMER_OFFERS,
  INITIAL_PLANNED_ENTRIES,
  INITIAL_RENTAL_PRODUCTS,
  INITIAL_SELLER_LISTINGS,
  INITIAL_SOCIAL_POSTS,
  INITIAL_THRIFT_PRODUCTS,
  INITIAL_WARDROBE,
} from '../data/demoData';
import { generateOutfitsFromWardrobe } from '../services/fashionEngine';
import { DEFAULT_FIT_PROFILE, PersonalFitProfile } from '../services/fitEngine';
import { checkAiHealth, fetchLiveWeather, LiveWeatherResult } from '../services/geminiService';
import {
  idbClearWorkspace,
  idbLoadWorkspace,
  idbSaveWorkspace,
  parseAndValidateWorkspaceImport,
  serializeWorkspaceExport,
} from '../services/localDb';
import { useAuth } from './AuthContext';
import { db, handleFirestoreError, isFirebaseConfigured, OperationType } from '../lib/firebase';

export type { RegisteredStore };

const STORAGE_KEY = 'rewear_ai_state_v2';
const THEME_STORAGE_KEY = 'rewear_theme_v2';

const BENGALURU_AREA_COORDS: Array<{ match: RegExp; lat: number; lng: number }> = [
  { match: /indiranagar/i, lat: 12.9784, lng: 77.6408 },
  { match: /koramangala/i, lat: 12.9352, lng: 77.6245 },
  { match: /jayanagar/i, lat: 12.9299, lng: 77.5838 },
  { match: /church street|mg road|brigade/i, lat: 12.9752, lng: 77.6054 },
  { match: /hsr/i, lat: 12.9121, lng: 77.6446 },
  { match: /whitefield/i, lat: 12.9698, lng: 77.75 },
  { match: /malleshwaram|malleswaram/i, lat: 13.0031, lng: 77.5643 },
  { match: /chickpet|avenue/i, lat: 12.9698, lng: 77.5772 },
];

export function resolveAreaCoordinates(location: string, seedIndex = 0): { lat: number; lng: number } {
  const matched = BENGALURU_AREA_COORDS.find((a) => a.match.test(location));
  const base = matched || { lat: 12.9698, lng: 77.5772 };
  const angle = (seedIndex * 137.5 * Math.PI) / 180;
  const radius = 0.002 + (seedIndex % 5) * 0.0011;
  return {
    lat: Math.round((base.lat + Math.sin(angle) * radius) * 100000) / 100000,
    lng: Math.round((base.lng + Math.cos(angle) * radius) * 100000) / 100000,
  };
}

function hydrateThriftCoords(items: ThriftProduct[]): ThriftProduct[] {
  return items.map((item, idx) => {
    if (typeof item.lat === 'number' && typeof item.lng === 'number') return item;
    const coords = resolveAreaCoordinates(item.location, idx);
    return { ...item, lat: coords.lat, lng: coords.lng };
  });
}

interface PersistedState {
  profile: UserProfile;
  fitProfile: PersonalFitProfile;
  wardrobe: WardrobeItem[];
  savedOutfits: GeneratedOutfit[];
  todayOutfitId: string;
  thriftProducts: ThriftProduct[];
  rentalProducts: RentalProduct[];
  bookings: RentalBooking[];
  cart: CartItem[];
  orders: ThriftOrder[];
  wishlistIds: string[];
  sellerListings: SellerListing[];
  customerOffers: CustomerOffer[];
  socialPosts: SocialPost[];
  plannedEntries: PlannedOutfitEntry[];
  registeredStores: RegisteredStore[];
  commissionRate: number;
}

function buildDefaultSavedOutfits(wardrobe: WardrobeItem[]): GeneratedOutfit[] {
  const interviewLooks = generateOutfitsFromWardrobe(wardrobe, {
    occasion: 'Office',
    style: 'Old Money',
    weather: 'Pleasant Bengaluru',
    mood: 'Confident',
    budget: 3000,
    preferredColor: 'Any',
    comfort: 'Structured',
    includeAccessories: true,
  });
  const collegeLooks = generateOutfitsFromWardrobe(wardrobe, {
    occasion: 'College',
    style: 'Streetwear',
    weather: 'Pleasant Bengaluru',
    mood: 'Relaxed',
    budget: 2000,
    preferredColor: 'Any',
    comfort: 'Relaxed',
    includeAccessories: true,
  });
  const weddingLooks = generateOutfitsFromWardrobe(wardrobe, {
    occasion: 'Wedding',
    style: 'Traditional Indian',
    weather: 'Evening Chill',
    mood: 'Editorial',
    budget: 5000,
    preferredColor: 'Ivory',
    comfort: 'Balanced',
    includeAccessories: true,
  });

  const saved: GeneratedOutfit[] = [];
  if (interviewLooks[0]) {
    saved.push({
      ...interviewLooks[0],
      id: 'saved-1',
      title: 'Indiranagar Studio Tailored',
      savedAt: '2026-11-24',
    });
  }
  if (collegeLooks[0]) {
    saved.push({
      ...collegeLooks[0],
      id: 'saved-2',
      title: 'Campus Charcoal Street Edit',
      savedAt: '2026-11-23',
    });
  }
  if (weddingLooks[0]) {
    saved.push({
      ...weddingLooks[0],
      id: 'saved-3',
      title: 'Bengaluru Festive Silk Heritage',
      savedAt: '2026-11-20',
    });
  }
  return saved;
}

function createInitialPersistedState(): PersistedState {
  const savedOutfits = buildDefaultSavedOutfits(INITIAL_WARDROBE);
  return {
    profile: DEFAULT_USER_PROFILE,
    fitProfile: DEFAULT_FIT_PROFILE,
    wardrobe: INITIAL_WARDROBE,
    savedOutfits,
    todayOutfitId: savedOutfits[0]?.id || '',
    thriftProducts: hydrateThriftCoords(INITIAL_THRIFT_PRODUCTS),
    rentalProducts: INITIAL_RENTAL_PRODUCTS,
    bookings: INITIAL_BOOKINGS,
    cart: [],
    orders: [],
    wishlistIds: ['t-01', 't-04', 'r-01'],
    sellerListings: INITIAL_SELLER_LISTINGS,
    customerOffers: INITIAL_CUSTOMER_OFFERS,
    socialPosts: INITIAL_SOCIAL_POSTS,
    plannedEntries: INITIAL_PLANNED_ENTRIES,
    registeredStores: [],
    commissionRate: 15,
  };
}

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('rewear_ai_state_v1');
    if (!raw) return createInitialPersistedState();
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const fallback = createInitialPersistedState();
    return {
      ...fallback,
      ...parsed,
      fitProfile: { ...DEFAULT_FIT_PROFILE, ...(parsed.fitProfile || {}) },
      wardrobe: parsed.wardrobe && parsed.wardrobe.length > 0 ? parsed.wardrobe : fallback.wardrobe,
      thriftProducts: hydrateThriftCoords(
        parsed.thriftProducts && parsed.thriftProducts.length > 0
          ? parsed.thriftProducts
          : fallback.thriftProducts,
      ),
      rentalProducts:
        parsed.rentalProducts && parsed.rentalProducts.length > 0
          ? parsed.rentalProducts
          : fallback.rentalProducts,
    };
  } catch {
    return createInitialPersistedState();
  }
}

function getInitialTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore
  }
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

interface StyleLabPreset {
  occasion?: OccasionType;
  style?: StyleAesthetic;
  autoGenerate?: boolean;
}

interface ReWearContextValue {
  view: AppView;
  setView: (v: AppView) => void;
  role: UserRole;
  setRole: (r: UserRole) => void;
  geminiConfigured: boolean;
  geminiModel: string;

  // Theme & Live Weather & Cloud Sync
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  liveWeather: LiveWeatherResult | null;
  refreshWeather: (lat?: number, lng?: number) => Promise<void>;
  demoDataEnabled: boolean;
  setDemoDataEnabled: (enabled: boolean) => void;
  cloudSynced: boolean;

  profile: UserProfile;
  updateProfile: (patch: Partial<UserProfile>) => void;
  fitProfile: PersonalFitProfile;
  updateFitProfile: (patch: Partial<PersonalFitProfile>) => void;
  onboardingOpen: boolean;
  setOnboardingOpen: (open: boolean) => void;

  wardrobe: WardrobeItem[];
  addWardrobeItem: (item: WardrobeItem) => void;
  updateWardrobeItem: (id: string, patch: Partial<WardrobeItem>) => void;
  deleteWardrobeItem: (id: string) => void;
  toggleWardrobeFavorite: (id: string) => void;
  markItemWorn: (id: string) => void;

  savedOutfits: GeneratedOutfit[];
  todayOutfit: GeneratedOutfit | undefined;
  saveOutfit: (outfit: GeneratedOutfit) => void;
  setTodayOutfit: (outfit: GeneratedOutfit) => void;
  styleLabPreset: StyleLabPreset | null;
  openStyleLabWithPreset: (preset: StyleLabPreset) => void;
  clearStyleLabPreset: () => void;
  tryOnOutfit: GeneratedOutfit | null;
  openTryOnWithOutfit: (outfit: GeneratedOutfit) => void;

  thriftProducts: ThriftProduct[];
  thriftSearchPreset: string;
  openThriftWithFilter: (query: string) => void;
  wishlistIds: string[];
  toggleWishlist: (id: string) => void;
  cart: CartItem[];
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (product: ThriftProduct) => void;
  updateCartQty: (productId: string, delta: number) => void;
  removeFromCart: (productId: string) => void;
  orders: ThriftOrder[];
  completeThriftCheckout: (
    checkoutInput:
      | string
      | {
          deliveryAddress: string;
          customerName?: string;
          customerPhone?: string;
          postalCode?: string;
          paymentMethod?: PaymentMethodType;
        },
  ) => ThriftOrder;
  indexedDbReady: boolean;
  exportWorkspaceData: () => string;
  importWorkspaceData: (rawJson: string) => { ok: boolean; message: string };

  rentalProducts: RentalProduct[];
  bookings: RentalBooking[];
  createRentalBooking: (booking: Omit<RentalBooking, 'id' | 'createdAt' | 'stage' | 'isSimulated'>) => RentalBooking;
  advanceBookingStage: (bookingId: string) => void;
  cancelRentalBooking: (bookingId: string) => void;

  sellerListings: SellerListing[];
  sellPrefillItem: WardrobeItem | null;
  openSellWithWardrobeItem: (item: WardrobeItem) => void;
  clearSellPrefill: () => void;
  addSellerListing: (listing: Omit<SellerListing, 'id' | 'views' | 'createdAt' | 'status'>) => void;
  updateSellerListing: (id: string, patch: Partial<SellerListing>) => void;
  deleteSellerListing: (id: string) => void;
  customerOffers: CustomerOffer[];
  respondToOffer: (offerId: string, action: 'Accepted' | 'Declined') => void;
  registeredStores: RegisteredStore[];
  registerStore: (store: Omit<RegisteredStore, 'id' | 'ownerId' | 'verified'>) => Promise<boolean>;
  reportListing: (targetListingId: string, reason: string) => Promise<void>;

  socialPosts: SocialPost[];
  toggleLikePost: (id: string) => void;
  toggleSavePost: (id: string) => void;

  plannedEntries: PlannedOutfitEntry[];
  addPlannedEntry: (entry: Omit<PlannedOutfitEntry, 'id'>) => void;
  togglePlannedWorn: (id: string) => void;
  removePlannedEntry: (id: string) => void;

  commissionRate: number;
  setCommissionRate: (rate: number) => void;

  // Investor Demo Mode
  demoModeActive: boolean;
  demoStep: number;
  startInvestorDemo: () => void;
  stopInvestorDemo: () => void;
  setDemoStep: (step: number) => void;

  // Notifications & Reset
  toasts: ToastMessage[];
  notify: (title: string, description?: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
  resetDemoData: () => void;
}

const ReWearContext = createContext<ReWearContextValue | null>(null);

const TRACKING_ORDER: RentalTrackingStage[] = [
  'Booked',
  'Confirmed',
  'Picked Up',
  'Return Pending',
  'Returned',
  'Deposit Released',
];

function sanitizeDocId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120) || `id_${Date.now()}`;
}

export const ReWearProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, authReady, isAdmin } = useAuth();
  const [state, setState] = useState<PersistedState>(() => loadState());
  const [theme, setTheme] = useState<'light' | 'dark'>(() => getInitialTheme());
  const [demoDataEnabled, setDemoDataEnabled] = useState<boolean>(true);
  const [cloudSynced, setCloudSynced] = useState<boolean>(false);
  const [liveWeather, setLiveWeather] = useState<LiveWeatherResult | null>(null);

  const [view, setViewState] = useState<AppView>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return 'dashboard';
    return 'landing';
  });
  const [role, setRole] = useState<UserRole>('Customer');
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);

  const setView = useCallback((nextView: AppView) => {
    setCartOpen(false);
    setViewState(nextView);
  }, []);

  const [styleLabPreset, setStyleLabPreset] = useState<StyleLabPreset | null>(null);
  const [tryOnOutfit, setTryOnOutfit] = useState<GeneratedOutfit | null>(null);
  const [sellPrefillItem, setSellPrefillItem] = useState<WardrobeItem | null>(null);
  const [thriftSearchPreset, setThriftSearchPreset] = useState('');
  const [demoModeActive, setDemoModeActive] = useState(false);
  const [demoStep, setDemoStep] = useState(0);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [geminiConfigured, setGeminiConfigured] = useState(false);
  const [geminiModel, setGeminiModel] = useState('transformers-js-local');
  const [indexedDbReady, setIndexedDbReady] = useState(false);
  const [idbHydrated, setIdbHydrated] = useState(false);

  const canSyncFirestore = Boolean(isFirebaseConfigured && authReady && user && user.emailVerified);

  const notify = useCallback(
    (title: string, description?: string, tone: ToastMessage['tone'] = 'default') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, title, description, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    [],
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Theme application
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  // Health & Live Bengaluru weather on boot
  const refreshWeather = useCallback(async (lat = 12.9716, lng = 77.5946) => {
    const res = await fetchLiveWeather(lat, lng);
    setLiveWeather(res);
  }, []);

  useEffect(() => {
    checkAiHealth().then((res) => {
      setGeminiConfigured(Boolean(res.geminiConfigured));
      if (res.model) setGeminiModel(res.model);
    });
    void refreshWeather();
  }, [refreshWeather]);

  // Sync signed-in user's name and role into UI profile
  useEffect(() => {
    if (user?.displayName) {
      setState((prev) => ({
        ...prev,
        profile: { ...prev.profile, name: user.displayName || prev.profile.name },
      }));
    }
    if (isAdmin) {
      setRole('Administrator');
    }
  }, [user, isAdmin]);

  // Real-time Firestore subscriptions for verified authenticated users
  useEffect(() => {
    if (!canSyncFirestore || !user) {
      setCloudSynced(false);
      return;
    }

    const uid = user.uid;
    setCloudSynced(true);

    const unsubs: Array<() => void> = [];

    // 1. Fit profile
    const fitRef = doc(db, 'fitProfiles', uid);
    unsubs.push(
      onSnapshot(
        fitRef,
        (snap) => {
          if (snap.exists()) {
            const d = snap.data();
            setState((prev) => ({
              ...prev,
              fitProfile: {
                ...prev.fitProfile,
                unit: d.unit === 'in' ? 'in' : 'cm',
                heightCm: Number(d.heightCm ?? prev.fitProfile.heightCm),
                weightKg: Number(d.weightKg ?? prev.fitProfile.weightKg),
                chestCm: Number(d.chestCm ?? prev.fitProfile.chestCm),
                waistCm: Number(d.waistCm ?? prev.fitProfile.waistCm),
                hipCm: Number(d.hipCm ?? prev.fitProfile.hipCm),
                shoulderCm: Number(d.shoulderCm ?? prev.fitProfile.shoulderCm),
                sleeveCm: Number(d.sleeveCm ?? prev.fitProfile.sleeveCm),
                inseamCm: Number(d.inseamCm ?? prev.fitProfile.inseamCm),
                neckCm: Number(d.neckCm ?? prev.fitProfile.neckCm),
                footLengthCm: Number(d.footLengthCm ?? prev.fitProfile.footLengthCm),
                fitPreference: d.fitPreference || prev.fitProfile.fitPreference,
                photoConsentGranted: Boolean(d.photoConsentGranted),
                aiSilhouetteNotes: d.aiSilhouetteNotes || prev.fitProfile.aiSilhouetteNotes,
              },
            }));
          }
        },
        (err) => {
          try {
            handleFirestoreError(err, OperationType.GET, `fitProfiles/${uid}`);
          } catch {
            // logged
          }
        },
      ),
    );

    // 2. Wardrobe items owned by user
    const wardrobeQuery = query(collection(db, 'wardrobeItems'), where('userId', '==', uid));
    unsubs.push(
      onSnapshot(
        wardrobeQuery,
        (snap) => {
          const cloudItems: WardrobeItem[] = snap.docs.map((d) => {
            const v = d.data();
            return {
              id: d.id,
              name: v.name || 'Garment',
              category: v.category || 'Shirts',
              color: v.color || 'Black',
              pattern: v.pattern || 'Solid',
              brand: v.brand || 'Personal Closet',
              size: v.size || 'M',
              occasions: Array.isArray(v.occasions) ? v.occasions : ['Casual outing'],
              styles: Array.isArray(v.styles) ? v.styles : ['Minimalist'],
              formality: v.formality || 'Smart Casual',
              image: v.image || '',
              favorite: Boolean(v.favorite),
              wornCount: Number(v.wornCount || 0),
              lastWorn: v.lastWorn || undefined,
              materialNote: v.materialNote || undefined,
              isDemo: false,
            };
          });

          setState((prev) => {
            const demoOnly = demoDataEnabled ? prev.wardrobe.filter((w) => w.isDemo) : [];
            const merged = [...cloudItems, ...demoOnly];
            return { ...prev, wardrobe: merged.length > 0 ? merged : demoOnly };
          });
        },
        (err) => {
          try {
            handleFirestoreError(err, OperationType.LIST, 'wardrobeItems');
          } catch {
            // logged
          }
        },
      ),
    );

    // 3. Registered stores owned by user or verified
    const storesQuery = query(collection(db, 'stores'), where('ownerId', '==', uid));
    unsubs.push(
      onSnapshot(
        storesQuery,
        (snap) => {
          const list: RegisteredStore[] = snap.docs.map((d) => {
            const v = d.data();
            return {
              id: d.id,
              ownerId: v.ownerId,
              name: v.name,
              storeType: v.storeType,
              address: v.address,
              city: v.city,
              lat: Number(v.lat || 12.9698),
              lng: Number(v.lng || 77.5772),
              googlePlaceId: v.googlePlaceId,
              verified: Boolean(v.verified),
            };
          });
          setState((prev) => ({ ...prev, registeredStores: list }));
        },
        (err) => {
          try {
            handleFirestoreError(err, OperationType.LIST, 'stores');
          } catch {
            // logged
          }
        },
      ),
    );

    // 4. Wishlist
    const wishRef = doc(db, 'wishlists', uid);
    unsubs.push(
      onSnapshot(
        wishRef,
        (snap) => {
          if (snap.exists() && Array.isArray(snap.data().itemIds)) {
            setState((prev) => ({ ...prev, wishlistIds: snap.data().itemIds as string[] }));
          }
        },
        (err) => {
          try {
            handleFirestoreError(err, OperationType.GET, `wishlists/${uid}`);
          } catch {
            // logged
          }
        },
      ),
    );

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [canSyncFirestore, user, demoDataEnabled]);

  // Hydrate full workspace (including large uploaded photos) from IndexedDB on mount
  useEffect(() => {
    let mounted = true;
    idbLoadWorkspace<Partial<PersistedState>>()
      .then((saved) => {
        if (!mounted) return;
        setIndexedDbReady(true);
        if (saved && typeof saved === 'object') {
          setState((prev) => ({
            ...prev,
            ...saved,
            fitProfile: { ...DEFAULT_FIT_PROFILE, ...(saved.fitProfile || prev.fitProfile) },
            wardrobe: saved.wardrobe && saved.wardrobe.length > 0 ? saved.wardrobe : prev.wardrobe,
            thriftProducts: hydrateThriftCoords(
              saved.thriftProducts && saved.thriftProducts.length > 0
                ? saved.thriftProducts
                : prev.thriftProducts,
            ),
            rentalProducts:
              saved.rentalProducts && saved.rentalProducts.length > 0
                ? saved.rentalProducts
                : prev.rentalProducts,
          }));
        }
        setIdbHydrated(true);
      })
      .catch(() => {
        if (mounted) setIdbHydrated(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Persist workspace to IndexedDB (handles large base64 images cleanly) + compact localStorage fallback
  useEffect(() => {
    if (!idbHydrated) return;
    void idbSaveWorkspace(state).then((ok) => {
      if (ok) setIndexedDbReady(true);
    });
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Large photo payloads are persisted in IndexedDB even if localStorage 5MB quota is exceeded
    }
  }, [state, idbHydrated]);

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      setState((prev) => ({ ...prev, profile: { ...prev.profile, ...patch } }));
      if (canSyncFirestore && user) {
        const ref = doc(db, 'users', user.uid);
        const updatePayload: Record<string, unknown> = { updatedAt: serverTimestamp() };
        if (patch.name !== undefined) updatePayload.displayName = patch.name.slice(0, 80);
        if (patch.city !== undefined) updatePayload.city = patch.city.slice(0, 64);
        if (patch.area !== undefined) updatePayload.area = patch.area.slice(0, 80);
        if (patch.fashionGender !== undefined) updatePayload.fashionGender = patch.fashionGender;
        if (patch.undertone !== undefined) updatePayload.undertone = patch.undertone;
        if (patch.preferredFit !== undefined) updatePayload.preferredFit = patch.preferredFit.slice(0, 40);
        if (patch.monthlyBudget !== undefined) updatePayload.monthlyBudget = patch.monthlyBudget;
        if (patch.preferredStyles !== undefined) updatePayload.preferredStyles = patch.preferredStyles.slice(0, 10);
        if (patch.onboardingCompleted !== undefined) updatePayload.onboardingCompleted = patch.onboardingCompleted;

        void updateDoc(ref, updatePayload).catch((err) => {
          try {
            handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
          } catch {
            // logged
          }
        });
      }
    },
    [canSyncFirestore, user],
  );

  const updateFitProfile = useCallback(
    (patch: Partial<PersonalFitProfile>) => {
      setState((prev) => {
        const nextFit: PersonalFitProfile = {
          ...prev.fitProfile,
          ...patch,
          updatedAt: new Date().toISOString().slice(0, 10),
        };
        if (canSyncFirestore && user) {
          const ref = doc(db, 'fitProfiles', user.uid);
          const payload: Record<string, unknown> = {
            userId: user.uid,
            unit: nextFit.unit,
            heightCm: Math.max(80, Math.min(260, Number(nextFit.heightCm) || 175)),
            weightKg: Math.max(20, Math.min(300, Number(nextFit.weightKg) || 70)),
            chestCm: Math.max(40, Math.min(200, Number(nextFit.chestCm) || 98)),
            waistCm: Math.max(40, Math.min(200, Number(nextFit.waistCm) || 81)),
            hipCm: Math.max(40, Math.min(200, Number(nextFit.hipCm) || 96)),
            shoulderCm: Math.max(25, Math.min(90, Number(nextFit.shoulderCm) || 45)),
            sleeveCm: Math.max(30, Math.min(120, Number(nextFit.sleeveCm) || 63)),
            inseamCm: Math.max(40, Math.min(130, Number(nextFit.inseamCm) || 79)),
            neckCm: Math.max(25, Math.min(70, Number(nextFit.neckCm) || 39)),
            footLengthCm: Math.max(15, Math.min(40, Number(nextFit.footLengthCm) || 26.5)),
            fitPreference: nextFit.fitPreference,
            photoConsentGranted: Boolean(nextFit.photoConsentGranted),
            updatedAt: serverTimestamp(),
          };
          if (nextFit.aiSilhouetteNotes) {
            payload.aiSilhouetteNotes = nextFit.aiSilhouetteNotes.slice(0, 1000);
          }
          void setDoc(ref, payload).catch((err) => {
            try {
              handleFirestoreError(err, OperationType.WRITE, `fitProfiles/${user.uid}`);
            } catch {
              // logged
            }
          });
        }
        return { ...prev, fitProfile: nextFit };
      });
    },
    [canSyncFirestore, user],
  );

  const addWardrobeItem = useCallback(
    (item: WardrobeItem) => {
      const cleanId = sanitizeDocId(item.id);
      const nextItem: WardrobeItem = { ...item, id: cleanId, isDemo: false };
      setState((prev) => ({ ...prev, wardrobe: [nextItem, ...prev.wardrobe] }));

      if (canSyncFirestore && user) {
        const ref = doc(db, 'wardrobeItems', cleanId);
        const safeImage = nextItem.image.startsWith('data:')
          ? ''
          : nextItem.image.slice(0, 1200);
        const payload: Record<string, unknown> = {
          userId: user.uid,
          name: nextItem.name.slice(0, 120),
          category: nextItem.category.slice(0, 40),
          color: nextItem.color.slice(0, 40),
          pattern: (nextItem.pattern || 'Solid').slice(0, 40),
          brand: (nextItem.brand || 'Personal Closet').slice(0, 64),
          size: (nextItem.size || 'M').slice(0, 24),
          formality: nextItem.formality,
          image: safeImage,
          favorite: Boolean(nextItem.favorite),
          wornCount: Number(nextItem.wornCount || 0),
          occasions: nextItem.occasions.slice(0, 10),
          styles: nextItem.styles.slice(0, 10),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (nextItem.materialNote) payload.materialNote = nextItem.materialNote.slice(0, 240);
        if (nextItem.lastWorn) payload.lastWorn = nextItem.lastWorn.slice(0, 24);
        void setDoc(ref, payload).catch((err) => {
          try {
            handleFirestoreError(err, OperationType.CREATE, `wardrobeItems/${cleanId}`);
          } catch {
            // logged
          }
        });
      }

      notify(
        'Added to Digital Wardrobe',
        canSyncFirestore
          ? `${item.name} synced to your Cloud Firestore closet.`
          : `${item.name} saved locally and ready for AI styling.`,
        'success',
      );
    },
    [notify, canSyncFirestore, user],
  );

  const updateWardrobeItem = useCallback(
    (id: string, patch: Partial<WardrobeItem>) => {
      setState((prev) => ({
        ...prev,
        wardrobe: prev.wardrobe.map((w) => (w.id === id ? { ...w, ...patch } : w)),
      }));
      if (canSyncFirestore && user && !id.startsWith('w-')) {
        const ref = doc(db, 'wardrobeItems', sanitizeDocId(id));
        const updatePayload: Record<string, unknown> = { updatedAt: serverTimestamp() };
        if (patch.name !== undefined) updatePayload.name = patch.name.slice(0, 120);
        if (patch.favorite !== undefined) updatePayload.favorite = Boolean(patch.favorite);
        if (patch.wornCount !== undefined) updatePayload.wornCount = Number(patch.wornCount);
        if (patch.lastWorn !== undefined) updatePayload.lastWorn = patch.lastWorn.slice(0, 24);
        void updateDoc(ref, updatePayload).catch(() => undefined);
      }
    },
    [canSyncFirestore, user],
  );

  const deleteWardrobeItem = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        wardrobe: prev.wardrobe.filter((w) => w.id !== id),
      }));
      if (canSyncFirestore && user && !id.startsWith('w-')) {
        void deleteDoc(doc(db, 'wardrobeItems', sanitizeDocId(id))).catch(() => undefined);
      }
      notify('Garment removed', 'Updated your digital wardrobe.');
    },
    [notify, canSyncFirestore, user],
  );

  const toggleWardrobeFavorite = useCallback(
    (id: string) => {
      setState((prev) => {
        const target = prev.wardrobe.find((w) => w.id === id);
        if (target && canSyncFirestore && user && !id.startsWith('w-')) {
          void updateDoc(doc(db, 'wardrobeItems', sanitizeDocId(id)), {
            favorite: !target.favorite,
            updatedAt: serverTimestamp(),
          }).catch(() => undefined);
        }
        return {
          ...prev,
          wardrobe: prev.wardrobe.map((w) => (w.id === id ? { ...w, favorite: !w.favorite } : w)),
        };
      });
    },
    [canSyncFirestore, user],
  );

  const markItemWorn = useCallback(
    (id: string) => {
      const today = new Date().toISOString().slice(0, 10);
      setState((prev) => {
        const target = prev.wardrobe.find((w) => w.id === id);
        if (target && canSyncFirestore && user && !id.startsWith('w-')) {
          void updateDoc(doc(db, 'wardrobeItems', sanitizeDocId(id)), {
            wornCount: target.wornCount + 1,
            lastWorn: today,
            updatedAt: serverTimestamp(),
          }).catch(() => undefined);
        }
        return {
          ...prev,
          wardrobe: prev.wardrobe.map((w) =>
            w.id === id ? { ...w, wornCount: w.wornCount + 1, lastWorn: today } : w,
          ),
        };
      });
      notify('Wear logged', 'Updated garment utilization & sustainability stats.', 'success');
    },
    [notify, canSyncFirestore, user],
  );

  const saveOutfit = useCallback(
    (outfit: GeneratedOutfit) => {
      const stamped: GeneratedOutfit = {
        ...outfit,
        savedAt: new Date().toISOString().slice(0, 10),
      };
      setState((prev) => {
        const exists = prev.savedOutfits.some((o) => o.id === outfit.id);
        return {
          ...prev,
          savedOutfits: exists
            ? prev.savedOutfits.map((o) => (o.id === outfit.id ? stamped : o))
            : [stamped, ...prev.savedOutfits],
        };
      });
      if (canSyncFirestore && user) {
        const outfitId = sanitizeDocId(`outfit_${outfit.id}`);
        const itemIds = [outfit.fullBody, outfit.top, outfit.bottom, outfit.outerwear, outfit.shoes, outfit.accessory]
          .filter(Boolean)
          .map((i) => i!.id);
        void setDoc(doc(db, 'outfits', outfitId), {
          userId: user.uid,
          title: outfit.title.slice(0, 120),
          occasion: outfit.occasion.slice(0, 40),
          style: outfit.style.slice(0, 40),
          itemIds: itemIds.slice(0, 10),
          explanation: (outfit.explanation || '').slice(0, 800),
          score: Math.max(0, Math.min(100, Number(outfit.rubric.total) || 80)),
          createdAt: serverTimestamp(),
        }).catch(() => undefined);
      }
      notify('Look saved', `"${outfit.title}" added to your saved lookbook.`, 'success');
    },
    [notify, canSyncFirestore, user],
  );

  const setTodayOutfit = useCallback(
    (outfit: GeneratedOutfit) => {
      const stamped: GeneratedOutfit = {
        ...outfit,
        savedAt: new Date().toISOString().slice(0, 10),
      };
      const itemIds = new Set(
        [outfit.fullBody, outfit.top, outfit.bottom, outfit.outerwear, outfit.shoes, outfit.accessory]
          .filter(Boolean)
          .map((i) => i!.id),
      );
      const today = new Date().toISOString().slice(0, 10);
      setState((prev) => {
        const exists = prev.savedOutfits.some((o) => o.id === outfit.id);
        return {
          ...prev,
          savedOutfits: exists ? prev.savedOutfits : [stamped, ...prev.savedOutfits],
          todayOutfitId: outfit.id,
          wardrobe: prev.wardrobe.map((w) =>
            itemIds.has(w.id) ? { ...w, wornCount: w.wornCount + 1, lastWorn: today } : w,
          ),
        };
      });
      notify('Set as Today’s Look', `"${outfit.title}" pinned to your Dashboard.`, 'success');
    },
    [notify],
  );

  const openStyleLabWithPreset = useCallback((preset: StyleLabPreset) => {
    setStyleLabPreset(preset);
    setView('style-lab');
  }, [setView]);

  const clearStyleLabPreset = useCallback(() => setStyleLabPreset(null), []);

  const openTryOnWithOutfit = useCallback((outfit: GeneratedOutfit) => {
    setTryOnOutfit(outfit);
    setView('try-on');
  }, [setView]);

  const openThriftWithFilter = useCallback((queryText: string) => {
    setThriftSearchPreset(queryText);
    setView('thrift');
  }, [setView]);

  const toggleWishlist = useCallback(
    (id: string) => {
      setState((prev) => {
        const has = prev.wishlistIds.includes(id);
        const nextIds = has ? prev.wishlistIds.filter((x) => x !== id) : [...prev.wishlistIds, id];
        if (canSyncFirestore && user) {
          void setDoc(doc(db, 'wishlists', user.uid), {
            userId: user.uid,
            itemIds: nextIds.slice(0, 100),
            updatedAt: serverTimestamp(),
          }).catch(() => undefined);
        }
        return { ...prev, wishlistIds: nextIds };
      });
    },
    [canSyncFirestore, user],
  );

  const addToCart = useCallback(
    (product: ThriftProduct) => {
      setState((prev) => {
        const existing = prev.cart.find((c) => c.product.id === product.id);
        return {
          ...prev,
          cart: existing
            ? prev.cart.map((c) =>
                c.product.id === product.id ? { ...c, quantity: c.quantity + 1 } : c,
              )
            : [...prev.cart, { product, quantity: 1 }],
        };
      });
      notify('Added to bag', `${product.name} · ₹${product.price.toLocaleString('en-IN')}`, 'success');
    },
    [notify],
  );

  const updateCartQty = useCallback((productId: string, delta: number) => {
    setState((prev) => ({
      ...prev,
      cart: prev.cart
        .map((c) => (c.product.id === productId ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0),
    }));
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setState((prev) => ({
      ...prev,
      cart: prev.cart.filter((c) => c.product.id !== productId),
    }));
  }, []);

  const completeThriftCheckout = useCallback(
    (
      checkoutInput:
        | string
        | {
            deliveryAddress: string;
            customerName?: string;
            customerPhone?: string;
            postalCode?: string;
            paymentMethod?: PaymentMethodType;
          },
    ): ThriftOrder => {
      const normalized =
        typeof checkoutInput === 'string'
          ? {
              deliveryAddress: checkoutInput,
              paymentMethod: 'Cash on Delivery' as PaymentMethodType,
            }
          : checkoutInput;
      const paymentMethod: PaymentMethodType =
        normalized.paymentMethod || 'Cash on Delivery';
      const total = state.cart.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
      const orderId = `RW-${Math.floor(10000 + Math.random() * 89999)}`;
      const receiptNumber = `RCPT-${Date.now().toString(36).toUpperCase().slice(-6)}`;
      const order: ThriftOrder = {
        id: orderId,
        receiptNumber,
        items: state.cart,
        total,
        createdAt: new Date().toISOString().slice(0, 10),
        deliveryAddress: normalized.deliveryAddress,
        customerName: normalized.customerName?.trim() || state.profile.name,
        customerPhone: normalized.customerPhone?.trim() || '',
        postalCode: normalized.postalCode?.trim() || '',
        paymentMethod,
        isSimulated: true,
      };
      setState((prev) => ({
        ...prev,
        orders: [order, ...prev.orders],
        cart: [],
      }));

      if (canSyncFirestore && user) {
        const docId = sanitizeDocId(orderId);
        const safeAddress = (normalized.deliveryAddress.trim() || 'Bengaluru Local Delivery').slice(0, 240);
        void setDoc(doc(db, 'orders', docId), {
          buyerId: user.uid,
          sellerId: 'local_marketplace_hub',
          itemTitles: state.cart.map((c) => c.product.name.slice(0, 80)).slice(0, 20),
          totalAmount: Math.max(0, Math.min(5000000, Number(total) || 0)),
          deliveryAddress: safeAddress,
          paymentMode: paymentMethod,
          status: 'Pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch((err) => {
          try {
            handleFirestoreError(err, OperationType.CREATE, `orders/${docId}`);
          } catch {
            // logged
          }
        });
      }

      notify(
        paymentMethod === 'Cash on Delivery'
          ? 'Cash on Delivery Order Confirmed'
          : 'Simulated Demo Order Confirmed',
        `Receipt ${receiptNumber} saved for ₹${total.toLocaleString('en-IN')} (no real online charge).`,
        'success',
      );
      return order;
    },
    [state.cart, state.profile.name, notify, canSyncFirestore, user],
  );

  const exportWorkspaceData = useCallback((): string => {
    return serializeWorkspaceExport({
      profile: state.profile,
      fitProfile: state.fitProfile,
      wardrobe: state.wardrobe,
      savedOutfits: state.savedOutfits,
      todayOutfitId: state.todayOutfitId,
      thriftProducts: state.thriftProducts,
      wishlistIds: state.wishlistIds,
      cart: state.cart,
      orders: state.orders,
      rentalProducts: state.rentalProducts,
      bookings: state.bookings,
      sellerListings: state.sellerListings,
      customerOffers: state.customerOffers,
      socialPosts: state.socialPosts,
      plannedEntries: state.plannedEntries,
      registeredStores: state.registeredStores,
      commissionRate: state.commissionRate,
    });
  }, [state]);

  const importWorkspaceData = useCallback(
    (rawJson: string): { ok: boolean; message: string } => {
      const parsed = parseAndValidateWorkspaceImport(rawJson);
      if (!parsed.ok || !parsed.data) {
        notify('Import Failed', parsed.error || 'Invalid backup file.', 'warning');
        return { ok: false, message: parsed.error || 'Invalid backup file.' };
      }
      const d = parsed.data;
      setState((prev) => ({
        ...prev,
        ...(d.profile ? { profile: { ...prev.profile, ...d.profile } } : {}),
        ...(d.fitProfile ? { fitProfile: { ...DEFAULT_FIT_PROFILE, ...d.fitProfile } } : {}),
        ...(d.wardrobe && d.wardrobe.length > 0 ? { wardrobe: d.wardrobe } : {}),
        ...(d.thriftProducts && d.thriftProducts.length > 0
          ? { thriftProducts: hydrateThriftCoords(d.thriftProducts) }
          : {}),
        ...(d.sellerListings ? { sellerListings: d.sellerListings } : {}),
        ...(d.orders ? { orders: d.orders } : {}),
        ...(d.bookings ? { bookings: d.bookings } : {}),
        ...(d.wishlistIds ? { wishlistIds: d.wishlistIds } : {}),
        ...(d.savedOutfits ? { savedOutfits: d.savedOutfits } : {}),
        ...(d.registeredStores ? { registeredStores: d.registeredStores } : {}),
      }));
      const summary = parsed.summary;
      const msg = `Restored ${summary?.wardrobeCount ?? 0} wardrobe items, ${summary?.thriftCount ?? 0} marketplace items, ${summary?.listingsCount ?? 0} listings & ${summary?.ordersCount ?? 0} orders into IndexedDB.`;
      notify('Workspace Imported', msg, 'success');
      return { ok: true, message: msg };
    },
    [notify],
  );

  const createRentalBooking = useCallback(
    (bookingInput: Omit<RentalBooking, 'id' | 'createdAt' | 'stage' | 'isSimulated'>): RentalBooking => {
      const bookingId = `RB-${Math.floor(3000 + Math.random() * 6999)}`;
      const booking: RentalBooking = {
        ...bookingInput,
        id: bookingId,
        stage: 'Booked',
        createdAt: new Date().toISOString().slice(0, 10),
        isSimulated: true,
      };
      setState((prev) => ({
        ...prev,
        bookings: [booking, ...prev.bookings],
        rentalProducts: prev.rentalProducts.map((rp) =>
          rp.id === booking.productId
            ? {
                ...rp,
                bookedRanges: [
                  ...rp.bookedRanges,
                  { start: booking.pickupDate, end: booking.returnDate },
                ],
              }
            : rp,
        ),
      }));

      if (canSyncFirestore && user) {
        const rentalDocId = sanitizeDocId(bookingId);
        const rentalRef = doc(db, 'rentals', rentalDocId);
        void runTransaction(db, async (tx) => {
          const existingSnap = await tx.get(rentalRef);
          if (existingSnap.exists()) {
            throw new Error('Reservation ID already exists.');
          }
          tx.set(rentalRef, {
            renterId: user.uid,
            sellerId: 'chickpet_rental_partner',
            productId: sanitizeDocId(booking.productId),
            productName: booking.productName.slice(0, 120),
            size: booking.size.slice(0, 24),
            pickupDate: booking.pickupDate.slice(0, 20),
            returnDate: booking.returnDate.slice(0, 20),
            days: Math.max(1, Math.min(30, booking.days)),
            rentalFee: booking.rentalFee,
            deposit: booking.deposit,
            totalPayable: booking.totalPayable,
            stage: 'Booked',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }).catch((err) => {
          try {
            handleFirestoreError(err, OperationType.CREATE, `rentals/${rentalDocId}`);
          } catch {
            // logged
          }
        });
      }

      notify(
        canSyncFirestore ? 'Rental Reserved in Cloud' : 'Rental Reservation Recorded',
        `${booking.productName} reserved (${booking.days} days).`,
        'success',
      );
      return booking;
    },
    [notify, canSyncFirestore, user],
  );

  const advanceBookingStage = useCallback(
    (bookingId: string) => {
      setState((prev) => ({
        ...prev,
        bookings: prev.bookings.map((b) => {
          if (b.id !== bookingId) return b;
          const idx = TRACKING_ORDER.indexOf(b.stage);
          const next = TRACKING_ORDER[Math.min(TRACKING_ORDER.length - 1, idx + 1)];
          return { ...b, stage: next };
        }),
      }));
      notify('Rental status advanced', 'Tracking timeline updated.');
    },
    [notify],
  );

  const cancelRentalBooking = useCallback(
    (bookingId: string) => {
      const target = state.bookings.find((b) => b.id === bookingId);
      setState((prev) => ({
        ...prev,
        bookings: prev.bookings.filter((b) => b.id !== bookingId),
        rentalProducts: target
          ? prev.rentalProducts.map((rp) =>
              rp.id === target.productId
                ? {
                    ...rp,
                    bookedRanges: rp.bookedRanges.filter(
                      (r) => !(r.start === target.pickupDate && r.end === target.returnDate),
                    ),
                  }
                : rp,
            )
          : prev.rentalProducts,
      }));
      notify(
        'Rental Cancelled',
        target
          ? `Reservation ${bookingId} cancelled. Deposit of ₹${target.deposit.toLocaleString('en-IN')} released.`
          : 'Reservation cancelled.',
        'default',
      );
    },
    [state.bookings, notify],
  );

  const openSellWithWardrobeItem = useCallback(
    (item: WardrobeItem) => {
      setSellPrefillItem(item);
      setView('sell');
      notify('Ready to List', `Pre-filled "${item.name}" from your Digital Wardrobe.`, 'success');
    },
    [setView, notify],
  );

  const clearSellPrefill = useCallback(() => {
    setSellPrefillItem(null);
  }, []);

  const addSellerListing = useCallback(
    (listingInput: Omit<SellerListing, 'id' | 'views' | 'createdAt' | 'status'>) => {
      const id = `sl_${Date.now()}`;
      const coords =
        typeof listingInput.lat === 'number' && typeof listingInput.lng === 'number'
          ? { lat: listingInput.lat, lng: listingInput.lng }
          : resolveAreaCoordinates(listingInput.pickupLocation, state.sellerListings.length + 1);

      const newListing: SellerListing = {
        ...listingInput,
        lat: coords.lat,
        lng: coords.lng,
        id,
        status: 'Active',
        views: 1,
        createdAt: new Date().toISOString().slice(0, 10),
      };

      const newThrift: ThriftProduct | null =
        listingInput.listingType === 'Sale' || listingInput.listingType === 'Sale & Rent'
          ? {
              id: `t-user-${id}`,
              name: listingInput.name,
              brand: listingInput.brand || 'Independent Closet',
              category: listingInput.category,
              size: listingInput.size,
              condition: listingInput.condition,
              price: listingInput.salePrice,
              originalPrice: listingInput.originalPrice,
              seller: `${state.profile.name} (Community Seller)`,
              location: listingInput.pickupLocation,
              lat: coords.lat,
              lng: coords.lng,
              chestCm: listingInput.chestCm,
              waistCm: listingInput.waistCm,
              shoulderCm: listingInput.shoulderCm,
              lengthCm: listingInput.lengthCm,
              color: 'Obsidian',
              image: listingInput.image,
              gallery: listingInput.gallery && listingInput.gallery.length > 0 ? listingInput.gallery : [listingInput.image],
              description: listingInput.description,
              userListed: true,
            }
          : null;

      const newRental: RentalProduct | null =
        (listingInput.listingType === 'Rent' || listingInput.listingType === 'Sale & Rent') &&
        listingInput.rentalPricePerDay
          ? {
              id: `r-user-${id}`,
              name: listingInput.name,
              brand: listingInput.brand || 'Independent Closet',
              category: listingInput.category,
              occasion: 'Parties',
              sizes: [listingInput.size],
              pricePerDay: listingInput.rentalPricePerDay,
              deposit: Math.max(500, listingInput.rentalPricePerDay * 3),
              retailValue: listingInput.originalPrice,
              owner: `${state.profile.name} (Community Lender)`,
              location: listingInput.pickupLocation,
              image: listingInput.image,
              gallery: listingInput.gallery && listingInput.gallery.length > 0 ? listingInput.gallery : [listingInput.image],
              description: listingInput.description,
              bookedRanges: [],
              userListed: true,
            }
          : null;

      setState((prev) => ({
        ...prev,
        sellerListings: [newListing, ...prev.sellerListings],
        thriftProducts: newThrift ? [newThrift, ...prev.thriftProducts] : prev.thriftProducts,
        rentalProducts: newRental ? [newRental, ...prev.rentalProducts] : prev.rentalProducts,
      }));

      if (canSyncFirestore && user) {
        const listingDocId = sanitizeDocId(id);
        const safeImg = listingInput.image.startsWith('data:') ? '' : listingInput.image.slice(0, 1200);
        void setDoc(doc(db, 'marketplaceListings', listingDocId), {
          sellerId: user.uid,
          sellerName: (user.displayName || state.profile.name || 'Seller').slice(0, 80),
          name: listingInput.name.slice(0, 120),
          brand: (listingInput.brand || 'Independent Closet').slice(0, 64),
          category: listingInput.category.slice(0, 48),
          condition: listingInput.condition.slice(0, 48),
          size: listingInput.size.slice(0, 24),
          listingType: listingInput.listingType,
          originalPrice: Number(listingInput.originalPrice || 0),
          salePrice: Number(listingInput.salePrice || 0),
          rentalPricePerDay: Number(listingInput.rentalPricePerDay || 0),
          deposit: Number(listingInput.rentalPricePerDay ? Math.max(500, listingInput.rentalPricePerDay * 3) : 0),
          description: (listingInput.description || '').slice(0, 1200),
          pickupLocation: listingInput.pickupLocation.slice(0, 160),
          image: safeImg,
          status: 'Active',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch((err) => {
          try {
            handleFirestoreError(err, OperationType.CREATE, `marketplaceListings/${listingDocId}`);
          } catch {
            // logged
          }
        });
      }

      notify(
        'Listing Published Live',
        canSyncFirestore
          ? `${listingInput.name} saved to Firestore marketplace.`
          : `${listingInput.name} is now visible in your local marketplace.`,
        'success',
      );
    },
    [state.profile.name, notify, canSyncFirestore, user],
  );

  const updateSellerListing = useCallback(
    (id: string, patch: Partial<SellerListing>) => {
      setState((prev) => ({
        ...prev,
        sellerListings: prev.sellerListings.map((l) => (l.id === id ? { ...l, ...patch } : l)),
        thriftProducts: prev.thriftProducts.map((t) =>
          t.id === `t-user-${id}`
            ? {
                ...t,
                ...(patch.name !== undefined ? { name: patch.name } : {}),
                ...(patch.salePrice !== undefined ? { price: patch.salePrice } : {}),
                ...(patch.description !== undefined ? { description: patch.description } : {}),
                ...(patch.size !== undefined ? { size: patch.size } : {}),
              }
            : t,
        ),
        rentalProducts: prev.rentalProducts.map((r) =>
          r.id === `r-user-${id}`
            ? {
                ...r,
                ...(patch.name !== undefined ? { name: patch.name } : {}),
                ...(patch.rentalPricePerDay !== undefined ? { pricePerDay: patch.rentalPricePerDay } : {}),
                ...(patch.description !== undefined ? { description: patch.description } : {}),
              }
            : r,
        ),
      }));

      if (canSyncFirestore && user) {
        const updatePayload: Record<string, unknown> = { updatedAt: serverTimestamp() };
        if (patch.name !== undefined) updatePayload.name = patch.name.slice(0, 120);
        if (patch.salePrice !== undefined) updatePayload.salePrice = Number(patch.salePrice);
        if (patch.rentalPricePerDay !== undefined) updatePayload.rentalPricePerDay = Number(patch.rentalPricePerDay);
        if (patch.description !== undefined) updatePayload.description = patch.description.slice(0, 1200);
        if (patch.status !== undefined) updatePayload.status = patch.status;
        void updateDoc(doc(db, 'marketplaceListings', sanitizeDocId(id)), updatePayload).catch(() => undefined);
      }

      if (patch.status) {
        notify('Listing Status Updated', `Listing marked as ${patch.status}.`, 'success');
      } else {
        notify('Listing Updated', 'Changes saved across marketplace.', 'success');
      }
    },
    [canSyncFirestore, user, notify],
  );

  const deleteSellerListing = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        sellerListings: prev.sellerListings.filter((l) => l.id !== id),
        thriftProducts: prev.thriftProducts.filter((t) => t.id !== `t-user-${id}`),
        rentalProducts: prev.rentalProducts.filter((r) => r.id !== `r-user-${id}`),
      }));
      if (canSyncFirestore && user) {
        void deleteDoc(doc(db, 'marketplaceListings', sanitizeDocId(id))).catch(() => undefined);
      }
      notify('Listing removed', 'Removed from your closet store and marketplace.');
    },
    [notify, canSyncFirestore, user],
  );

  const registerStore = useCallback(
    async (storeInput: Omit<RegisteredStore, 'id' | 'ownerId' | 'verified'>): Promise<boolean> => {
      const storeId = sanitizeDocId(`store_${Date.now()}`);
      const newStore: RegisteredStore = {
        ...storeInput,
        id: storeId,
        ownerId: user?.uid || 'local_owner',
        verified: false,
      };
      setState((prev) => ({ ...prev, registeredStores: [newStore, ...prev.registeredStores] }));

      if (canSyncFirestore && user) {
        try {
          await setDoc(doc(db, 'stores', storeId), {
            ownerId: user.uid,
            name: storeInput.name.slice(0, 120),
            storeType: storeInput.storeType.slice(0, 48),
            address: storeInput.address.slice(0, 240),
            city: storeInput.city.slice(0, 64),
            lat: Number(storeInput.lat),
            lng: Number(storeInput.lng),
            googlePlaceId: (storeInput.googlePlaceId || '').slice(0, 200),
            verified: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          notify('Store Registered in Firestore', `${storeInput.name} submitted for admin verification.`, 'success');
          return true;
        } catch (err) {
          try {
            handleFirestoreError(err, OperationType.CREATE, `stores/${storeId}`);
          } catch {
            // logged
          }
          notify('Saved locally', 'Sign in with a verified Google account to publish stores to Firestore.', 'warning');
          return false;
        }
      }
      notify('Store Draft Saved Locally', 'Sign in with Google to submit your store to Firestore.', 'warning');
      return true;
    },
    [canSyncFirestore, user, notify],
  );

  const reportListing = useCallback(
    async (targetListingId: string, reason: string) => {
      if (canSyncFirestore && user) {
        const reportId = sanitizeDocId(`rep_${Date.now()}`);
        try {
          await setDoc(doc(db, 'reports', reportId), {
            reporterId: user.uid,
            targetListingId: sanitizeDocId(targetListingId),
            reason: reason.slice(0, 400),
            status: 'Open',
            createdAt: serverTimestamp(),
          });
          notify('Listing Report Submitted', 'Our moderation team has logged your report in Firestore.', 'success');
          return;
        } catch (err) {
          try {
            handleFirestoreError(err, OperationType.CREATE, `reports/${reportId}`);
          } catch {
            // logged
          }
        }
      }
      notify('Report Noted', 'Sign in with Google to submit live moderation reports to Firestore.', 'warning');
    },
    [canSyncFirestore, user, notify],
  );

  const respondToOffer = useCallback(
    (offerId: string, action: 'Accepted' | 'Declined') => {
      setState((prev) => ({
        ...prev,
        customerOffers: prev.customerOffers.map((o) =>
          o.id === offerId ? { ...o, status: action } : o,
        ),
      }));
      notify(`Offer ${action}`, 'Transaction status updated.', action === 'Accepted' ? 'success' : 'default');
    },
    [notify],
  );

  const toggleLikePost = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      socialPosts: prev.socialPosts.map((p) =>
        p.id === id
          ? { ...p, liked: !p.liked, likes: p.liked ? p.likes - 1 : p.likes + 1 }
          : p,
      ),
    }));
  }, []);

  const toggleSavePost = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      socialPosts: prev.socialPosts.map((p) => (p.id === id ? { ...p, saved: !p.saved } : p)),
    }));
  }, []);

  const addPlannedEntry = useCallback(
    (entry: Omit<PlannedOutfitEntry, 'id'>) => {
      const id = sanitizeDocId(`plan_${Date.now()}`);
      setState((prev) => ({
        ...prev,
        plannedEntries: [{ ...entry, id }, ...prev.plannedEntries],
      }));
      if (canSyncFirestore && user) {
        void setDoc(doc(db, 'plannedOutfits', id), {
          userId: user.uid,
          date: entry.date.slice(0, 20),
          eventTitle: entry.eventTitle.slice(0, 120),
          occasion: entry.occasion.slice(0, 40),
          outfitId: entry.outfitId.slice(0, 128),
          worn: Boolean(entry.worn),
          createdAt: serverTimestamp(),
        }).catch(() => undefined);
      }
      notify('Outfit scheduled', `${entry.eventTitle} added to your fashion calendar.`, 'success');
    },
    [notify, canSyncFirestore, user],
  );

  const togglePlannedWorn = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      plannedEntries: prev.plannedEntries.map((e) =>
        e.id === id ? { ...e, worn: !e.worn } : e,
      ),
    }));
  }, []);

  const removePlannedEntry = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        plannedEntries: prev.plannedEntries.filter((e) => e.id !== id),
      }));
      if (canSyncFirestore && user) {
        void deleteDoc(doc(db, 'plannedOutfits', sanitizeDocId(id))).catch(() => undefined);
      }
    },
    [canSyncFirestore, user],
  );

  const setCommissionRate = useCallback((rate: number) => {
    setState((prev) => ({ ...prev, commissionRate: rate }));
  }, []);

  const startInvestorDemo = useCallback(() => {
    setDemoModeActive(true);
    setDemoStep(0);
    setView('landing');
    notify('Experience ReWear AI', '13-step interactive startup demonstration started.');
  }, [notify, setView]);

  const stopInvestorDemo = useCallback(() => {
    setDemoModeActive(false);
  }, []);

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    void idbClearWorkspace();
    setState(createInitialPersistedState());
    setRole(isAdmin ? 'Administrator' : 'Customer');
    setDemoModeActive(false);
    setDemoStep(0);
    notify('Demo Reset Complete', 'All IndexedDB wardrobe, marketplace, booking, and earnings data restored.', 'success');
  }, [notify, isAdmin]);

  // Ensure initial profile existence check doesn't throw unhandled errors
  useEffect(() => {
    if (canSyncFirestore && user) {
      void getDoc(doc(db, 'users', user.uid)).catch(() => undefined);
    }
  }, [canSyncFirestore, user]);

  const visibleWardrobe = useMemo(
    () => (demoDataEnabled ? state.wardrobe : state.wardrobe.filter((w) => !w.isDemo)),
    [state.wardrobe, demoDataEnabled],
  );

  const visibleThrift = useMemo(
    () => (demoDataEnabled ? state.thriftProducts : state.thriftProducts.filter((t) => !t.isDemo)),
    [state.thriftProducts, demoDataEnabled],
  );

  const visibleRentals = useMemo(
    () => (demoDataEnabled ? state.rentalProducts : state.rentalProducts.filter((r) => !r.isDemo)),
    [state.rentalProducts, demoDataEnabled],
  );

  const todayOutfit = useMemo(() => {
    return (
      state.savedOutfits.find((o) => o.id === state.todayOutfitId) ||
      state.savedOutfits[0]
    );
  }, [state.savedOutfits, state.todayOutfitId]);

  const value: ReWearContextValue = {
    view,
    setView,
    role,
    setRole,
    geminiConfigured,
    geminiModel,
    theme,
    toggleTheme,
    liveWeather,
    refreshWeather,
    demoDataEnabled,
    setDemoDataEnabled,
    cloudSynced,
    profile: state.profile,
    updateProfile,
    fitProfile: state.fitProfile,
    updateFitProfile,
    onboardingOpen,
    setOnboardingOpen,
    wardrobe: visibleWardrobe,
    addWardrobeItem,
    updateWardrobeItem,
    deleteWardrobeItem,
    toggleWardrobeFavorite,
    markItemWorn,
    savedOutfits: state.savedOutfits,
    todayOutfit,
    saveOutfit,
    setTodayOutfit,
    styleLabPreset,
    openStyleLabWithPreset,
    clearStyleLabPreset,
    tryOnOutfit,
    openTryOnWithOutfit,
    thriftProducts: visibleThrift,
    thriftSearchPreset,
    openThriftWithFilter,
    wishlistIds: state.wishlistIds,
    toggleWishlist,
    cart: state.cart,
    cartOpen,
    setCartOpen,
    addToCart,
    updateCartQty,
    removeFromCart,
    orders: state.orders,
    completeThriftCheckout,
    indexedDbReady,
    exportWorkspaceData,
    importWorkspaceData,
    rentalProducts: visibleRentals,
    bookings: state.bookings,
    createRentalBooking,
    advanceBookingStage,
    cancelRentalBooking,
    sellerListings: state.sellerListings,
    sellPrefillItem,
    openSellWithWardrobeItem,
    clearSellPrefill,
    addSellerListing,
    updateSellerListing,
    deleteSellerListing,
    customerOffers: state.customerOffers,
    respondToOffer,
    registeredStores: state.registeredStores,
    registerStore,
    reportListing,
    socialPosts: state.socialPosts,
    toggleLikePost,
    toggleSavePost,
    plannedEntries: state.plannedEntries,
    addPlannedEntry,
    togglePlannedWorn,
    removePlannedEntry,
    commissionRate: state.commissionRate,
    setCommissionRate,
    demoModeActive,
    demoStep,
    startInvestorDemo,
    stopInvestorDemo,
    setDemoStep,
    toasts,
    notify,
    dismissToast,
    resetDemoData,
  };

  return <ReWearContext.Provider value={value}>{children}</ReWearContext.Provider>;
};

export function useReWear() {
  const ctx = useContext(ReWearContext);
  if (!ctx) throw new Error('useReWear must be used inside ReWearProvider');
  return ctx;
}
