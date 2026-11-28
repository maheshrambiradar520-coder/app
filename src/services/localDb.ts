import {
  CartItem,
  CustomerOffer,
  PlannedOutfitEntry,
  RegisteredStore,
  RentalBooking,
  RentalProduct,
  SavedOutfit,
  SellerListing,
  SocialPost,
  ThriftOrder,
  ThriftProduct,
  UserProfile,
  WardrobeItem,
} from '../types/rewear';
import { PersonalFitProfile } from './fitEngine';

export interface WorkspaceBackupPayload {
  schemaVersion: number;
  exportedAt: string;
  app: 'ReWear AI Keyless';
  data: {
    profile?: UserProfile;
    fitProfile?: PersonalFitProfile;
    wardrobe?: WardrobeItem[];
    savedOutfits?: SavedOutfit[];
    todayOutfitId?: string;
    thriftProducts?: ThriftProduct[];
    wishlistIds?: string[];
    cart?: CartItem[];
    orders?: ThriftOrder[];
    rentalProducts?: RentalProduct[];
    bookings?: RentalBooking[];
    sellerListings?: SellerListing[];
    customerOffers?: CustomerOffer[];
    socialPosts?: SocialPost[];
    plannedEntries?: PlannedOutfitEntry[];
    registeredStores?: RegisteredStore[];
    commissionRate?: number;
  };
}

const DB_NAME = 'rewear_keyless_db_v1';
const STORE_NAME = 'workspace';
const SNAPSHOT_KEY = 'primary_snapshot';

function isIndexedDbAvailable(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = window.indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
  });
}

export async function idbLoadWorkspace<T>(): Promise<T | null> {
  if (!isIndexedDbAvailable()) return null;
  try {
    const db = await openDb();
    return await new Promise<T | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const getReq = store.get(SNAPSHOT_KEY);
      getReq.onsuccess = () => resolve((getReq.result as T) ?? null);
      getReq.onerror = () => reject(getReq.error);
      tx.oncomplete = () => db.close();
    });
  } catch {
    return null;
  }
}

export async function idbSaveWorkspace<T>(snapshot: T): Promise<boolean> {
  if (!isIndexedDbAvailable()) return false;
  try {
    const db = await openDb();
    return await new Promise<boolean>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(snapshot, SNAPSHOT_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    return false;
  }
}

export async function idbClearWorkspace(): Promise<boolean> {
  if (!isIndexedDbAvailable()) return false;
  try {
    const db = await openDb();
    return await new Promise<boolean>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(SNAPSHOT_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    return false;
  }
}

/**
 * Validates that an image URL or data URL is safe (no javascript:, vbscript:, or SVG/HTML injection).
 */
export function isSafeMediaUrl(url: unknown): boolean {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 5_000_000) return false;
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) return true;
  if (/^data:image\/(png|jpeg|jpg|webp|gif|avif);base64,[A-Za-z0-9+/=\s]+$/i.test(trimmed)) {
    return true;
  }
  return false;
}

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function stripUnsafeKeys<T>(input: T, depth = 0): T {
  if (depth > 8 || input === null || typeof input !== 'object') return input;
  if (Array.isArray(input)) {
    return input.slice(0, 400).map((item) => stripUnsafeKeys(item, depth + 1)) as unknown as T;
  }
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
    if (FORBIDDEN_KEYS.has(k)) continue;
    clean[k] = stripUnsafeKeys(v, depth + 1);
  }
  return clean as T;
}

function sanitizeImageField<T extends { image?: unknown; gallery?: unknown }>(item: T): T {
  const next = { ...item };
  if ('image' in next && !isSafeMediaUrl(next.image)) {
    next.image = '';
  }
  if (Array.isArray(next.gallery)) {
    next.gallery = next.gallery.filter((g) => isSafeMediaUrl(g)).slice(0, 8);
  }
  return next;
}

export function serializeWorkspaceExport(data: WorkspaceBackupPayload['data']): string {
  const payload: WorkspaceBackupPayload = {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    app: 'ReWear AI Keyless',
    data,
  };
  return JSON.stringify(payload, null, 2);
}

export interface ImportValidationResult {
  ok: boolean;
  data?: WorkspaceBackupPayload['data'];
  summary?: {
    wardrobeCount: number;
    thriftCount: number;
    listingsCount: number;
    ordersCount: number;
  };
  error?: string;
}

