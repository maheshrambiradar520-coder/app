import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Download,
  Flag,
  Heart,
  MapPin,
  Ruler,
  Search,
  ShoppingBag,
  Upload,
  X,
} from 'lucide-react';
import { useReWear } from '../context/ReWearContext';
import { ConditionGrade, ThriftCategory, ThriftProduct } from '../types/rewear';
import { ASSETS } from '../data/assets';
import { calculateDiscountPercent } from '../services/fashionEngine';
import { calculateRegionalSizes } from '../services/fitEngine';
import { recommendSizeFromChart } from '../services/localAiEngine';
import { matchesSmartQuery, parseSmartSearchQuery } from '../services/smartSearchEngine';
import { FashionImage } from './BrandLogo';
import { StaggerCard } from './MotionPrimitives';
import { GoogleMapsDiscovery } from './GoogleMapsDiscovery';

const THRIFT_CATEGORIES: Array<'All' | ThriftCategory> = [
  'All',
  'Vintage Finds',
  'College Essentials',
  'Old Money',
  'Streetwear',
  'Branded Shirts',
  'Premium Denim',
  'Sneakers',
  'Watches',
  'Jackets',
  'Indian Ethnic Wear',
];

const SIZES = ['All', 'S', 'M', 'L', 'XL', '30', '32', '34', 'UK 8', 'UK 9', 'One Size'];
const CONDITIONS: Array<'All' | ConditionGrade> = [
  'All',
  'Mint (Like New)',
  'Grade A (Gently Worn)',
  'Vintage Patina',
];

interface ThriftHubViewProps {
  initialTab?: 'thrift' | 'shops';
}

