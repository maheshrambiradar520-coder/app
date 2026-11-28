import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Play,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { useReWear } from '../context/ReWearContext';
import { ASSETS, getColorHex } from '../data/assets';
import { calculateDiscountPercent, calculateEarnings, generateOutfitsFromWardrobe } from '../services/fashionEngine';
import { AppView, OccasionType, StyleAesthetic } from '../types/rewear';
import { BrandLogo, FashionImage } from './BrandLogo';
import {
  AtelierOrbitPiece,
  EDITORIAL_EASE,
  EditorialMarquee,
  EditorialReveal,
  LumiereOrbitRing,
} from './MotionPrimitives';

const PREVIEW_OCCASIONS: Array<{ label: OccasionType; style: StyleAesthetic }> = [
  { label: 'Interview', style: 'Old Money' },
  { label: 'College', style: 'Streetwear' },
  { label: 'Wedding', style: 'Traditional Indian' },
  { label: 'Date', style: 'Minimalist' },
];

type AtelierPillarKey = 'ai-outfits' | 'wardrobe' | 'thrift' | 'rentals';

interface AtelierPillar {
  key: AtelierPillarKey;
  label: string;
  caption: string;
  targetView: AppView;
  actionLabel: string;
  featuredPieceId: string;
}

export const LandingPage: React.FC = () => {
  const {
    setView,
    setOnboardingOpen,
    wardrobe,
    thriftProducts,
    rentalProducts,
    openStyleLabWithPreset,
    startInvestorDemo,
    addToCart,
    commissionRate,
  } = useReWear();

  const [activePillar, setActivePillar] = useState<AtelierPillarKey>('ai-outfits');
  const [selectedOrbitId, setSelectedOrbitId] = useState<string>('orbit-editorial');
  const [previewIdx, setPreviewIdx] = useState(0);
  const [beforeAfterSlider, setBeforeAfterSlider] = useState(52);
  const [calcDaily, setCalcDaily] = useState(400);
  const [calcDays, setCalcDays] = useState(3);
  const [calcBookings, setCalcBookings] = useState(4);

  const orbitPieces: AtelierOrbitPiece[] = useMemo(
    () => [
      {
        id: 'orbit-editorial',
        name: 'Emerald Studio Edit',
        subtitle: 'AI Styled · 96/100 Fit',
        collection: 'AI Outfits',
        priceTag: 'Owned Closet',
        image: ASSETS.heroEditorial,
      },
      {
        id: 'orbit-linen',
        name: 'White Linen Oxford',
        subtitle: 'Breathable Bengaluru staple',
        collection: 'Digital Closet',
        priceTag: 'Owned · 14 wears',
        image: ASSETS.whiteLinenShirt,
      },
      {
        id: 'orbit-blazer',
        name: 'Camel Tailored Blazer',
        subtitle: 'Unlocks +18 closet looks',
        collection: 'Chickpet Thrift',
        priceTag: '₹1,150 · 77% off',
        image: ASSETS.camelBlazer,
      },
      {
        id: 'orbit-watch',
        name: 'Emerald Chronograph',
        subtitle: 'Quiet luxury accent',
        collection: 'Chickpet Thrift',
        priceTag: '₹1,450 · Verified',
        image: ASSETS.luxuryWatch,
      },
      {
        id: 'orbit-silk',
        name: 'Silk Evening Dress',
        subtitle: 'Occasion rental favorite',
        collection: 'Rentals',
        priceTag: '₹550 / day',
        image: ASSETS.silkDress,
      },
      {
        id: 'orbit-sherwani',
        name: 'Royal Ivory Sherwani',
        subtitle: 'Wedding couture rental',
        collection: 'Rentals',
        priceTag: '₹650 / day',
        image: ASSETS.royalSherwani,
      },
      {
        id: 'orbit-loafers',
        name: 'Cognac Leather Loafers',
        subtitle: 'Hand-finished classic',
        collection: 'Digital Closet',
        priceTag: 'Owned · Mint',
        image: ASSETS.cognacLoafers,
      },
      {
        id: 'orbit-lehenga',
        name: 'Crimson Festive Lehenga',
        subtitle: 'Curated bridal edit',
        collection: 'Rentals',
        priceTag: '₹750 / day',
        image: ASSETS.crimsonLehenga,
      },
    ],
    [],
  );

  const pillars: AtelierPillar[] = useMemo(
    () => [
      {
        key: 'ai-outfits',
        label: 'AI Outfits',
        caption: 'Styled strictly from your closet',
        targetView: 'style-lab',
        actionLabel: 'Enter AI Style Lab',
        featuredPieceId: 'orbit-editorial',
      },
      {
        key: 'wardrobe',
        label: 'Wardrobe',
        caption: `${wardrobe.length} digitized staples`,
        targetView: 'wardrobe',
        actionLabel: 'Open Digital Closet',
        featuredPieceId: 'orbit-linen',
      },
      {
        key: 'thrift',
        label: 'Chickpet Thrift',
        caption: `${thriftProducts.length} verified Bengaluru finds`,
        targetView: 'thrift',
        actionLabel: 'Explore Thrift Edit',
        featuredPieceId: 'orbit-blazer',
      },
      {
        key: 'rentals',
        label: 'Rentals',
        caption: `${rentalProducts.length} occasion couture pieces`,
        targetView: 'rent',
        actionLabel: 'Browse Rentals',
        featuredPieceId: 'orbit-sherwani',
      },
    ],
    [wardrobe.length, thriftProducts.length, rentalProducts.length],
  );

  const currentPillar = pillars.find((p) => p.key === activePillar) || pillars[0];

  const handlePillarSelect = (pillar: AtelierPillar) => {
    setActivePillar(pillar.key);
    setSelectedOrbitId(pillar.featuredPieceId);
  };

  const handleOrbitSelect = (piece: AtelierOrbitPiece) => {
    setSelectedOrbitId(piece.id);
    if (piece.collection === 'AI Outfits') setActivePillar('ai-outfits');
    else if (piece.collection === 'Digital Closet') setActivePillar('wardrobe');
    else if (piece.collection === 'Chickpet Thrift') setActivePillar('thrift');
    else if (piece.collection === 'Rentals') setActivePillar('rentals');
  };

  const handleInspectActiveMedallion = () => {
    if (currentPillar.key === 'ai-outfits') {
      openStyleLabWithPreset({ occasion: 'Interview', style: 'Old Money', autoGenerate: true });
    } else {
      setView(currentPillar.targetView);
    }
  };

  const previewPreset = PREVIEW_OCCASIONS[previewIdx];
  const previewLook = useMemo(() => {
    const looks = generateOutfitsFromWardrobe(wardrobe, {
      occasion: previewPreset.label,
      style: previewPreset.style,
      weather: 'Pleasant Bengaluru',
      mood: 'Confident',
      budget: 3000,
      preferredColor: 'Any',
      comfort: 'Balanced',
      includeAccessories: true,
    });
    return looks[0];
  }, [wardrobe, previewPreset]);

  const earnings = useMemo(
    () => calculateEarnings(calcDaily, calcDays, calcBookings, commissionRate),
    [calcDaily, calcDays, calcBookings, commissionRate],
  );

  const featuredThrift = thriftProducts.slice(0, 4);
  const featuredRentals = rentalProducts.slice(0, 3);

  return (
    <div className="bg-[#F6F3EC] text-[#191715] pt-16">
      {/* 1. LUMIÈRE QUIET CREAM ATELIER HERO */}
      <section className="lumiere-atelier-bg relative min-h-[calc(100vh-4rem)] flex items-center overflow-hidden border-b border-[#B6935A]/20">
        {/* Subtle corner botanical light wash */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[720px] h-[360px] rounded-full bg-[#FDFBF7] blur-3xl opacity-80"
        />

        <div className="relative z-10 max-w-[1400px] mx-auto w-full px-4 sm:px-6 lg:px-10 py-10 lg:py-12 grid lg:grid-cols-12 gap-8 lg:gap-6 items-center">
          {/* LEFT COLUMN: Poetic Editorial Headline & Primary Atelier Action */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, ease: EDITORIAL_EASE }}
            className="lg:col-span-4 flex flex-col justify-between space-y-8 order-2 lg:order-1"
          >
            <div className="space-y-5">
              <p className="text-xs tracking-wide text-[#123C32] font-medium">
                Bengaluru Circular Atelier · AI Personal Styling
              </p>

              <h1 className="font-editorial font-normal text-[clamp(3rem,5vw,4.75rem)] leading-[0.96] tracking-[-0.02em] text-[#191715]">
                Wardrobe
                <br />
                for everyday
                <br />
                <span className="italic text-[#123C32]">rituals.</span>
              </h1>

              <p className="text-sm sm:text-[15px] text-[#191715]/70 max-w-sm leading-relaxed">
                Wear what you own, discover nearby Chickpet thrift on OpenStreetMap, and preview looks with local browser AI — zero external keys required.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => openStyleLabWithPreset({ occasion: 'Interview', style: 'Old Money' })}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#123C32] text-[#F6F3EC] text-xs sm:text-[13px] font-semibold hover:bg-[#184D3E] transition-all duration-200 whitespace-nowrap shadow-[0_14px_28px_-14px_rgba(18,60,50,0.65)]"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#DFC597]" />
                  Style Me With AI
                </button>

                <button
                  type="button"
                  onClick={() => setView('wardrobe')}
                  className="inline-flex items-center gap-1.5 px-4 py-3 text-xs sm:text-[13px] font-medium text-[#191715]/80 hover:text-[#123C32] underline underline-offset-4 decoration-[#B6935A]/60 transition-colors whitespace-nowrap"
                >
                  Explore Wardrobe
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Quiet Bottom-Left Atelier Note (Lumière Signature Placement) */}
            <div className="pt-6 border-t border-[#191715]/10 space-y-2.5 max-w-xs">
              <p className="text-xs text-[#191715]/60 leading-relaxed">
                Crafted circular styling designed to accompany every Bengaluru occasion — from Indiranagar studio mornings to festive evenings.
              </p>
              <div className="flex flex-wrap items-center gap-4 text-xs">
                <button
                  type="button"
                  onClick={startInvestorDemo}
                  className="inline-flex items-center gap-1.5 text-[#123C32] font-semibold hover:underline"
                >
                  <Play className="w-3 h-3 fill-current" />
                  13-Step Guided Tour
                </button>
                <button
                  type="button"
                  onClick={() => setOnboardingOpen(true)}
                  className="text-[#191715]/60 hover:text-[#191715] transition-colors"
                >
                  Style Onboarding →
                </button>
              </div>
            </div>
          </motion.div>

          {/* CENTER COLUMN: Turning Ring of Garment Photographs + Hanging Emerald Medallion */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.9, delay: 0.1, ease: EDITORIAL_EASE }}
            className="lg:col-span-5 flex flex-col items-center justify-center order-1 lg:order-2 py-4 lg:py-0"
          >
            <LumiereOrbitRing
              pieces={orbitPieces}
              activeId={selectedOrbitId}
              onSelect={handleOrbitSelect}
              onInspectActive={handleInspectActiveMedallion}
            />
            <p className="text-[11px] text-[#191715]/50 mt-1 tracking-wide">
              Hover to pause · Select any silhouette to inspect in the atelier medallion
            </p>
          </motion.div>

          {/* RIGHT COLUMN: Lumière Floating Quiet Italic Atelier Collection Tabs */}
          <motion.div
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.75, delay: 0.16, ease: EDITORIAL_EASE }}
            className="lg:col-span-3 flex flex-col items-start lg:items-end justify-center gap-3 order-3"
          >
            <div className="w-full max-w-[240px] space-y-2.5">
              <p className="text-[11px] tracking-[0.16em] uppercase text-[#191715]/45 lg:text-right mb-1">
                Atelier Collections
              </p>

              {pillars.map((pillar) => {
                const isActive = activePillar === pillar.key;
                return (
                  <button
                    key={pillar.key}
                    type="button"
                    onClick={() => handlePillarSelect(pillar)}
                    className={`w-full text-left lg:text-right px-4 py-3 rounded-xl border transition-all duration-200 ${
                      isActive
                        ? 'bg-[#FDFBF7] border-[#B6935A]/60 shadow-[0_14px_30px_-18px_rgba(25,23,21,0.22)]'
                        : 'bg-[#FDFBF7]/55 border-[#191715]/8 hover:bg-[#FDFBF7] hover:border-[#B6935A]/40'
                    }`}
                  >
                    <div
                      className={`font-editorial italic text-xl leading-tight ${
                        isActive ? 'text-[#123C32] font-semibold' : 'text-[#191715]/75'
                      }`}
                    >
                      {pillar.label}
                    </div>
                    <div className="text-[11px] text-[#191715]/55 mt-0.5">{pillar.caption}</div>
                  </button>
                );
              })}

              <div className="pt-2 lg:text-right">
                <button
                  type="button"
                  onClick={handleInspectActiveMedallion}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#123C32] hover:underline whitespace-nowrap"
                >
                  <span>{currentPillar.actionLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* QUIET ATELIER MARQUEE */}
      <EditorialMarquee
        items={[
          'Bengaluru Circular Atelier',
          'Local Browser AI & Size Charts',
          'Chickpet Verified Thrift Edit',
          'Occasion Couture Rentals',
          'Deterministic Colour & Fit Rubric',
          'Monetize Unworn Silhouettes',
        ]}
      />

      {/* 2. LIVE ATELIER OUTFIT COMPOSER */}
      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-10 py-20 lg:py-24">
        <EditorialReveal>
          <div className="grid lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <p className="text-xs font-medium tracking-wide text-[#123C32]">
                  01. The AI Style Atelier
                </p>
                <h2 className="font-editorial text-4xl sm:text-5xl font-normal tracking-tight leading-[1.03] text-[#191715]">
                  Your closet holds more <span className="italic text-[#123C32]">silhouettes</span> than you imagine.
                </h2>
                <p className="text-sm sm:text-[15px] text-[#191715]/68 leading-relaxed">
                  Choose any Bengaluru occasion to watch ReWear AI compose real pieces from your digital wardrobe using colour harmony, formality, and local weather intelligence.
                </p>
              </div>

              <div className="space-y-5">
                <div className="flex flex-wrap gap-2">
                  {PREVIEW_OCCASIONS.map((item, idx) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => setPreviewIdx(idx)}
                      className={`px-4 py-2 rounded-full text-xs font-medium transition-all ${
                        previewIdx === idx
                          ? 'bg-[#123C32] text-[#F6F3EC] shadow-sm'
                          : 'bg-[#EFECE4] text-[#191715]/75 hover:bg-[#E5DFD3] hover:text-[#191715]'
                      }`}
                    >
                      {item.label} · {item.style}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    openStyleLabWithPreset({
                      occasion: previewPreset.label,
                      style: previewPreset.style,
                      autoGenerate: true,
                    })
                  }
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#191715] text-[#F6F3EC] text-xs font-semibold hover:bg-[#123C32] transition-colors"
                >
                  Generate 3 Looks in AI Style Lab
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Deep Emerald & Champagne Gold Atelier Board */}
            <div className="lg:col-span-7 bg-[#123C32] text-[#F6F3EC] rounded-3xl p-6 sm:p-8 flex flex-col justify-between shadow-[0_28px_60px_-28px_rgba(18,60,50,0.6)] border border-[#B6935A]/30">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${previewPreset.label}-${previewPreset.style}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
                  className="flex flex-col justify-between h-full"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-5 border-b border-[#F6F3EC]/12">
                    <div>
                      <p className="text-xs text-[#DFC597] font-medium">
                        Live Closet Composition · {previewPreset.label}
                      </p>
                      <h3 className="font-editorial italic text-2xl sm:text-3xl font-normal mt-0.5 text-[#FDFBF7]">
                        {previewLook?.title || 'Curated Silhouette'}
                      </h3>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <div className="text-2xl font-semibold text-[#DFC597]">
                        {previewLook?.rubric.total ?? 90}/100
                      </div>
                      <div className="text-[11px] text-[#F6F3EC]/60">Harmony Score</div>
                    </div>
                  </div>

                  {previewLook && (
                    <>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 my-6">
                        {[
                          previewLook.fullBody,
                          previewLook.top,
                          previewLook.bottom,
                          previewLook.outerwear,
                          previewLook.shoes,
                          previewLook.accessory,
                        ]
                          .filter((item): item is NonNullable<typeof item> => Boolean(item))
                          .slice(0, 4)
                          .map((item, pieceIdx) => (
                            <motion.div
                              key={item.id}
                              initial={{ opacity: 0, y: 12 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.3, delay: pieceIdx * 0.05, ease: EDITORIAL_EASE }}
                              className="group rounded-2xl overflow-hidden bg-[#0E2E26] border border-[#DFC597]/18 hover:border-[#DFC597]/45 transition-colors"
                            >
                              <div className="overflow-hidden">
                                <FashionImage
                                  src={item.image}
                                  alt={item.name}
                                  className="w-full h-36 object-cover group-hover:scale-105 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                                />
                              </div>
                              <div className="p-2.5">
                                <p className="text-[10px] text-[#DFC597]/80">{item.category}</p>
                                <p className="text-xs font-medium truncate text-[#FDFBF7]">{item.name}</p>
                              </div>
                            </motion.div>
                          ))}
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-[#F6F3EC]/12">
                        <p className="text-xs text-[#F6F3EC]/78 leading-relaxed max-w-lg">
                          {previewLook.explanation}
                        </p>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {previewLook.colorPalette.map((color) => (
                            <span
                              key={color}
                              title={color}
                              className="w-5 h-5 rounded-full border border-[#DFC597]/45 transition-transform hover:scale-110"
                              style={{ backgroundColor: getColorHex(color) }}
                            />
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </EditorialReveal>
      </section>

      {/* 3. FEATURED CHICKPET THRIFT EDIT & OCCASION COUTURE RENTALS */}
      <section className="border-t border-[#191715]/8 bg-[#FDFBF7]">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-10 py-20 space-y-20">
          {/* Chickpet Thrift Edit */}
          <EditorialReveal className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium tracking-wide text-[#123C32]">
                  02. The Thrift Edit · Chickpet & Bengaluru
                </p>
                <h2 className="font-editorial text-4xl sm:text-5xl font-normal tracking-tight mt-1">
                  Archive finds, <span className="italic">gently priced.</span>
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setView('thrift')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#123C32] hover:underline whitespace-nowrap"
              >
                Browse all {thriftProducts.length} thrift pieces
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {featuredThrift.map((item) => {
                const disc = calculateDiscountPercent(item.price, item.originalPrice);
                return (
                  <article
                    key={item.id}
                    className="editorial-card group bg-[#F6F3EC]/65 rounded-2xl overflow-hidden border border-[#191715]/8 flex flex-col"
                  >
                    <div className="aspect-[3/4] overflow-hidden bg-[#EFECE4]">
                      <FashionImage
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                      />
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between gap-3 bg-[#FDFBF7]">
                      <div>
                        <p className="text-[11px] text-[#191715]/55">
                          {item.brand} · Size {item.size} · {disc}% off
                        </p>
                        <h3 className="font-editorial text-xl font-medium mt-1 line-clamp-1 text-[#191715]">
                          {item.name}
                        </h3>
                      </div>
                      <div className="flex items-center justify-between pt-2.5 border-t border-[#191715]/8">
                        <div className="flex items-baseline gap-2 tabular-nums">
                          <span className="text-sm font-semibold font-mono text-[#191715]">
                            ₹{item.price.toLocaleString('en-IN')}
                          </span>
                          <span className="text-xs line-through text-[#191715]/40 font-mono">
                            ₹{item.originalPrice.toLocaleString('en-IN')}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => addToCart(item)}
                          className="text-xs font-semibold text-[#123C32] hover:underline"
                        >
                          Add to Bag
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </EditorialReveal>

          {/* Occasion Couture Rentals */}
          <EditorialReveal className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium tracking-wide text-[#123C32]">
                  03. Rent The Look · Occasion Couture
                </p>
                <h2 className="font-editorial text-4xl sm:text-5xl font-normal tracking-tight mt-1">
                  Own the moment, <span className="italic">not the archive.</span>
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setView('rent')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#123C32] hover:underline whitespace-nowrap"
              >
                Explore {rentalProducts.length} rental looks
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {featuredRentals.map((item) => (
                <article
                  key={item.id}
                  className="editorial-card group bg-[#FDFBF7] rounded-2xl overflow-hidden border border-[#191715]/8 flex flex-col"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-[#EFECE4]">
                    <FashionImage
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <p className="text-xs text-[#191715]/55">
                        {item.occasion} · {item.brand} · Retail ₹{item.retailValue.toLocaleString('en-IN')}
                      </p>
                      <h3 className="font-editorial text-2xl font-medium mt-1 text-[#191715]">
                        {item.name}
                      </h3>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-[#191715]/8">
                      <div className="font-mono tabular-nums">
                        <span className="text-base font-semibold text-[#191715]">₹{item.pricePerDay}</span>
                        <span className="text-xs text-[#191715]/55"> / day</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setView('rent')}
                        className="px-4 py-2 rounded-full bg-[#123C32] text-[#F6F3EC] text-xs font-semibold hover:bg-[#184D3E] transition-colors"
                      >
                        Check Dates
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </EditorialReveal>
        </div>
      </section>

      {/* 4. BEFORE / AFTER TRANSFORMATION & EARNINGS ATELIER */}
      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-10 py-20 space-y-16">
        <EditorialReveal className="grid lg:grid-cols-12 gap-10 items-center">
          {/* Before & After Interactive Slider */}
          <div className="lg:col-span-6 space-y-4">
            <p className="text-xs font-medium tracking-wide text-[#123C32]">
              04. Wardrobe Transformation & Gap Finder
            </p>
            <h2 className="font-editorial text-4xl font-normal tracking-tight leading-tight">
              From disconnected basics to <span className="italic">84 coordinated looks.</span>
            </h2>
            <p className="text-sm text-[#191715]/68 leading-relaxed">
              Slide to compare an unstyled everyday piece against an AI-composed silhouette unlocked by adding a single Chickpet thrift staple.
            </p>

            <div className="rounded-3xl border border-[#B6935A]/30 bg-[#FDFBF7] p-4 sm:p-5 space-y-3.5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-medium">
                <span className="text-[#191715]/60">Before: Unstyled Basic</span>
                <span className="text-[#123C32]">After: ReWear Atelier Edit</span>
              </div>

              <div className="relative h-72 sm:h-80 rounded-2xl overflow-hidden bg-[#EFECE4] select-none">
                <FashionImage
                  src={ASSETS.heroEditorial}
                  alt="After ReWear AI curated outfit composition"
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div
                  className="absolute inset-0 overflow-hidden"
                  style={{ clipPath: `inset(0 ${100 - beforeAfterSlider}% 0 0)` }}
                >
                  <FashionImage
                    src={ASSETS.streetwearHoodie}
                    alt="Before styling casual basic outfit"
                    className="w-full h-full object-cover grayscale-[35%]"
                  />
                </div>
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-[#DFC597] shadow-lg"
                  style={{ left: `${beforeAfterSlider}%` }}
                >
                  <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#123C32] text-[#DFC597] border border-[#DFC597]/60 flex items-center justify-center shadow-lg">
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-[11px] text-[#191715]/55">Drag to compare</span>
                <input
                  type="range"
                  min={10}
                  max={90}
                  value={beforeAfterSlider}
                  onChange={(e) => setBeforeAfterSlider(Number(e.target.value))}
                  aria-label="Compare before and after AI styling"
                  className="flex-1 text-[#123C32] accent-[#123C32]"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => setView('gap-finder')}
                className="px-5 py-2.5 rounded-full bg-[#123C32] text-[#F6F3EC] text-xs font-semibold hover:bg-[#184D3E]"
              >
                Open Smart Gap Finder
              </button>
              <button
                type="button"
                onClick={() => setView('sustainability')}
                className="px-5 py-2.5 rounded-full border border-[#191715]/15 text-xs font-semibold text-[#191715] hover:bg-[#EFECE4]"
              >
                View Circular Impact
              </button>
            </div>
          </div>

          {/* Right: Deep Emerald Earnings Atelier Calculator */}
          <div className="lg:col-span-6 bg-[#123C32] text-[#F6F3EC] rounded-3xl p-6 sm:p-8 space-y-6 border border-[#B6935A]/30 shadow-[0_28px_60px_-28px_rgba(18,60,50,0.55)]">
            <div className="space-y-2">
              <p className="text-xs font-medium tracking-wide text-[#DFC597]">
                05. Turn Unworn Couture Into Monthly Income
              </p>
              <h3 className="font-editorial text-3xl sm:text-4xl font-normal text-[#FDFBF7] leading-tight">
                Let your archive pay for your <span className="italic">next season.</span>
              </h3>
              <p className="text-xs text-[#F6F3EC]/72 leading-relaxed">
                Preview net earnings after ReWear AI’s transparent {commissionRate}% platform fee.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="landing-daily" className="flex justify-between text-xs text-[#F6F3EC]/75 mb-2">
                  <span>Daily Rental Rate</span>
                  <span className="font-mono text-[#DFC597] font-semibold">₹{calcDaily}</span>
                </label>
                <input
                  id="landing-daily"
                  type="range"
                  min={80}
                  max={1200}
                  step={20}
                  value={calcDaily}
                  onChange={(e) => setCalcDaily(Number(e.target.value))}
                  className="w-full text-[#DFC597] accent-[#DFC597]"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="landing-days" className="flex justify-between text-xs text-[#F6F3EC]/75 mb-2">
                    <span>Avg. Duration</span>
                    <span className="font-mono text-[#DFC597] font-semibold">{calcDays} days</span>
                  </label>
                  <input
                    id="landing-days"
                    type="range"
                    min={1}
                    max={7}
                    value={calcDays}
                    onChange={(e) => setCalcDays(Number(e.target.value))}
                    className="w-full text-[#DFC597] accent-[#DFC597]"
                  />
                </div>
                <div>
                  <label htmlFor="landing-bookings" className="flex justify-between text-xs text-[#F6F3EC]/75 mb-2">
                    <span>Bookings / Mo</span>
                    <span className="font-mono text-[#DFC597] font-semibold">{calcBookings}x</span>
                  </label>
                  <input
                    id="landing-bookings"
                    type="range"
                    min={1}
                    max={10}
                    value={calcBookings}
                    onChange={(e) => setCalcBookings(Number(e.target.value))}
                    className="w-full text-[#DFC597] accent-[#DFC597]"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-4 border-t border-[#F6F3EC]/12">
              <div className="p-3.5 rounded-2xl bg-white/6">
                <div className="text-[11px] text-[#F6F3EC]/65">Gross / Mo</div>
                <div className="text-lg sm:text-xl font-mono font-semibold tabular-nums mt-1">
                  ₹{earnings.grossMonthly.toLocaleString('en-IN')}
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-white/6">
                <div className="text-[11px] text-[#F6F3EC]/65">Fee ({commissionRate}%)</div>
                <div className="text-lg sm:text-xl font-mono font-semibold tabular-nums mt-1 text-[#F6F3EC]/75">
                  -₹{earnings.commissionAmount.toLocaleString('en-IN')}
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#0D2C24] border border-[#DFC597]/40">
                <div className="text-[11px] text-[#DFC597]">Est. Net</div>
                <div className="text-lg sm:text-xl font-mono font-semibold tabular-nums mt-1 text-[#FDFBF7]">
                  ₹{earnings.netMonthly.toLocaleString('en-IN')}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-[11px] text-[#F6F3EC]/55">
                Illustrative pre-expense estimate (cleaning & logistics excluded).
              </p>
              <button
                type="button"
                onClick={() => setView('sell')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#DFC597] text-[#191715] text-xs font-semibold hover:bg-[#d3b47e] transition-colors whitespace-nowrap"
              >
                List a Garment
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </EditorialReveal>
      </section>

      {/* QUIET PARISIAN ATELIER FOOTER */}
      <footer className="border-t border-[#B6935A]/22 bg-[#EFECE4]/55 pb-20 lg:pb-10">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-10 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <BrandLogo size="sm" />
            <p className="text-xs text-[#191715]/58">
              Wear what you own. Buy what you need. Earn from what you don’t wear. · Chickpet, Bengaluru Pilot
            </p>
          </div>
          <div className="flex flex-wrap gap-6 text-xs font-medium text-[#191715]/70">
            <button type="button" onClick={() => setView('dashboard')} className="hover:text-[#123C32] transition-colors">
              Atelier Studio
            </button>
            <button type="button" onClick={() => setView('style-lab')} className="hover:text-[#123C32] transition-colors">
              AI Style Lab
            </button>
            <button type="button" onClick={() => setView('nearby-shops')} className="hover:text-[#123C32] transition-colors">
              Chickpet Map
            </button>
            <button type="button" onClick={() => setView('portals')} className="hover:text-[#123C32] transition-colors">
              Partner Portals
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};

export { Check, RefreshCw };
