import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Heart,
  Link2,
  MapPin,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Store,
} from 'lucide-react';
import { useReWear } from '../context/ReWearContext';
import { analyzeWardrobeGaps, calculateDiscountPercent } from '../services/fashionEngine';
import { getColorHex } from '../data/assets';
import { FashionImage } from './BrandLogo';

export const GapFinderView: React.FC = () => {
  const {
    wardrobe,
    thriftProducts,
    rentalProducts,
    openThriftWithFilter,
    setView,
    addToCart,
    toggleWishlist,
    wishlistIds,
    notify,
  } = useReWear();

  const gaps = useMemo(
    () => analyzeWardrobeGaps(wardrobe, thriftProducts, rentalProducts),
    [wardrobe, thriftProducts, rentalProducts],
  );

  const [selectedGapIdx, setSelectedGapIdx] = useState(0);
  const activeGap = gaps[selectedGapIdx] || gaps[0];

  const matchingThrift = useMemo(() => {
    if (!activeGap) return [];
    return activeGap.matchingThriftIds
      .map((id) => thriftProducts.find((p) => p.id === id))
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [activeGap, thriftProducts]);

  const matchingRentals = useMemo(() => {
    if (!activeGap) return [];
    return activeGap.matchingRentalIds
      .map((id) => rentalProducts.find((r) => r.id === id))
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [activeGap, rentalProducts]);

  const totalOutfitsUnlockable = gaps.reduce((sum, g) => sum + g.outfitsUnlocked, 0);

  return (
    <div className="min-h-screen bg-[#F8F7F4] dark:bg-[#121212] text-[#111111] dark:text-[#F5F5F5] pt-20 pb-24 lg:pb-16 transition-colors">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#111111]/10 dark:border-[#2E2E2E]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#176B4D] dark:text-[#C5A46D]">
              Wardrobe Gap Finder · Real Combination Math
            </p>
            <h1 className="font-editorial text-4xl sm:text-5xl font-normal tracking-tight mt-1">
              Unlock Your Wardrobe
            </h1>
            <p className="text-sm text-[#5F5F5F] dark:text-[#A3A3A3] mt-1.5 max-w-2xl">
              Instead of buying random trends, ReWear AI calculates the exact missing garments that multiply your existing {wardrobe.length} owned items — then connects you to real listings and nearby stores.
            </p>
          </div>
          <div className="px-5 py-3.5 rounded-2xl bg-[#123C32] text-[#F8F7F4] border border-[#C5A46D]/30 flex items-center gap-4">
            <div>
              <div className="text-2xl font-bold font-mono text-[#C5A46D] tabular-nums">
                +{totalOutfitsUnlockable}
              </div>
              <div className="text-[11px] text-white/75">Outfits Unlockable</div>
            </div>
            <div className="h-8 w-px bg-white/15" />
            <div>
              <div className="text-2xl font-bold font-mono tabular-nums">
                {gaps.length}
              </div>
              <div className="text-[11px] text-white/75">High-Impact Gaps</div>
            </div>
          </div>
        </div>

        {gaps.length === 0 ? (
          <div className="bg-white dark:bg-[#1A1A1A] rounded-3xl border border-[#111111]/10 dark:border-[#2E2E2E] p-12 text-center space-y-3">
            <Sparkles className="w-8 h-8 mx-auto text-[#176B4D] dark:text-[#C5A46D]" />
            <h2 className="font-editorial text-2xl font-medium">Core Capsule Anchors Complete</h2>
            <p className="text-sm text-[#5F5F5F] dark:text-[#A3A3A3] max-w-md mx-auto">
              Every major foundation anchor is already inside your digital wardrobe. Head to The AI Style Lab to generate fresh looks!
            </p>
            <button
              type="button"
              onClick={() => setView('style-lab')}
              className="px-5 py-2.5 rounded-xl bg-[#176B4D] text-white text-xs font-bold"
            >
              Open AI Style Lab
            </button>
          </div>
        ) : (
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            {/* Left Gap Selector List */}
            <div className="lg:col-span-4 space-y-3">
              {gaps.map((gap, idx) => {
                const selected = idx === selectedGapIdx;
                return (
                  <button
                    key={gap.id}
                    type="button"
                    onClick={() => setSelectedGapIdx(idx)}
                    className={`w-full text-left p-5 rounded-2xl border transition-all ${
                      selected
                        ? 'bg-[#123C32] text-[#F8F7F4] border-[#C5A46D]/40'
                        : 'bg-white dark:bg-[#1A1A1A] border-[#111111]/10 dark:border-[#2E2E2E] hover:border-[#176B4D]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p
                          className={`text-[11px] font-semibold ${
                            selected ? 'text-[#C5A46D]' : 'text-[#176B4D] dark:text-[#C5A46D]'
                          }`}
                        >
                          Missing {gap.category}
                        </p>
                        <h2 className="font-editorial text-lg font-medium mt-0.5">
                          {gap.missingItemName}
                        </h2>
                      </div>
                      <span
                        className={`font-mono text-sm font-bold tabular-nums shrink-0 ${
                          selected ? 'text-[#C5A46D]' : 'text-[#176B4D] dark:text-[#C5A46D]'
                        }`}
                      >
                        +{gap.outfitsUnlocked} looks
                      </span>
                    </div>
                    <p
                      className={`text-xs mt-2 line-clamp-2 ${
                        selected ? 'text-white/75' : 'text-[#5F5F5F] dark:text-[#A3A3A3]'
                      }`}
                    >
                      {gap.reason}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Right Interactive Connection Studio */}
            {activeGap && (
              <div className="lg:col-span-8 space-y-6">
                <section className="bg-white dark:bg-[#1A1A1A] rounded-3xl border border-[#111111]/10 dark:border-[#2E2E2E] p-6 sm:p-8 space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#111111]/10 dark:border-[#2E2E2E]">
                    <div>
                      <p className="text-xs font-semibold text-[#176B4D] dark:text-[#C5A46D]">
                        You’re missing a {activeGap.missingItemName.toLowerCase()}
                      </p>
                      <h2 className="font-editorial text-2xl sm:text-3xl font-medium mt-1">
                        Unlocks {activeGap.outfitsUnlocked} Valid Outfit Combinations
                      </h2>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className="w-6 h-6 rounded-full border border-black/15"
                        style={{ backgroundColor: getColorHex(activeGap.color) }}
                      />
                      <span className="text-xs font-semibold">{activeGap.color} Anchor</span>
                    </div>
                  </div>

                  <p className="text-sm text-[#5F5F5F] dark:text-[#A3A3A3] leading-relaxed">
                    {activeGap.reason}
                  </p>

                  {/* Owned Compatibility Matrix */}
                  <div className="rounded-2xl bg-[#F8F7F4] dark:bg-[#121212] p-5 space-y-4">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="inline-flex items-center gap-1.5 text-[#176B4D] dark:text-[#C5A46D]">
                        <Link2 className="w-4 h-4" />
                        Pairs directly with {activeGap.compatibleWardrobeItems.length} garments you already own
                      </span>
                      <span className="font-mono opacity-65 tabular-nums">
                        Est. Retail: ₹{activeGap.estimatedNewBudget.toLocaleString('en-IN')}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {activeGap.compatibleWardrobeItems.slice(0, 4).map((owned) => (
                        <div
                          key={owned.id}
                          className="bg-white dark:bg-[#1A1A1A] rounded-xl overflow-hidden border border-[#111111]/8 dark:border-[#2E2E2E]"
                        >
                          <FashionImage
                            src={owned.image}
                            alt={owned.name}
                            className="w-full h-32 object-cover"
                          />
                          <div className="p-2.5">
                            <p className="text-[10px] opacity-60">{owned.category}</p>
                            <p className="text-xs font-semibold truncate">{owned.name}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Hyperlocal + Marketplace Actions */}
                  <div className="flex flex-wrap gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => openThriftWithFilter(activeGap.color)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#176B4D] text-white text-xs font-bold hover:bg-[#135A40]"
                    >
                      <Store className="w-3.5 h-3.5" />
                      Find Thrift (from ₹{matchingThrift[0]?.price || 400})
                    </button>
                    <button
                      type="button"
                      onClick={() => setView('nearby-shops')}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-xs font-semibold"
                    >
                      <MapPin className="w-3.5 h-3.5 text-[#C5A46D]" />
                      Find Nearby Stores (OpenStreetMap)
                    </button>
                    <button
                      type="button"
                      onClick={() => setView('rent')}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#111111]/20 dark:border-[#2E2E2E] text-xs font-semibold hover:border-[#176B4D]"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Rent Instead
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        notify(
                          'Retail Benchmark',
                          `Estimated new retail price for ${activeGap.missingItemName} is ₹${activeGap.estimatedNewBudget.toLocaleString('en-IN')}. Thrift saves up to 80%.`,
                        )
                      }
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#111111]/20 dark:border-[#2E2E2E] text-xs font-semibold"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      Retail ₹{activeGap.estimatedNewBudget.toLocaleString('en-IN')}
                    </button>
                    {matchingThrift[0] && (
                      <button
                        type="button"
                        onClick={() => {
                          toggleWishlist(matchingThrift[0].id);
                          notify('Wishlist updated', `${matchingThrift[0].name} saved to your wishlist.`);
                        }}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#111111]/20 dark:border-[#2E2E2E] text-xs font-semibold"
                      >
                        <Heart
                          className={`w-3.5 h-3.5 ${
                            wishlistIds.includes(matchingThrift[0].id) ? 'fill-red-600 text-red-600' : ''
                          }`}
                        />
                        Wishlist
                      </button>
                    )}
                  </div>
                </section>

                {/* Direct Connected Marketplace Solutions */}
                <div className="grid md:grid-cols-2 gap-6">
                  <section className="bg-white dark:bg-[#1A1A1A] rounded-3xl border border-[#111111]/10 dark:border-[#2E2E2E] p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-editorial text-lg font-medium">Chickpet Thrift Alternatives</h3>
                      <span className="text-[11px] text-[#176B4D] dark:text-[#C5A46D] font-semibold">Best Value</span>
                    </div>
                    {matchingThrift.length === 0 ? (
                      <p className="text-xs text-[#5F5F5F] dark:text-[#A3A3A3]">
                        Explore the full Chickpet Thrift Edit for similar silhouettes.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {matchingThrift.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center gap-3 pb-3 border-b border-[#111111]/8 dark:border-[#2E2E2E] last:border-b-0 last:pb-0"
                          >
                            <FashionImage
                              src={item.image}
                              alt={item.name}
                              className="w-14 h-16 rounded-xl object-cover shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold truncate">{item.name}</p>
                              <p className="text-[11px] opacity-60">
                                {item.brand} · Size {item.size}
                              </p>
                              <p className="text-xs font-mono font-bold mt-0.5 tabular-nums">
                                ₹{item.price}{' '}
                                <span className="text-[#176B4D] dark:text-[#C5A46D] font-normal">
                                  ({calculateDiscountPercent(item.price, item.originalPrice)}% off)
                                </span>
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => addToCart(item)}
                              className="px-3 py-1.5 rounded-lg bg-[#176B4D] text-white text-xs font-semibold"
                            >
                              Add
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  <section className="bg-white dark:bg-[#1A1A1A] rounded-3xl border border-[#111111]/10 dark:border-[#2E2E2E] p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-editorial text-lg font-medium">Rent Instead (Short-Term)</h3>
                      <span className="text-[11px] opacity-60">Zero Ownership</span>
                    </div>
                    {matchingRentals.length === 0 ? (
                      <div className="space-y-2">
                        <p className="text-xs text-[#5F5F5F] dark:text-[#A3A3A3]">
                          Great everyday staples are usually smarter to thrift, while formal outerwear shines on rental.
                        </p>
                        <button
                          type="button"
                          onClick={() => setView('rent')}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#176B4D] dark:text-[#C5A46D] hover:underline"
                        >
                          Browse all rentals <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {matchingRentals.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center gap-3 pb-3 border-b border-[#111111]/8 dark:border-[#2E2E2E] last:border-b-0 last:pb-0"
                          >
                            <FashionImage
                              src={item.image}
                              alt={item.name}
                              className="w-14 h-16 rounded-xl object-cover shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold truncate">{item.name}</p>
                              <p className="text-[11px] opacity-60">{item.occasion}</p>
                              <p className="text-xs font-mono font-bold mt-0.5 tabular-nums">
                                ₹{item.pricePerDay}/day
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setView('rent')}
                              className="px-3 py-1.5 rounded-lg border border-[#111111]/20 dark:border-[#2E2E2E] text-xs font-semibold hover:bg-[#176B4D] hover:text-white transition-colors"
                            >
                              Rent
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