export const ThriftHubView: React.FC<ThriftHubViewProps> = ({ initialTab = 'thrift' }) => {
  const {
    thriftProducts,
    thriftSearchPreset,
    wishlistIds,
    toggleWishlist,
    addToCart,
    setCartOpen,
    notify,
    fitProfile,
    reportListing,
    exportWorkspaceData,
    importWorkspaceData,
  } = useReWear();

  const [activeTab, setActiveTab] = useState<'thrift' | 'shops'>(initialTab);
  const [search, setSearch] = useState(thriftSearchPreset || '');
  const [category, setCategory] = useState<'All' | ThriftCategory>('All');
  const [size, setSize] = useState('All');
  const [condition, setCondition] = useState<'All' | ConditionGrade>('All');
  const [maxPrice, setMaxPrice] = useState(3000);
  const [brandFilter, setBrandFilter] = useState('All');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [detailItem, setDetailItem] = useState<ThriftProduct | null>(null);
  const [detailPhotoIdx, setDetailPhotoIdx] = useState(0);
  const [reportReason, setReportReason] = useState('');
  const [showReportBox, setShowReportBox] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);

  const handleExportJson = () => {
    const json = exportWorkspaceData();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rewear-marketplace-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    notify('Backup Exported', 'Saved IndexedDB marketplace, wardrobe & orders as JSON.', 'success');
  };

  const regionalSizes = useMemo(() => calculateRegionalSizes(fitProfile), [fitProfile]);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (thriftSearchPreset) setSearch(thriftSearchPreset);
  }, [thriftSearchPreset]);

  const brands = useMemo(() => {
    const uniq = Array.from(new Set(thriftProducts.map((p) => p.brand))).sort();
    return ['All', ...uniq];
  }, [thriftProducts]);

  const parsedSmartQuery = useMemo(() => parseSmartSearchQuery(search), [search]);

  const filteredProducts = useMemo(() => {
    return thriftProducts.filter((p) => {
      if (category !== 'All' && p.category !== category) return false;
      if (size !== 'All' && p.size !== size) return false;
      if (condition !== 'All' && p.condition !== condition) return false;
      if (brandFilter !== 'All' && p.brand !== brandFilter) return false;
      if (p.price > maxPrice) return false;
      if (search.trim() && !matchesSmartQuery(p, parsedSmartQuery)) return false;
      return true;
    });
  }, [thriftProducts, category, size, condition, brandFilter, maxPrice, search, parsedSmartQuery]);

  const compareItems = useMemo(
    () =>
      compareIds
        .map((id) => thriftProducts.find((p) => p.id === id))
        .filter((x): x is ThriftProduct => Boolean(x)),
    [compareIds, thriftProducts],
  );

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) {
        notify('Comparison limit', 'Select up to 2 pieces to compare side by side.');
        return [prev[1], id];
      }
      return [...prev, id];
    });
  };

  const getFitMatchHint = (itemSize: string): string => {
    if (itemSize === 'One Size') return 'Universal sizing';
    if (
      itemSize === regionalSizes.topUS ||
      itemSize === regionalSizes.shoeUK ||
      `${itemSize}"` === regionalSizes.bottomWaistIn
    ) {
      return 'Matches your Fit Profile';
    }
    return `Your profile: ${regionalSizes.topUS} / ${regionalSizes.bottomWaistIn}`;
  };

  return (
    <div className="min-h-screen bg-[#F8F7F4] dark:bg-[#121212] text-[#111111] dark:text-[#F5F5F5] pt-20 pb-24 lg:pb-16 transition-colors">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Editorial Banner */}
        <section className="relative rounded-3xl overflow-hidden bg-[#111111] text-white min-h-[230px] flex items-end p-6 sm:p-10">
          <FashionImage
            src={ASSETS.boutiqueEditorial}
            alt="Curated Chickpet Bengaluru thrift boutique racks"
            className="absolute inset-0 w-full h-full object-cover opacity-50"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#111111]/94 via-[#111111]/48 to-transparent" />
          <div className="relative z-10 w-full flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#C5A46D]">
                {activeTab === 'shops'
                  ? 'Live Interactive Store Map · Chickpet Bengaluru & Pan-India'
                  : 'Chickpet Thrift Hub · Circular Fashion Marketplace'}
              </p>
              <h1 className="font-editorial text-4xl sm:text-5xl font-normal tracking-tight">
                {activeTab === 'shops' ? 'Live Fashion Store Discovery' : 'The Thrift Edit'}
              </h1>
              <p className="text-sm sm:text-base text-white/80">
                {activeTab === 'shops'
                  ? 'Discover nearby available listings, community sellers, and Bengaluru fashion hubs on OpenStreetMap + Leaflet.'
                  : 'Great style doesn’t need a great price. Persisted locally in IndexedDB with garment size-chart matching.'}
              </p>
            </div>

            <div className="flex items-center p-1 bg-white/12 backdrop-blur-md rounded-xl shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('thrift')}
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  activeTab === 'thrift' ? 'bg-[#C5A46D] text-[#111111]' : 'text-white/85 hover:text-white'
                }`}
              >
                Thrift Marketplace ({thriftProducts.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('shops')}
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                  activeTab === 'shops' ? 'bg-[#C5A46D] text-[#111111]' : 'text-white/85 hover:text-white'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
                Live Store Map
              </button>
            </div>
          </div>
        </section>

        {activeTab === 'thrift' ? (
          <>
            {/* Search & Multi-Facet Filters */}
            <section className="bg-white dark:bg-[#1A1A1A] rounded-2xl border border-[#111111]/10 dark:border-[#2E2E2E] p-5 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <div className="md:col-span-4 relative">
                  <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-45" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder='AI Smart Search: e.g. "black jacket under ₹1500" or "mint shirt size M"'
                    aria-label="AI smart search thrift products"
                    className="w-full pl-10 pr-4 py-2.5 bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/12 dark:border-[#2E2E2E] rounded-xl text-sm"
                  />
                </div>

                <div className="md:col-span-2">
                  <select
                    aria-label="Filter by size"
                    value={size}
                    onChange={(e) => setSize(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/12 dark:border-[#2E2E2E] rounded-xl text-xs font-medium"
                  >
                    {SIZES.map((s) => (
                      <option key={s} value={s}>
                        {s === 'All' ? 'All Sizes' : `Size: ${s}`}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <select
                    aria-label="Filter by brand"
                    value={brandFilter}
                    onChange={(e) => setBrandFilter(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/12 dark:border-[#2E2E2E] rounded-xl text-xs font-medium"
                  >
                    {brands.map((b) => (
                      <option key={b} value={b}>
                        {b === 'All' ? 'All Brands' : b}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <select
                    aria-label="Filter by condition"
                    value={condition}
                    onChange={(e) => setCondition(e.target.value as 'All' | ConditionGrade)}
                    className="w-full px-3 py-2.5 bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/12 dark:border-[#2E2E2E] rounded-xl text-xs font-medium"
                  >
                    {CONDITIONS.map((c) => (
                      <option key={c} value={c}>
                        {c === 'All' ? 'All Conditions' : c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2 flex flex-col justify-center">
                  <div className="flex justify-between text-[11px] font-medium mb-1">
                    <span>Max Budget</span>
                    <span className="font-mono font-bold">₹{maxPrice.toLocaleString('en-IN')}</span>
                  </div>
                  <input
                    type="range"
                    min={400}
                    max={5000}
                    step={100}
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(Number(e.target.value))}
                    aria-label="Maximum thrift budget"
                    className="w-full accent-[#176B4D]"
                  />
                </div>
              </div>

              {/* AI Smart Search Live Parsed Constraints & Quick Natural Queries */}
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                {parsedSmartQuery.maxPrice || parsedSmartQuery.color || parsedSmartQuery.size || parsedSmartQuery.conditionKeyword ? (
                  <>
                    <span className="font-semibold text-[#176B4D] dark:text-[#C5A46D]">Smart Filters:</span>
                    {parsedSmartQuery.maxPrice && (
                      <span className="px-2 py-0.5 rounded-md bg-[#176B4D]/12 text-[#176B4D] dark:text-[#9BE3C6] font-mono font-semibold">
                        Max ₹{parsedSmartQuery.maxPrice.toLocaleString('en-IN')}
                      </span>
                    )}
                    {parsedSmartQuery.color && (
                      <span className="px-2 py-0.5 rounded-md bg-[#C5A46D]/18 text-[#111111] dark:text-[#F5F5F5] capitalize font-medium">
                        Color: {parsedSmartQuery.color}
                      </span>
                    )}
                    {parsedSmartQuery.size && (
                      <span className="px-2 py-0.5 rounded-md bg-[#111111]/8 dark:bg-white/10 font-mono">
                        Size: {parsedSmartQuery.size}
                      </span>
                    )}
                    {parsedSmartQuery.conditionKeyword && (
                      <span className="px-2 py-0.5 rounded-md bg-[#111111]/8 dark:bg-white/10 capitalize">
                        Condition: {parsedSmartQuery.conditionKeyword}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setSearch('')}
                      className="text-xs underline opacity-70 hover:opacity-100 ml-1"
                    >
                      Clear
                    </button>
                  </>
                ) : (
                  <>
                    <span className="text-[#5F5F5F] dark:text-[#A3A3A3]">Try smart search:</span>
                    {[
                      'white shirt under 1000',
                      'black under 1500',
                      'mint size M',
                      'vintage denim below 1200',
                    ].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setSearch(preset)}
                        className="px-2.5 py-1 rounded-md bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/10 dark:border-[#2E2E2E] hover:border-[#176B4D] transition-colors"
                      >
                        “{preset}”
                      </button>
                    ))}
                  </>
                )}
              </div>

              {/* Category Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {THRIFT_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      category === cat
                        ? 'bg-[#176B4D] text-white'
                        : 'bg-[#F8F7F4] dark:bg-[#121212] text-[#111111]/75 dark:text-[#F5F5F5]/75'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5F5F5F] dark:text-[#A3A3A3] pt-1">
                <span className="tabular-nums">
                  Showing {filteredProducts.length} of {thriftProducts.length} thrift pieces · Stored in IndexedDB
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#111111]/15 dark:border-[#2E2E2E] hover:border-[#176B4D] font-semibold text-[#111111] dark:text-[#F5F5F5]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export JSON
                  </button>
                  <input
                    ref={importInputRef}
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
                    onClick={() => importInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#111111]/15 dark:border-[#2E2E2E] hover:border-[#176B4D] font-semibold text-[#111111] dark:text-[#F5F5F5]"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Import JSON
                  </button>
                  {compareIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setCompareModalOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#176B4D] text-white font-semibold"
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                      Compare ({compareIds.length}/2)
                    </button>
                  )}
                </div>
              </div>
            </section>

            {/* Product Grid */}
            {filteredProducts.length === 0 ? (
              <div className="py-16 text-center bg-white dark:bg-[#1A1A1A] rounded-2xl border border-[#111111]/10 dark:border-[#2E2E2E] space-y-3">
                <p className="font-editorial text-2xl">No thrift finds match those filters</p>
                <button
                  type="button"
                  onClick={() => {
                    setCategory('All');
                    setSize('All');
                    setCondition('All');
                    setBrandFilter('All');
                    setMaxPrice(5000);
                    setSearch('');
                  }}
                  className="px-4 py-2 rounded-lg bg-[#176B4D] text-white text-xs font-semibold"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {filteredProducts.map((item, idx) => {
                  const savings = calculateDiscountPercent(item.price, item.originalPrice);
                  const saved = wishlistIds.includes(item.id);
                  const compared = compareIds.includes(item.id);
                  const fitHint = getFitMatchHint(item.size);
                  const isExactFit = fitHint === 'Matches your Fit Profile';
                  return (
                    <StaggerCard key={item.id} index={idx}>
                      <article className="editorial-card group bg-white dark:bg-[#1A1A1A] rounded-2xl overflow-hidden border border-[#111111]/8 dark:border-[#2E2E2E] flex flex-col h-full">
                        <div className="relative aspect-[3/4] overflow-hidden bg-[#EFECE4] dark:bg-[#121212]">
                          <button
                            type="button"
                            onClick={() => {
                              setDetailItem(item);
                              setShowReportBox(false);
                              setReportReason('');
                            }}
                            className="w-full h-full block text-left"
                          >
                            <FashionImage
                              src={item.image}
                              alt={item.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                            />
                          </button>
                          <div className="absolute top-3 right-3 flex flex-col gap-1.5">
                            <button
                              type="button"
                              onClick={() => toggleWishlist(item.id)}
                              aria-label={`Wishlist ${item.name}`}
                              className="p-2 rounded-full bg-white/92 text-[#111111] hover:scale-105 transition-transform"
                            >
                              <Heart
                                className={`w-4 h-4 ${
                                  saved ? 'fill-red-600 text-red-600' : 'text-[#111111]/65'
                                }`}
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleCompare(item.id)}
                              aria-label={`Compare ${item.name}`}
                              className={`p-2 rounded-full transition-colors ${
                                compared
                                  ? 'bg-[#176B4D] text-white'
                                  : 'bg-white/92 text-[#111111]/70'
                              }`}
                            >
                              <ArrowLeftRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          {isExactFit && (
                            <div className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-full bg-[#176B4D]/92 text-white text-[10px] font-semibold inline-flex items-center gap-1">
                              <Ruler className="w-3 h-3" />
                              Your Size Match
                            </div>
                          )}
                        </div>

                        <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                          <div>
                            <p className="text-[11px] text-[#5F5F5F] dark:text-[#A3A3A3]">
                              {item.brand} · Size {item.size} · {savings}% off
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                setDetailItem(item);
                                setShowReportBox(false);
                              }}
                              className="text-sm font-semibold mt-1 line-clamp-1 text-left hover:underline"
                            >
                              {item.name}
                            </button>
                            <p className="text-[11px] text-[#5F5F5F] dark:text-[#A3A3A3] mt-0.5">
                              {item.condition} · {item.seller}
                            </p>
                          </div>

                          <div className="pt-3 border-t border-[#111111]/8 dark:border-[#2E2E2E] flex items-center justify-between gap-2">
                            <div className="flex items-baseline gap-2 font-mono tabular-nums">
                              <span className="text-base font-bold">
                                ₹{item.price.toLocaleString('en-IN')}
                              </span>
                              <span className="text-xs line-through opacity-45">
                                ₹{item.originalPrice.toLocaleString('en-IN')}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => addToCart(item)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-xs font-semibold hover:opacity-90"
                            >
                              <ShoppingBag className="w-3.5 h-3.5" />
                              Bag
                            </button>
                          </div>
                        </div>
                      </article>
                    </StaggerCard>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          /* LIVE GOOGLE MAPS PLATFORM STORE DISCOVERY */
          <GoogleMapsDiscovery />
        )}
      </div>

      {/* Product Detail + Fit Check + Report Modal */}
      {detailItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label={detailItem.name}
          onClick={(e) => {
            if (e.target === e.currentTarget) setDetailItem(null);
          }}
        >
          <div className="w-full max-w-2xl bg-[#F8F7F4] dark:bg-[#1A1A1A] text-[#111111] dark:text-[#F5F5F5] rounded-3xl border border-[#111111]/12 dark:border-[#2E2E2E] overflow-hidden grid md:grid-cols-12 shadow-2xl">
            <div className="md:col-span-5 bg-[#EFECE4] dark:bg-[#121212] flex flex-col">
              <div className="flex-1 min-h-[280px]">
                <FashionImage
                  src={
                    (detailItem.gallery && detailItem.gallery[detailPhotoIdx]) ||
                    detailItem.image
                  }
                  alt={detailItem.name}
                  className="w-full h-72 md:h-full object-cover"
                />
              </div>
              {(() => {
                const galleryImgs =
                  detailItem.gallery && detailItem.gallery.length > 1
                    ? detailItem.gallery
                    : [detailItem.image];
                return galleryImgs.length > 1 ? (
                  <div className="p-2 flex gap-1.5 bg-white/80 dark:bg-[#1A1A1A]">
                    {galleryImgs.map((imgSrc, gIdx) => (
                      <button
                        key={gIdx}
                        type="button"
                        onClick={() => setDetailPhotoIdx(gIdx)}
                        className={`w-12 h-14 rounded-lg overflow-hidden border-2 ${
                          detailPhotoIdx === gIdx ? 'border-[#176B4D]' : 'border-transparent opacity-70'
                        }`}
                      >
                        <FashionImage src={imgSrc} alt={`View ${gIdx + 1}`} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                ) : null;
              })()}
            </div>
            <div className="md:col-span-7 p-6 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[#176B4D] dark:text-[#C5A46D]">
                      {detailItem.brand} · {detailItem.condition}
                    </p>
                    <h2 className="font-editorial text-2xl font-medium mt-0.5">{detailItem.name}</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDetailItem(null);
                      setDetailPhotoIdx(0);
                    }}
                    aria-label="Close product details"
                    className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-xs text-[#5F5F5F] dark:text-[#A3A3A3] leading-relaxed">
                  {detailItem.description}
                </p>

                {(() => {
                  const chartRec = recommendSizeFromChart(fitProfile, detailItem.category, {
                    chestCm: detailItem.chestCm,
                    waistCm: detailItem.waistCm,
                    shoulderCm: detailItem.shoulderCm,
                  });
                  return (
                    <div className="p-3 rounded-xl bg-white dark:bg-[#121212] border border-[#111111]/8 dark:border-[#2E2E2E] text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="opacity-70">Listed Size</span>
                        <span className="font-mono font-bold">{detailItem.size}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="opacity-70">Size Chart Recommendation</span>
                        <span className="font-semibold text-[#176B4D] dark:text-[#9BE3C6]">
                          {chartRec.regionalLabel} · {chartRec.fitVerdict}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="opacity-70">Fit Profile Check</span>
                        <span>{getFitMatchHint(detailItem.size)}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="opacity-70">Seller &amp; Location</span>
                        <span>
                          {detailItem.seller} · {detailItem.location}
                        </span>
                      </div>
                    </div>
                  );
                })()}

                {showReportBox && (
                  <div className="p-3 rounded-xl bg-red-500/8 border border-red-500/25 space-y-2">
                    <input
                      type="text"
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                      placeholder="Describe issue (e.g. wrong sizing, counterfeit concern)..."
                      className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#121212] border border-red-500/30 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!reportReason.trim()) return;
                        void reportListing(detailItem.id, reportReason.trim());
                        setShowReportBox(false);
                        setReportReason('');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-red-700 text-white text-xs font-semibold"
                    >
                      Submit Report
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-2.5 pt-2 border-t border-[#111111]/8 dark:border-[#2E2E2E]">
                <div className="flex items-center justify-between">
                  <div className="font-mono">
                    <span className="text-xl font-bold">₹{detailItem.price.toLocaleString('en-IN')}</span>{' '}
                    <span className="text-xs line-through opacity-45">
                      ₹{detailItem.originalPrice.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowReportBox((s) => !s)}
                    className="inline-flex items-center gap-1 text-[11px] opacity-65 hover:opacity-100"
                  >
                    <Flag className="w-3 h-3" />
                    Report Listing
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    addToCart(detailItem);
                    setDetailItem(null);
                    setCartOpen(true);
                  }}
                  className="w-full py-2.5 rounded-xl bg-[#176B4D] text-white text-xs font-semibold hover:bg-[#135A40]"
                >
                  Add to Bag & Checkout
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Side-by-Side Comparison Modal */}
      {compareModalOpen && compareItems.length > 0 && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Compare thrift products"
        >
          <div className="w-full max-w-2xl bg-[#F8F7F4] dark:bg-[#1A1A1A] text-[#111111] dark:text-[#F5F5F5] rounded-2xl border border-[#111111]/15 dark:border-[#2E2E2E] p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-editorial font-medium">Product Comparison</h2>
              <button
                type="button"
                onClick={() => setCompareModalOpen(false)}
                aria-label="Close comparison"
                className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {compareItems.map((item) => (
                <div
                  key={item.id}
                  className="bg-white dark:bg-[#121212] rounded-xl border border-[#111111]/10 dark:border-[#2E2E2E] p-4 space-y-3"
                >
                  <FashionImage
                    src={item.image}
                    alt={item.name}
                    className="w-full h-44 rounded-lg object-cover"
                  />
                  <h3 className="text-sm font-bold">{item.name}</h3>
                  <div className="text-xs space-y-1.5 opacity-80">
                    <div>Brand: <strong>{item.brand}</strong></div>
                    <div>Size: <strong>{item.size}</strong></div>
                    <div>Condition: <strong>{item.condition}</strong></div>
                    <div>
                      Price: <strong className="font-mono">₹{item.price}</strong>{' '}
                      <span className="line-through opacity-50">₹{item.originalPrice}</span>
                    </div>
                    <div>Savings: <strong className="text-[#176B4D] dark:text-[#9BE3C6]">{calculateDiscountPercent(item.price, item.originalPrice)}%</strong></div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      addToCart(item);
                      setCompareModalOpen(false);
                      setCartOpen(true);
                    }}
                    className="w-full py-2 rounded-lg bg-[#176B4D] text-white text-xs font-semibold"
                  >
                    Add to Bag
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