/**
 * Strictly validates and sanitizes an imported JSON backup before writing to IndexedDB / React state.
 */
export function parseAndValidateWorkspaceImport(rawJson: string): ImportValidationResult {
  if (typeof rawJson !== 'string' || !rawJson.trim()) {
    return { ok: false, error: 'Import file is empty.' };
  }
  if (rawJson.length > 25_000_000) {
    return { ok: false, error: 'Import file exceeds the 25 MB safety limit.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'Invalid JSON syntax. Please select a valid ReWear backup file.' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'Backup payload must be a JSON object.' };
  }

  const sanitizedRoot = stripUnsafeKeys(parsed as Record<string, unknown>);
  const rawData =
    sanitizedRoot.data && typeof sanitizedRoot.data === 'object' && !Array.isArray(sanitizedRoot.data)
      ? (sanitizedRoot.data as Record<string, unknown>)
      : sanitizedRoot;

  const validated: WorkspaceBackupPayload['data'] = {};

  if (Array.isArray(rawData.wardrobe)) {
    validated.wardrobe = rawData.wardrobe
      .filter((w): w is WardrobeItem => Boolean(w && typeof w === 'object' && typeof (w as WardrobeItem).id === 'string' && typeof (w as WardrobeItem).name === 'string'))
      .map((w) => sanitizeImageField(w));
  }

  if (Array.isArray(rawData.thriftProducts)) {
    validated.thriftProducts = rawData.thriftProducts
      .filter((t): t is ThriftProduct => Boolean(t && typeof t === 'object' && typeof (t as ThriftProduct).id === 'string' && typeof (t as ThriftProduct).name === 'string' && Number.isFinite(Number((t as ThriftProduct).price))))
      .map((t) => sanitizeImageField({ ...t, price: Math.max(1, Number(t.price)) }));
  }

  if (Array.isArray(rawData.sellerListings)) {
    validated.sellerListings = rawData.sellerListings
      .filter((l): l is SellerListing => Boolean(l && typeof l === 'object' && typeof (l as SellerListing).id === 'string' && typeof (l as SellerListing).name === 'string'))
      .map((l) => sanitizeImageField(l));
  }

  if (Array.isArray(rawData.orders)) {
    validated.orders = rawData.orders.filter(
      (o): o is ThriftOrder => Boolean(o && typeof o === 'object' && typeof (o as ThriftOrder).id === 'string'),
    );
  }

  if (Array.isArray(rawData.bookings)) {
    validated.bookings = rawData.bookings.filter(
      (b): b is RentalBooking => Boolean(b && typeof b === 'object' && typeof (b as RentalBooking).id === 'string'),
    );
  }

  if (Array.isArray(rawData.wishlistIds)) {
    validated.wishlistIds = rawData.wishlistIds.filter((id): id is string => typeof id === 'string');
  }

  if (Array.isArray(rawData.savedOutfits)) {
    validated.savedOutfits = rawData.savedOutfits.filter(
      (o): o is SavedOutfit => Boolean(o && typeof o === 'object' && typeof (o as SavedOutfit).id === 'string'),
    );
  }

  if (Array.isArray(rawData.registeredStores)) {
    validated.registeredStores = rawData.registeredStores.filter(
      (s): s is RegisteredStore => Boolean(s && typeof s === 'object' && typeof (s as RegisteredStore).id === 'string'),
    );
  }

  if (rawData.profile && typeof rawData.profile === 'object' && !Array.isArray(rawData.profile)) {
    validated.profile = rawData.profile as UserProfile;
  }

  if (rawData.fitProfile && typeof rawData.fitProfile === 'object' && !Array.isArray(rawData.fitProfile)) {
    validated.fitProfile = rawData.fitProfile as PersonalFitProfile;
  }

  const hasAnyValidSection = Object.keys(validated).length > 0;
  if (!hasAnyValidSection) {
    return {
      ok: false,
      error: 'No recognized ReWear wardrobe, listing, order, or profile records were found in this file.',
    };
  }

  return {
    ok: true,
    data: validated,
    summary: {
      wardrobeCount: validated.wardrobe?.length ?? 0,
      thriftCount: validated.thriftProducts?.length ?? 0,
      listingsCount: validated.sellerListings?.length ?? 0,
      ordersCount: validated.orders?.length ?? 0,
    },
  };
}
