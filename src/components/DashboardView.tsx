import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Calendar,
  Cloud,
  CloudSun,
  Compass,
  IndianRupee,
  Leaf,
  MapPin,
  MessageSquare,
  Plus,
  RefreshCw,
  Ruler,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  Tag,
} from 'lucide-react';
import { useReWear } from '../context/ReWearContext';
import { useAuth } from '../context/AuthContext';
import { analyzeWardrobeGaps, calculateDiscountPercent, calculateSustainabilityMetrics } from '../services/fashionEngine';
import { calculateRegionalSizes } from '../services/fitEngine';
import { getColorHex } from '../data/assets';
import { FashionImage } from './BrandLogo';
import { EDITORIAL_EASE } from './MotionPrimitives';

export const DashboardView: React.FC = () => {
  const {
    profile,
    fitProfile,
    wardrobe,
    todayOutfit,
    savedOutfits,
    thriftProducts,
    rentalProducts,
    bookings,
    plannedEntries,
    setView,
    openStyleLabWithPreset,
    openTryOnWithOutfit,
    addToCart,
    orders,
    sellerListings,
    liveWeather,
    refreshWeather,
    demoDataEnabled,
    setDemoDataEnabled,
    cloudSynced,
    notify,
  } = useReWear();

  const { user, setAuthModalOpen } = useAuth();

  const gaps = useMemo(
    () => analyzeWardrobeGaps(wardrobe, thriftProducts, rentalProducts),
    [wardrobe, thriftProducts, rentalProducts],
  );
  const topGap = gaps[0];

  const regionalSizes = useMemo(() => calculateRegionalSizes(fitProfile), [fitProfile]);

  const sustainability = useMemo(
    () =>
      calculateSustainabilityMetrics({
        wardrobe,
        thriftPurchases: 4 + orders.length,
        rentalsCompleted: bookings.length,
        itemsResold: sellerListings.filter((l) => l.status === 'Sold').length + 2,
        moneySavedInr: 14850 + orders.reduce((acc, o) => acc + o.total, 0),
      }),
    [wardrobe, orders, bookings, sellerListings],
  );

  const upcomingPlan = plannedEntries.find((e) => !e.worn) || plannedEntries[0];
  const recentWardrobe = wardrobe.slice(0, 4);
  const trendingThrift = thriftProducts.slice(0, 3);

  const todayPieces = todayOutfit
    ? [
        todayOutfit.fullBody,
        todayOutfit.top,
        todayOutfit.bottom,
        todayOutfit.outerwear,
        todayOutfit.shoes,
        todayOutfit.accessory,
      ].filter((x): x is NonNullable<typeof x> => Boolean(x))
    : [];

  const handleWeatherLocate = () => {
    if (!navigator.geolocation) {
      void refreshWeather();
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        void refreshWeather(pos.coords.latitude, pos.coords.longitude);
        notify('Weather refreshed', 'Updated live weather for your current location.', 'success');
      },
      () => {
        void refreshWeather();
        notify('Bengaluru weather refreshed', 'Using Bengaluru coordinates.');
      },
      { timeout: 6000 },
    );
  };

  const displayName = (user?.displayName || profile.name || 'Stylist').split(' ')[0];

  return (
    <div className="min-h-screen bg-[#F8F7F4] dark:bg-[#121212] text-[#111111] dark:text-[#F5F5F5] pt-20 pb-24 lg:pb-16 transition-colors">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-10 space-y-7">
        {/* Explicit Demo Mode vs Live Cloud Account Status Bar */}
        <div className="rounded-2xl bg-white dark:bg-[#1A1A1A] border border-[#111111]/10 dark:border-[#2E2E2E] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-semibold ${
                cloudSynced
                  ? 'bg-[#176B4D]/15 text-[#176B4D] dark:text-[#9BE3C6]'
                  : 'bg-[#C5A46D]/20 text-[#7A5E2A] dark:text-[#C5A46D]'
              }`}
            >
              <Cloud className="w-3.5 h-3.5" />
              {cloudSynced ? 'Firebase Cloud Sync Active' : 'Guest Session (Local + Sample Catalog)'}
            </span>
            <span className="text-[#5F5F5F] dark:text-[#A3A3A3]">
              {demoDataEnabled
                ? 'Showing sample Bengaluru catalog alongside your personal items.'
                : 'Showing only your personal non-demo records.'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDemoDataEnabled(!demoDataEnabled)}
              className="px-3 py-1.5 rounded-lg border border-[#111111]/12 dark:border-[#2E2E2E] hover:bg-[#F8F7F4] dark:hover:bg-white/6 font-semibold"
            >
              {demoDataEnabled ? 'Hide Sample Demo Items' : 'Show Sample Demo Items'}
            </button>
            {!user && (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="px-3 py-1.5 rounded-lg bg-[#176B4D] text-white font-semibold hover:bg-[#135A40]"
              >
                Sign In to Sync
              </button>
            )}
          </div>
        </div>

        {/* Top Atelier Studio Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#C5A46D]/28">
          <div className="flex items-center gap-4">
            {user?.photoURL && (
              <img
                src={user.photoURL}
                alt={displayName}
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-full object-cover border-2 border-[#C5A46D]"
              />
            )}
            <div>
              <p className="text-xs font-medium text-[#176B4D] dark:text-[#C5A46D]">
                Personal Fashion Atelier · {profile.area}, {profile.city}
              </p>
              <h1 className="font-editorial text-4xl sm:text-5xl font-normal tracking-tight mt-1">
                Good to see you, <span className="italic text-[#176B4D] dark:text-[#C5A46D]">{displayName}.</span>
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <button
              type="button"
              onClick={handleWeatherLocate}
              className="flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-white dark:bg-[#1A1A1A] border border-[#111111]/10 dark:border-[#2E2E2E] hover:border-[#C5A46D]/60 transition-colors text-left"
            >
              <CloudSun className="w-4 h-4 text-[#C5A46D] shrink-0" />
              <div>
                {liveWeather?.live && liveWeather.temperatureC !== null ? (
                  <>
                    <span className="font-semibold tabular-nums">
                      {Math.round(liveWeather.temperatureC)}°C · {liveWeather.condition}
                    </span>
                    <span className="text-[#5F5F5F] dark:text-[#A3A3A3] hidden sm:inline">
                      {' '}
                      · Live Open-Meteo
                    </span>
                  </>
                ) : (
                  <span className="font-semibold">Refresh Live Weather</span>
                )}
              </div>
            </button>

            {upcomingPlan && (
              <button
                type="button"
                onClick={() => setView('planner')}
                className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#176B4D] text-[#F8F7F4] font-semibold hover:bg-[#135A40] transition-colors"
              >
                <Calendar className="w-3.5 h-3.5 text-[#C5A46D]" />
                Next: {upcomingPlan.eventTitle} ({upcomingPlan.date})
              </button>
            )}
          </div>
        </div>

        {/* All 8 Functional Quick Actions */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {[
            { label: 'Add Clothing', icon: Plus, action: () => setView('wardrobe'), highlight: false },
            {
              label: 'AI Style Lab',
              icon: Sparkles,
              action: () => openStyleLabWithPreset({ occasion: 'Office', style: 'Old Money' }),
              highlight: true,
            },
            { label: 'Live Store Map', icon: MapPin, action: () => setView('nearby-shops'), highlight: false },
            { label: 'Fit Studio', icon: Ruler, action: () => setView('style-dna'), highlight: false },
            { label: 'AI Stylist', icon: MessageSquare, action: () => setView('assistant'), highlight: false },
            { label: 'Explore Thrift', icon: Store, action: () => setView('thrift'), highlight: false },
            { label: 'Rent Outfit', icon: RefreshCw, action: () => setView('rent'), highlight: false },
            { label: 'Sell Closet', icon: Tag, action: () => setView('sell'), highlight: false },
          ].map(({ label, icon: Icon, action, highlight }) => (
            <button
              key={label}
              type="button"
              onClick={action}
              className={`flex items-center justify-center gap-2 px-3 py-3 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                highlight
                  ? 'bg-[#176B4D] text-[#F8F7F4] hover:bg-[#135A40]'
                  : 'bg-white dark:bg-[#1A1A1A] border border-[#111111]/10 dark:border-[#2E2E2E] text-[#111111] dark:text-[#F5F5F5] hover:border-[#C5A46D]/60'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 shrink-0 ${highlight ? 'text-[#C5A46D]' : 'text-[#176B4D] dark:text-[#C5A46D]'}`} />
              <span className="truncate">{label}</span>
            </button>
          ))}
        </div>

        {/* Sophisticated Atelier Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LARGE CENTRAL CARD: YOUR LOOK TODAY */}
          <section className="lg:col-span-8 bg-[#123C32] text-[#F8F7F4] rounded-3xl p-6 sm:p-7 flex flex-col justify-between border border-[#C5A46D]/30 shadow-[0_24px_52px_-26px_rgba(18,60,50,0.5)]">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#F8F7F4]/12">
              <div>
                <p className="text-xs font-medium tracking-wide text-[#C5A46D]">
                  Your Look Today · {liveWeather?.styleAdvice || 'Built strictly from your owned closet'}
                </p>
                <h2 className="font-editorial italic text-3xl sm:text-4xl font-normal mt-1 text-[#FFFFFF]">
                  {todayOutfit?.title || 'Tailored Studio Silhouette'}
                </h2>
                <p className="text-xs text-[#F8F7F4]/70 mt-1">
                  {todayOutfit?.occasion} · {todayOutfit?.style} · Matched to Fit Profile ({regionalSizes.topIN} / Waist {regionalSizes.bottomWaistIn})
                </p>
              </div>
              {todayOutfit && (
                <div className="text-right font-mono tabular-nums">
                  <div className="text-2xl font-semibold text-[#C5A46D]">
                    {todayOutfit.rubric.total}/100
                  </div>
                  <div className="text-[11px] text-[#F8F7F4]/60">Harmony Match</div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 my-6">
              {todayPieces.slice(0, 4).map((item, pieceIdx) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.34, delay: pieceIdx * 0.055, ease: EDITORIAL_EASE }}
                  className="group rounded-2xl overflow-hidden bg-[#0E2E26] border border-[#C5A46D]/18 hover:border-[#C5A46D]/45 transition-colors flex flex-col"
                >
                  <div className="overflow-hidden">
                    <FashionImage
                      src={item.image}
                      alt={item.name}
                      className="w-full h-40 object-cover group-hover:scale-105 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                    />
                  </div>
                  <div className="p-2.5">
                    <p className="text-[10px] text-[#C5A46D]/85">{item.category}</p>
                    <p className="text-xs font-medium truncate text-[#FFFFFF]">{item.name}</p>
                  </div>
                </motion.div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-[#F8F7F4]/12">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  {todayOutfit?.colorPalette.map((color) => (
                    <span
                      key={color}
                      title={color}
                      className="w-4 h-4 rounded-full border border-[#C5A46D]/45"
                      style={{ backgroundColor: getColorHex(color) }}
                    />
                  ))}
                </div>
                <p className="text-xs text-[#F8F7F4]/78 line-clamp-2 max-w-md">
                  {todayOutfit?.explanation}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {todayOutfit && (
                  <button
                    type="button"
                    onClick={() => openTryOnWithOutfit(todayOutfit)}
                    className="px-4 py-2 rounded-full border border-[#F8F7F4]/25 text-xs font-semibold hover:bg-white/10 transition-colors"
                  >
                    Try-On Preview
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openStyleLabWithPreset({ occasion: 'Office', style: 'Old Money', autoGenerate: true })}
                  className="px-4 py-2 rounded-full bg-[#C5A46D] text-[#111111] text-xs font-semibold hover:bg-[#b8955d] transition-colors"
                >
                  Restyle in Lab
                </button>
              </div>
            </div>
          </section>

          {/* RIGHT COLUMN STACK: PERSONAL FIT SNAPSHOT + LIVE GOOGLE MAPS + SMART GAP */}
          <div className="lg:col-span-4 flex flex-col gap-5">
            {/* Personal Fit Profile Quick Snapshot */}
            <section className="bg-white dark:bg-[#1A1A1A] rounded-3xl border border-[#111111]/10 dark:border-[#2E2E2E] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[#176B4D] dark:text-[#C5A46D] inline-flex items-center gap-1.5">
                  <Ruler className="w-3.5 h-3.5" />
                  Personal Fit Profile
                </p>
                <span className="text-[11px] font-mono opacity-65">{fitProfile.fitPreference} Fit</span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-xl bg-[#F8F7F4] dark:bg-[#121212]">
                  <div className="text-[10px] opacity-60">Top (IN/EU)</div>
                  <div className="font-mono text-xs font-bold mt-0.5">{regionalSizes.topIN}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-[#F8F7F4] dark:bg-[#121212]">
                  <div className="text-[10px] opacity-60">Waist</div>
                  <div className="font-mono text-xs font-bold mt-0.5">{regionalSizes.bottomWaistIn}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-[#F8F7F4] dark:bg-[#121212]">
                  <div className="text-[10px] opacity-60">Footwear</div>
                  <div className="font-mono text-xs font-bold mt-0.5">{regionalSizes.shoeUK}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setView('style-dna')}
                className="w-full py-2 px-3 rounded-full border border-[#176B4D]/35 text-[#176B4D] dark:text-[#C5A46D] text-xs font-semibold hover:bg-[#176B4D] hover:text-white transition-colors"
              >
                Open AI Body & Fit Studio →
              </button>
            </section>

            {/* Smart Wardrobe Gap Suggestion */}
            <section className="bg-white dark:bg-[#1A1A1A] rounded-3xl border border-[#111111]/10 dark:border-[#2E2E2E] p-5 flex-1 flex flex-col justify-between space-y-3">
              <div>
                <p className="text-xs font-medium tracking-wide text-[#176B4D] dark:text-[#C5A46D]">
                  Smart Wardrobe Suggestion
                </p>
                {topGap ? (
                  <>
                    <h3 className="font-editorial text-2xl font-medium mt-1">
                      You’re missing a <span className="italic">{topGap.missingItemName}.</span>
                    </h3>
                    <p className="text-xs text-[#5F5F5F] dark:text-[#A3A3A3] mt-1.5 leading-relaxed">
                      Matches {topGap.compatibleWardrobeItems.length} owned staples and unlocks{' '}
                      <strong className="text-[#176B4D] dark:text-[#C5A46D] font-mono">
                        +{topGap.outfitsUnlocked} new outfits
                      </strong>
                      .
                    </p>
                  </>
                ) : (
                  <h3 className="font-editorial text-2xl font-medium mt-1">
                    Your core capsule staples are complete.
                  </h3>
                )}
              </div>
              <button
                type="button"
                onClick={() => setView('gap-finder')}
                className="w-full py-2.5 px-4 rounded-full bg-[#176B4D] text-[#F8F7F4] text-xs font-semibold flex items-center justify-between hover:bg-[#135A40] transition-colors"
              >
                <span>Unlock Your Wardrobe</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </section>

            {/* Live OpenStreetMap & Keyless Stack Strip */}
            <section className="bg-[#111111] dark:bg-[#1A1A1A] text-[#F8F7F4] rounded-3xl p-5 space-y-3 border border-[#C5A46D]/30">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium tracking-wide text-[#C5A46D] inline-flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5" />
                  OpenStreetMap & Keyless Stack
                </p>
                <IndianRupee className="w-4 h-4 text-[#C5A46D]" />
              </div>
              <p className="text-xs text-white/75 leading-relaxed">
                Explore nearby Chickpet listings & sellers on interactive OpenStreetMap + Leaflet, or inspect local IndexedDB, MediaPipe & Transformers.js diagnostics.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setView('nearby-shops')}
                  className="py-2 px-3 rounded-xl bg-[#C5A46D] text-[#111111] text-xs font-bold hover:bg-[#b8955d]"
                >
                  Open Live Map
                </button>
                <button
                  type="button"
                  onClick={() => setView('portals')}
                  className="py-2 px-3 rounded-xl bg-white/10 text-white text-xs font-semibold hover:bg-white/16 inline-flex items-center justify-center gap-1"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Dev Status
                </button>
              </div>
            </section>
          </div>

          {/* WARDROBE OVERVIEW + RECENTLY ADDED */}
          <section className="lg:col-span-5 bg-white dark:bg-[#1A1A1A] rounded-3xl border border-[#111111]/10 dark:border-[#2E2E2E] p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-editorial text-2xl font-medium">Wardrobe Overview</h3>
                <p className="text-xs text-[#5F5F5F] dark:text-[#A3A3A3] tabular-nums">
                  {wardrobe.length} garments · {savedOutfits.length} saved looks · {sustainability.utilizationRate}% utilized
                </p>
              </div>
              <button
                type="button"
                onClick={() => setView('wardrobe')}
                className="text-xs font-semibold text-[#176B4D] dark:text-[#C5A46D] hover:underline"
              >
                Manage All
              </button>
            </div>

            {recentWardrobe.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#5F5F5F] dark:text-[#A3A3A3]">
                No personal garments added yet. Tap “Add Clothing” to catalog your first piece locally into IndexedDB.
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-2.5">
                {recentWardrobe.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setView('wardrobe')}
                    className="group text-left"
                  >
                    <div className="aspect-[3/4] rounded-xl overflow-hidden bg-[#EFECE4] dark:bg-[#121212]">
                      <FashionImage
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <p className="text-[11px] font-medium mt-1.5 truncate">{item.name}</p>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* TRENDING CHICKPET THRIFT DEALS */}
          <section className="lg:col-span-4 bg-white dark:bg-[#1A1A1A] rounded-3xl border border-[#111111]/10 dark:border-[#2E2E2E] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-editorial text-2xl font-medium">Chickpet Thrift Picks</h3>
                <p className="text-xs text-[#5F5F5F] dark:text-[#A3A3A3]">
                  {demoDataEnabled ? 'Sample + community inventory' : 'Community seller inventory'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setView('thrift')}
                className="text-xs font-semibold text-[#176B4D] dark:text-[#C5A46D] hover:underline"
              >
                View Hub
              </button>
            </div>

            <div className="space-y-3">
              {trendingThrift.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 pb-3 border-b border-[#111111]/8 dark:border-[#2E2E2E] last:border-b-0 last:pb-0"
                >
                  <FashionImage
                    src={item.image}
                    alt={item.name}
                    className="w-12 h-14 rounded-xl object-cover shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold truncate">{item.name}</p>
                    <p className="text-[11px] text-[#5F5F5F] dark:text-[#A3A3A3] tabular-nums">
                      ₹{item.price} vs ₹{item.originalPrice} · {calculateDiscountPercent(item.price, item.originalPrice)}% off
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => addToCart(item)}
                    className="px-3 py-1.5 rounded-full bg-[#F8F7F4] dark:bg-[#121212] hover:bg-[#176B4D] hover:text-white text-[11px] font-semibold transition-colors"
                  >
                    Bag
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* SUSTAINABILITY & SAVED STATS */}
          <section className="lg:col-span-3 bg-white dark:bg-[#1A1A1A] rounded-3xl border border-[#111111]/10 dark:border-[#2E2E2E] p-6 flex flex-col justify-between space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-editorial text-2xl font-medium">Circular Impact</h3>
              <Leaf className="w-4 h-4 text-[#176B4D] dark:text-[#C5A46D]" />
            </div>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-[#5F5F5F] dark:text-[#A3A3A3]">Clothes Re-worn</span>
                <span className="font-mono font-semibold tabular-nums">{sustainability.totalRewears}x</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5F5F5F] dark:text-[#A3A3A3]">Money Saved</span>
                <span className="font-mono font-semibold tabular-nums text-[#176B4D] dark:text-[#9BE3C6]">
                  ₹{sustainability.moneySavedInr.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5F5F5F] dark:text-[#A3A3A3]">Illustrative CO₂e</span>
                <span className="font-mono font-semibold tabular-nums">
                  {sustainability.illustrativeCo2KgAvoided} kg
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setView('sustainability')}
              className="w-full py-2.5 rounded-full border border-[#176B4D]/35 text-[#176B4D] dark:text-[#C5A46D] text-xs font-semibold hover:bg-[#176B4D] hover:text-white transition-colors"
            >
              Open Sustainability Studio
            </button>
          </section>
        </div>
      </div>
    </div>
  );
};
