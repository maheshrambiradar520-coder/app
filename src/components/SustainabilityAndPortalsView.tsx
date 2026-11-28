import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  Award,
  Check,
  CheckCircle2,
  Crown,
  Download,
  Leaf,
  LogIn,
  LogOut,
  MapPin,
  RotateCcw,
  Shield,
  Store,
  Trash2,
  Upload,
  Users,
  AlertTriangle,
} from 'lucide-react';
import { useReWear } from '../context/ReWearContext';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types/rewear';
import { PARTNER_SHOPS } from '../data/demoData';
import { calculateSustainabilityMetrics } from '../services/fashionEngine';
import { fetchIntegrationsStatus, IntegrationServiceStatus } from '../services/geminiService';
import { FIREBASE_PROJECT_META, testConnection } from '../lib/firebase';
import { EDITORIAL_EASE } from './MotionPrimitives';

const ROLES: UserRole[] = ['Customer', 'Thrift Shop Owner', 'Rental Seller', 'Administrator'];

interface SustainabilityAndPortalsViewProps {
  initialTab?: 'sustainability' | 'portals';
}

export const SustainabilityAndPortalsView: React.FC<SustainabilityAndPortalsViewProps> = ({
  initialTab = 'sustainability',
}) => {
  const {
    wardrobe,
    thriftProducts,
    rentalProducts,
    bookings,
    orders,
    sellerListings,
    profile,
    updateProfile,
    role,
    setRole,
    commissionRate,
    setCommissionRate,
    advanceBookingStage,
    resetDemoData,
    setView,
    notify,
    registeredStores,
    registerStore,
    cloudSynced,
    indexedDbReady,
    exportWorkspaceData,
    importWorkspaceData,
  } = useReWear();

  const { user, isAdmin, setAuthModalOpen, logout, deleteAccount } = useAuth();
  const backupInputRef = useRef<HTMLInputElement>(null);

  const [tab, setTab] = useState<'sustainability' | 'portals'>(initialTab);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmDeleteAcct, setConfirmDeleteAcct] = useState(false);
  const [moderatedIds, setModeratedIds] = useState<string[]>([]);

  // Live Developer Integration Status Panel
  const [integrations, setIntegrations] = useState<IntegrationServiceStatus[]>([]);
  const [firestoreReachable, setFirestoreReachable] = useState<'checking' | 'connected' | 'offline'>('checking');

  // Store Registration Form
  const [storeName, setStoreName] = useState('');
  const [storeType, setStoreType] = useState('Thrift Shop');
  const [storeAddress, setStoreAddress] = useState('');
  const [storeCity, setStoreCity] = useState('Bengaluru');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (tab !== 'portals') return;
    fetchIntegrationsStatus().then((res) => {
      if (res?.services) setIntegrations(res.services);
    });
    testConnection().then((state) => setFirestoreReachable(state));
  }, [tab]);

  const metrics = useMemo(
    () =>
      calculateSustainabilityMetrics({
        wardrobe,
        thriftPurchases: 4 + orders.length,
        rentalsCompleted: bookings.length,
        itemsResold: sellerListings.length + 1,
        moneySavedInr: 14850 + orders.reduce((s, o) => s + o.total, 0),
      }),
    [wardrobe, orders, bookings, sellerListings],
  );

  const achievements = [
    {
      title: 'Smart Shopper',
      desc: 'Saved over ₹10,000 vs retail via Chickpet thrift & rentals',
      unlocked: metrics.moneySavedInr >= 10000,
    },
    {
      title: 'Thrift Explorer',
      desc: 'Completed 4+ curated pre-loved fashion finds',
      unlocked: metrics.thriftCount >= 4,
    },
    {
      title: 'Sustainable Stylist',
      desc: 'Logged 100+ total garment re-wears across owned closet',
      unlocked: metrics.totalRewears >= 100,
    },
    {
      title: 'Wardrobe Champion',
      desc: 'Maintained >85% wardrobe utilization rate',
      unlocked: metrics.utilizationRate >= 85,
    },
    {
      title: 'Rental Entrepreneur',
      desc: 'Published active rental listings earning passive income',
      unlocked: sellerListings.length >= 2,
    },
  ];

  const circumference = 2 * Math.PI * 52;
  const dashOffset = circumference - (metrics.utilizationRate / 100) * circumference;

  const handleRegisterStore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeName.trim() || !storeAddress.trim()) return;
    await registerStore({
      name: storeName.trim(),
      storeType,
      address: storeAddress.trim(),
      city: storeCity.trim() || 'Bengaluru',
      lat: 12.9698 + (Math.random() - 0.5) * 0.02,
      lng: 77.5772 + (Math.random() - 0.5) * 0.02,
    });
    setStoreName('');
    setStoreAddress('');
  };

  return (
    <div
      className={`min-h-screen pt-20 pb-24 lg:pb-16 transition-colors ${
        tab === 'sustainability'
          ? 'bg-[#0F2C24] text-[#F8F7F4]'
          : 'bg-[#F8F7F4] dark:bg-[#121212] text-[#111111] dark:text-[#F5F5F5]'
      }`}
    >
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header */}
        <div
          className={`flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b ${
            tab === 'sustainability'
              ? 'border-white/15'
              : 'border-[#111111]/10 dark:border-[#2E2E2E]'
          }`}
        >
          <div>
            <p
              className={`text-xs font-semibold uppercase tracking-widest ${
                tab === 'sustainability' ? 'text-[#C5A46D]' : 'text-[#176B4D] dark:text-[#C5A46D]'
              }`}
            >
              {tab === 'sustainability'
                ? 'Circular Fashion Impact Studio'
                : 'Account, Store Registration & Developer Status'}
            </p>
            <h1 className="font-editorial text-4xl sm:text-5xl font-normal tracking-tight mt-1">
              {tab === 'sustainability' ? 'Sustainability Impact' : 'Profile, Portals & Stack'}
            </h1>
          </div>

          <div
            className={`flex items-center p-1 rounded-xl shrink-0 ${
              tab === 'sustainability' ? 'bg-white/10' : 'bg-[#EFECE4] dark:bg-[#1A1A1A]'
            }`}
          >
            <button
              type="button"
              onClick={() => setTab('sustainability')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold ${
                tab === 'sustainability' ? 'bg-[#C5A46D] text-[#111111]' : 'opacity-70'
              }`}
            >
              Sustainability Studio
            </button>
            <button
              type="button"
              onClick={() => setTab('portals')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold ${
                tab === 'portals'
                  ? 'bg-[#176B4D] text-white'
                  : tab === 'sustainability'
                    ? 'text-white/80'
                    : 'opacity-70'
              }`}
            >
              Profile & Dev Status
            </button>
          </div>
        </div>

        {tab === 'sustainability' ? (
          <div className="space-y-8">
            <div className="grid lg:grid-cols-12 gap-6 items-stretch">
              <section className="lg:col-span-5 rounded-3xl bg-[#163D32] border border-white/12 p-7 flex flex-col sm:flex-row items-center gap-6">
                <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
                  <svg className="w-36 h-36 -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
                    <circle
                      cx="60"
                      cy="60"
                      r="52"
                      fill="none"
                      stroke="rgba(255,255,255,0.12)"
                      strokeWidth="10"
                    />
                    <motion.circle
                      cx="60"
                      cy="60"
                      r="52"
                      fill="none"
                      stroke="#C5A46D"
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      initial={{ strokeDashoffset: circumference }}
                      animate={{ strokeDashoffset: dashOffset }}
                      transition={{ duration: 1.0, ease: EDITORIAL_EASE }}
                    />
                  </svg>
                  <div className="absolute text-center">
                    <div className="text-3xl font-mono font-bold tabular-nums text-[#C5A46D]">
                      {metrics.utilizationRate}%
                    </div>
                    <div className="text-[10px] text-white/70">Utilized</div>
                  </div>
                </div>
                <div className="space-y-2 text-center sm:text-left">
                  <div className="inline-flex items-center gap-1.5 text-xs text-[#C5A46D] font-semibold">
                    <Leaf className="w-3.5 h-3.5" />
                    Wardrobe Utilization Score
                  </div>
                  <h2 className="font-editorial text-3xl">
                    {metrics.totalRewears} Total Garment Re-wears
                  </h2>
                  <p className="text-xs text-white/75 leading-relaxed">
                    Every repeated outfit extends garment lifespan and reduces unnecessary fast-fashion purchases.
                  </p>
                </div>
              </section>

              <section className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-4">
                {[
                  { label: 'Thrift Purchases', value: `${metrics.thriftCount}` },
                  { label: 'Clothes Rented', value: `${metrics.rentalCount}` },
                  { label: 'Items Resold / Listed', value: `${metrics.resoldCount}` },
                  {
                    label: 'Total Money Saved',
                    value: `₹${metrics.moneySavedInr.toLocaleString('en-IN')}`,
                  },
                  {
                    label: 'Illustrative CO₂e Avoided',
                    value: `${metrics.illustrativeCo2KgAvoided} kg`,
                  },
                  {
                    label: 'Illustrative Water Saved',
                    value: `${metrics.illustrativeWaterLitersSaved.toLocaleString('en-IN')} L`,
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="p-5 rounded-2xl bg-[#163D32] border border-white/10 flex flex-col justify-between"
                  >
                    <span className="text-xs text-white/70">{stat.label}</span>
                    <span className="text-2xl font-mono font-bold tabular-nums mt-2 text-white">
                      {stat.value}
                    </span>
                  </div>
                ))}
              </section>
            </div>

            <div className="p-4 rounded-xl bg-black/25 border border-white/10 text-xs text-white/75">
              <strong>Explicit Illustrative Methodology:</strong> Environmental estimates are illustrative figures calculated as <span className="font-mono">6.5 kg CO₂e</span> and <span className="font-mono">2,400 L water</span> per circular action relative to buying new fast fashion.
            </div>

            <section className="space-y-4">
              <h2 className="font-editorial text-3xl">Circular Fashion Achievements</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {achievements.map((ach, idx) => (
                  <motion.div
                    key={ach.title}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: ach.unlocked ? 1 : 0.6, y: 0 }}
                    transition={{ duration: 0.38, delay: idx * 0.06, ease: EDITORIAL_EASE }}
                    className={`p-5 rounded-2xl border space-y-2.5 ${
                      ach.unlocked
                        ? 'bg-[#163D32] border-[#C5A46D]/45'
                        : 'bg-black/20 border-white/10'
                    }`}
                  >
                    <Award className={`w-6 h-6 ${ach.unlocked ? 'text-[#C5A46D]' : 'text-white/40'}`} />
                    <h3 className="text-sm font-bold">{ach.title}</h3>
                    <p className="text-xs text-white/70 leading-relaxed">{ach.desc}</p>
                    <p className="text-[11px] font-mono text-[#C5A46D]">
                      {ach.unlocked ? 'Unlocked' : 'In Progress'}
                    </p>
                  </motion.div>
                ))}
              </div>
            </section>
          </div>
        ) : (
          /* ACCOUNT HUB, LIVE DEVELOPER INTEGRATION STATUS & ROLE PORTALS */
          <div className="space-y-7">
            {/* Row 1: Authenticated Account Card + Live Developer Integration Status Panel */}
            <div className="grid lg:grid-cols-12 gap-6">
              {/* Account Hub */}
              <section className="lg:col-span-5 bg-white dark:bg-[#1A1A1A] rounded-3xl border border-[#111111]/10 dark:border-[#2E2E2E] p-6 flex flex-col justify-between space-y-5">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#176B4D] dark:text-[#C5A46D]">
                      Firebase Authentication
                    </p>
                    {isAdmin && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#C5A46D]/25 text-[#7A5E2A] dark:text-[#C5A46D] text-[10px] font-bold">
                        Verified Admin
                      </span>
                    )}
                  </div>

                  {user ? (
                    <div className="flex items-center gap-3.5">
                      {user.photoURL ? (
                        <img
                          src={user.photoURL}
                          alt={user.displayName || 'User'}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-full object-cover border border-[#C5A46D]"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-[#176B4D] text-white flex items-center justify-center font-bold">
                          {(user.displayName || user.email || 'U')[0].toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <h2 className="font-editorial text-2xl truncate">
                          {user.displayName || 'ReWear Member'}
                        </h2>
                        <p className="text-xs opacity-65 truncate">{user.email}</p>
                        <p className="text-[11px] text-[#176B4D] dark:text-[#9BE3C6] font-semibold mt-0.5">
                          {cloudSynced ? 'Cloud Firestore sync active' : 'Email verification required for cloud sync'}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <h2 className="font-editorial text-2xl">Guest Preview Mode</h2>
                      <p className="text-xs opacity-70 leading-relaxed">
                        Sign in with Google to sync your private wardrobe, Fit Profile, wishlists, orders, rentals, and store registrations directly to Cloud Firestore.
                      </p>
                    </div>
                  )}
                </div>

                <div className="space-y-2 pt-3 border-t border-[#111111]/8 dark:border-[#2E2E2E]">
                  {user ? (
                    <>
                      <button
                        type="button"
                        onClick={() => void logout()}
                        className="w-full py-2.5 rounded-xl border border-[#111111]/15 dark:border-[#2E2E2E] text-xs font-semibold inline-flex items-center justify-center gap-2 hover:bg-black/5 dark:hover:bg-white/6"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Sign Out
                      </button>

                      {confirmDeleteAcct ? (
                        <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 space-y-2">
                          <p className="text-[11px] font-semibold text-red-700 dark:text-red-300">
                            Permanently delete your Firebase account and private Fit Profile?
                          </p>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={async () => {
                                const ok = await deleteAccount();
                                setConfirmDeleteAcct(false);
                                if (ok) notify('Account deleted', 'Your Firebase account was removed.');
                              }}
                              className="flex-1 py-1.5 rounded-lg bg-red-700 text-white text-xs font-bold"
                            >
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteAcct(false)}
                              className="px-3 py-1.5 rounded-lg border text-xs"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteAcct(true)}
                          className="w-full py-2 text-[11px] text-red-600 dark:text-red-400 hover:underline inline-flex items-center justify-center gap-1"
                        >
                          <Trash2 className="w-3 h-3" />
                          Delete Account & Private Data
                        </button>
                      )}
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setAuthModalOpen(true)}
                      className="w-full py-2.5 rounded-xl bg-[#176B4D] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#135A40]"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      Sign In with Google / Email
                    </button>
                  )}
                </div>
              </section>

              {/* Developer Integration Status Panel (ZERO secrets exposed) */}
              <section className="lg:col-span-7 bg-white dark:bg-[#1A1A1A] rounded-3xl border border-[#111111]/10 dark:border-[#2E2E2E] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#176B4D] dark:text-[#C5A46D] inline-flex items-center gap-1.5">
                      <Activity className="w-3.5 h-3.5" />
                      Developer Integration Status
                    </p>
                    <h2 className="font-editorial text-2xl mt-0.5">Live Platform Diagnostics</h2>
                  </div>
                  <span className="text-[11px] font-mono opacity-60">
                    Project: {FIREBASE_PROJECT_META.projectId}
                  </span>
                </div>

                <div className="grid sm:grid-cols-2 gap-3 text-xs">
                  {/* Firebase Firestore Live Health */}
                  <div className="p-3.5 rounded-2xl bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/8 dark:border-[#2E2E2E] space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">Firebase Auth & Firestore</span>
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          firestoreReachable === 'connected'
                            ? 'bg-[#176B4D]/15 text-[#176B4D] dark:text-[#9BE3C6]'
                            : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        {firestoreReachable === 'connected' ? 'Connected' : firestoreReachable}
                      </span>
                    </div>
                    <p className="text-[11px] opacity-65">
                      DB: {FIREBASE_PROJECT_META.firestoreDatabaseId.slice(0, 26)}... · Rules deployed
                    </p>
                  </div>

                  {integrations.map((svc) => (
                    <div
                      key={svc.id}
                      className="p-3.5 rounded-2xl bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/8 dark:border-[#2E2E2E] space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold truncate">{svc.name}</span>
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                            svc.status === 'connected'
                              ? 'bg-[#176B4D]/15 text-[#176B4D] dark:text-[#9BE3C6]'
                              : svc.status === 'fallback_active'
                                ? 'bg-[#C5A46D]/20 text-[#7A5E2A] dark:text-[#C5A46D]'
                                : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {svc.status === 'connected' || svc.status === 'fallback_active' ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : (
                            <AlertTriangle className="w-3 h-3" />
                          )}
                          {svc.status === 'connected'
                            ? 'Live Active'
                            : svc.status === 'fallback_active'
                              ? 'Fallback Active'
                              : 'Optional'}
                        </span>
                      </div>
                      <p className="text-[11px] opacity-65 leading-snug">{svc.detail}</p>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            {/* Role Switcher */}
            <section className="bg-white dark:bg-[#1A1A1A] rounded-3xl border border-[#111111]/10 dark:border-[#2E2E2E] p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#176B4D] dark:text-[#C5A46D]">
                    Ecosystem Workspace Switcher
                  </p>
                  <h2 className="font-editorial text-2xl">Switch Active View Role</h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  {ROLES.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => {
                        setRole(r);
                        notify('Role Switched', `Now viewing portal as ${r}.`);
                      }}
                      className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
                        role === r
                          ? 'bg-[#176B4D] text-white'
                          : 'bg-[#F8F7F4] dark:bg-[#121212] opacity-80 hover:opacity-100'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {/* Role-Specific Workspace */}
            {role === 'Customer' && (
              <div className="grid md:grid-cols-12 gap-6">
                <section className="md:col-span-7 bg-[#123C32] text-[#F8F7F4] rounded-3xl p-6 sm:p-8 space-y-5 border border-[#C5A46D]/30">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-widest text-[#C5A46D] inline-flex items-center gap-1.5">
                        <Crown className="w-3.5 h-3.5" />
                        ReWear AI Plus · Simulated Subscription
                      </p>
                      <h3 className="text-3xl font-mono font-bold mt-1">
                        ₹99 <span className="text-sm font-sans font-normal text-white/65">/ month</span>
                      </h3>
                    </div>
                    <span className="text-xs font-mono text-[#C5A46D]">
                      {profile.isProSubscriber ? 'ACTIVE (DEMO)' : 'FREE TIER'}
                    </span>
                  </div>
                  <ul className="space-y-2 text-xs text-white/85">
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#C5A46D]" />
                      Unlimited local Transformers.js AI styling & MediaPipe 2D Try-On previews
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#C5A46D]" />
                      Zero delivery fee on Chickpet Thrift Edit orders
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#C5A46D]" />
                      Priority wedding & interview rental reservations + lower 10% seller fee
                    </li>
                  </ul>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !profile.isProSubscriber;
                      updateProfile({ isProSubscriber: next });
                      notify(
                        next ? 'Simulated ₹99/mo Pro Activated' : 'Switched to Free Tier',
                        'Demonstration subscription state updated (no real billing).',
                        'success',
                      );
                    }}
                    className="px-6 py-3 rounded-xl bg-[#C5A46D] text-[#111111] text-xs font-bold hover:bg-[#b8955d]"
                  >
                    {profile.isProSubscriber
                      ? 'Cancel Simulated Pro Plan'
                      : 'Activate ₹99/mo Pro (Simulated)'}
                  </button>
                </section>

                <section className="md:col-span-5 bg-white dark:bg-[#1A1A1A] rounded-3xl border border-[#111111]/10 dark:border-[#2E2E2E] p-6 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#176B4D] dark:text-[#C5A46D]">
                      IndexedDB Local Persistence · {indexedDbReady ? 'Active' : 'Initializing'}
                    </p>
                    <h3 className="font-editorial text-2xl">Backup, Export &amp; Reset</h3>
                    <p className="text-xs opacity-70 leading-relaxed">
                      Export your local wardrobe, uploaded product photos, measurements, and order history as JSON, or import a backup on any device.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const json = exportWorkspaceData();
                        const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `rewear-backup-${new Date().toISOString().slice(0, 10)}.json`;
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                        URL.revokeObjectURL(url);
                        notify('Backup Exported', 'Workspace JSON downloaded cleanly.', 'success');
                      }}
                      className="py-2.5 rounded-xl bg-[#176B4D] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#135A40]"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Export JSON
                    </button>
                    <input
                      ref={backupInputRef}
                      type="file"
                      accept="application/json,.json"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          importWorkspaceData(String(reader.result || ''));
                        };
                        reader.readAsText(file);
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => backupInputRef.current?.click()}
                      className="py-2.5 rounded-xl border border-[#111111]/20 dark:border-[#2E2E2E] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:border-[#176B4D]"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Import JSON
                    </button>
                  </div>
                  {confirmReset ? (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-red-700 dark:text-red-300">
                        Confirm resetting local IndexedDB demo state?
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            resetDemoData();
                            setConfirmReset(false);
                          }}
                          className="flex-1 py-2.5 rounded-lg bg-red-700 text-white text-xs font-bold"
                        >
                          Yes, Reset
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmReset(false)}
                          className="px-4 py-2.5 rounded-lg border text-xs font-semibold"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="w-full py-2.5 rounded-xl border border-[#111111]/15 dark:border-[#2E2E2E] hover:bg-red-600 hover:text-white hover:border-red-600 text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reset Demo Data
                    </button>
                  )}
                </section>
              </div>
            )}

            {(role === 'Thrift Shop Owner' || role === 'Rental Seller') && (
              <div className="grid lg:grid-cols-12 gap-6">
                {/* Register Physical Fashion Store to Firestore /stores */}
                <section className="lg:col-span-5 bg-white dark:bg-[#1A1A1A] rounded-3xl border border-[#111111]/10 dark:border-[#2E2E2E] p-6 space-y-4">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#176B4D] dark:text-[#C5A46D]" />
                    <h3 className="font-editorial text-2xl">Register Your Store on Live Map</h3>
                  </div>
                  <p className="text-xs opacity-70">
                    Registered stores save to IndexedDB (and optionally Cloud Firestore) and immediately appear as Seller pins on the OpenStreetMap + Leaflet discovery map.
                  </p>
                  <form onSubmit={handleRegisterStore} className="space-y-3 text-xs">
                    <input
                      type="text"
                      required
                      value={storeName}
                      onChange={(e) => setStoreName(e.target.value)}
                      placeholder="Store Name (e.g. Avenue Road Vintage Edit)"
                      className="w-full px-3 py-2.5 rounded-xl bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/12 dark:border-[#2E2E2E]"
                    />
                    <select
                      value={storeType}
                      onChange={(e) => setStoreType(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/12 dark:border-[#2E2E2E]"
                    >
                      <option value="Thrift Shop">Thrift Shop</option>
                      <option value="Rental Studio">Rental Studio</option>
                      <option value="Vintage Boutique">Vintage Boutique</option>
                      <option value="Alteration Tailor">Alteration Tailor</option>
                    </select>
                    <input
                      type="text"
                      required
                      value={storeAddress}
                      onChange={(e) => setStoreAddress(e.target.value)}
                      placeholder="Street Address, Chickpet"
                      className="w-full px-3 py-2.5 rounded-xl bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/12 dark:border-[#2E2E2E]"
                    />
                    <input
                      type="text"
                      value={storeCity}
                      onChange={(e) => setStoreCity(e.target.value)}
                      placeholder="City"
                      className="w-full px-3 py-2.5 rounded-xl bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/12 dark:border-[#2E2E2E]"
                    />
                    <button
                      type="submit"
                      className="w-full py-2.5 rounded-xl bg-[#176B4D] text-white font-semibold hover:bg-[#135A40]"
                    >
                      Submit Store to Firestore
                    </button>
                  </form>
                  {registeredStores.length > 0 && (
                    <div className="pt-2 border-t border-[#111111]/8 dark:border-[#2E2E2E] space-y-1.5 text-xs">
                      <p className="font-semibold">Your Registered Stores ({registeredStores.length})</p>
                      {registeredStores.map((rs) => (
                        <div key={rs.id} className="flex justify-between opacity-80">
                          <span>{rs.name}</span>
                          <span className="font-mono text-[10px]">
                            {rs.verified ? 'Verified' : 'Pending Review'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section className="lg:col-span-7 bg-white dark:bg-[#1A1A1A] rounded-3xl border border-[#111111]/10 dark:border-[#2E2E2E] p-6 space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-2.5">
                      <Store className="w-5 h-5 text-[#176B4D] dark:text-[#C5A46D]" />
                      <div>
                        <h3 className="font-editorial text-2xl">{role} Console</h3>
                        <p className="text-xs opacity-65">Manage inventory & rental handovers</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setView('sell')}
                      className="px-4 py-2 rounded-xl bg-[#176B4D] text-white text-xs font-bold"
                    >
                      + Add Inventory / Listing
                    </button>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-4 text-sm">
                    <div className="p-4 rounded-xl bg-[#F8F7F4] dark:bg-[#121212]">
                      <div className="text-xs opacity-60">Active Catalog SKUs</div>
                      <div className="text-2xl font-mono font-bold mt-1">
                        {role === 'Thrift Shop Owner' ? thriftProducts.length : rentalProducts.length}
                      </div>
                    </div>
                    <div className="p-4 rounded-xl bg-[#F8F7F4] dark:bg-[#121212]">
                      <div className="text-xs opacity-60">Open Bookings / Orders</div>
                      <div className="text-2xl font-mono font-bold mt-1">
                        {bookings.length + orders.length}
                      </div>
                    </div>
                    <div className="p-4 rounded-xl bg-[#176B4D] text-white">
                      <div className="text-xs text-[#C5A46D]">Commission Rate</div>
                      <div className="text-2xl font-mono font-bold mt-1">{commissionRate}%</div>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <h4 className="text-sm font-bold">Recent Rental Bookings Queue</h4>
                    {bookings.map((b) => (
                      <div
                        key={b.id}
                        className="p-3.5 rounded-xl bg-[#F8F7F4] dark:bg-[#121212] flex flex-wrap items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <span className="font-mono font-bold">{b.id}</span> · {b.productName} ({b.pickupDate} → {b.returnDate})
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-semibold text-[#176B4D] dark:text-[#9BE3C6]">{b.stage}</span>
                          <button
                            type="button"
                            onClick={() => advanceBookingStage(b.id)}
                            className="px-3 py-1 rounded-md bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] font-semibold"
                          >
                            Advance
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            )}

            {role === 'Administrator' && (
              <section className="bg-white dark:bg-[#1A1A1A] rounded-3xl border border-[#111111]/10 dark:border-[#2E2E2E] p-6 space-y-6">
                <div className="flex items-center gap-2.5">
                  <Shield className="w-5 h-5 text-[#176B4D] dark:text-[#C5A46D]" />
                  <div>
                    <h3 className="font-editorial text-2xl">
                      ReWear AI Platform Admin Portal
                    </h3>
                    <p className="text-xs opacity-65">
                      {isAdmin
                        ? `Authenticated Admin (${user?.email})`
                        : 'Previewing Admin Console — sign in as maheshrambiradar520@gmail.com for Firestore admin writes.'}
                    </p>
                  </div>
                </div>

                <div className="grid md:grid-cols-3 gap-5">
                  <div className="p-5 rounded-2xl bg-[#F8F7F4] dark:bg-[#121212] space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span>Platform Commission (%)</span>
                      <span className="font-mono text-base font-bold text-[#176B4D] dark:text-[#C5A46D]">
                        {commissionRate}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={25}
                      value={commissionRate}
                      onChange={(e) => setCommissionRate(Number(e.target.value))}
                      aria-label="Global platform commission percentage"
                      className="w-full accent-[#176B4D]"
                    />
                  </div>

                  <div className="p-5 rounded-2xl bg-[#F8F7F4] dark:bg-[#121212] space-y-1">
                    <div className="text-xs opacity-60 inline-flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5" />
                      Partner Stores
                    </div>
                    <div className="text-2xl font-mono font-bold">
                      {PARTNER_SHOPS.length + registeredStores.length}
                    </div>
                    <p className="text-[11px] text-[#176B4D] dark:text-[#9BE3C6]">
                      {registeredStores.length} Firestore-registered + {PARTNER_SHOPS.length} sample hubs
                    </p>
                  </div>

                  <div className="p-5 rounded-2xl bg-[#123C32] text-white space-y-1">
                    <div className="text-xs text-[#C5A46D]">Active Listings</div>
                    <div className="text-2xl font-mono font-bold">{sellerListings.length}</div>
                    <p className="text-[11px] text-white/70">
                      Commission rate: {commissionRate}%
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <h4 className="text-sm font-bold">Listing Moderation Queue</h4>
                  {sellerListings.map((l) => {
                    const approved = moderatedIds.includes(l.id);
                    return (
                      <div
                        key={l.id}
                        className="p-3.5 rounded-xl bg-[#F8F7F4] dark:bg-[#121212] flex flex-wrap items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <strong>{l.name}</strong> · {l.brand} · Sale ₹{l.salePrice}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setModeratedIds((prev) =>
                              prev.includes(l.id) ? prev : [...prev, l.id],
                            );
                            notify('Listing Approved', `${l.name} verified.`, 'success');
                          }}
                          className={`px-3 py-1 rounded-md font-semibold ${
                            approved
                              ? 'bg-[#176B4D] text-white'
                              : 'bg-[#C5A46D] text-[#111111]'
                          }`}
                        >
                          {approved ? 'Verified ✓' : 'Approve Listing'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
