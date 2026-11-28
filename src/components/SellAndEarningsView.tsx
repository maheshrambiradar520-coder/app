import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Check,
  CheckCircle2,
  Edit3,
  IndianRupee,
  Loader2,
  PauseCircle,
  PlayCircle,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useReWear } from '../context/ReWearContext';
import { ConditionGrade, SellerListing, ThriftCategory } from '../types/rewear';
import { ASSETS } from '../data/assets';
import { MONTHLY_EARNINGS_SERIES } from '../data/demoData';
import { calculateEarnings } from '../services/fashionEngine';
import { suggestListingLocally } from '../services/geminiService';
import { FashionImage } from './BrandLogo';

const LISTING_CATEGORIES: ThriftCategory[] = [
  'Old Money',
  'Branded Shirts',
  'Premium Denim',
  'Streetwear',
  'Jackets',
  'Sneakers',
  'Watches',
  'Indian Ethnic Wear',
  'Vintage Finds',
  'College Essentials',
];

const CONDITIONS: ConditionGrade[] = [
  'Mint (Like New)',
  'Grade A (Gently Worn)',
  'Vintage Patina',
];

export const SellAndEarningsView: React.FC = () => {
  const {
    sellerListings,
    sellPrefillItem,
    clearSellPrefill,
    addSellerListing,
    updateSellerListing,
    deleteSellerListing,
    customerOffers,
    respondToOffer,
    commissionRate,
    bookings,
    geminiConfigured,
    cloudSynced,
    notify,
  } = useReWear();

  // Earnings Calculator Controls
  const [dailyRate, setDailyRate] = useState(400);
  const [durationDays, setDurationDays] = useState(3);
  const [monthlyBookings, setMonthlyBookings] = useState(4);
  const [calcCommission, setCalcCommission] = useState(commissionRate);

  // Listing Creation / Edit Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ThriftCategory>('Old Money');
  const [brand, setBrand] = useState('');
  const [condition, setCondition] = useState<ConditionGrade>('Mint (Like New)');
  const [originalPrice, setOriginalPrice] = useState(4500);
  const [salePrice, setSalePrice] = useState(1450);
  const [rentalPricePerDay, setRentalPricePerDay] = useState(250);
  const [deposit, setDeposit] = useState(750);
  const [size, setSize] = useState('M');
  const [chestCm, setChestCm] = useState('');
  const [lengthCm, setLengthCm] = useState('');
  const [visibleDefects, setVisibleDefects] = useState('');
  const [pickupLocation, setPickupLocation] = useState('Indiranagar, Bengaluru');
  const [description, setDescription] = useState('');
  const [listingType, setListingType] = useState<'Sale' | 'Rent' | 'Sale & Rent'>('Sale & Rent');
  const [image, setImage] = useState<string>(ASSETS.camelBlazer);
  const [aiLoading, setAiLoading] = useState(false);
  const [pricingNote, setPricingNote] = useState('');
  const [formError, setFormError] = useState('');

  const fileRef = useRef<HTMLInputElement>(null);

  // Pre-fill when launched from an unused Digital Wardrobe item
  useEffect(() => {
    if (!sellPrefillItem) return;
    setEditingId(null);
    setName(sellPrefillItem.name);
    setBrand(sellPrefillItem.brand);
    setSize(sellPrefillItem.size);
    setImage(sellPrefillItem.image);
    if (sellPrefillItem.purchasePrice) {
      setOriginalPrice(sellPrefillItem.purchasePrice);
      setSalePrice(Math.max(300, Math.round((sellPrefillItem.purchasePrice * 0.35) / 50) * 50));
    }
    if (sellPrefillItem.chestCm) setChestCm(String(sellPrefillItem.chestCm));
    if (sellPrefillItem.lengthCm) setLengthCm(String(sellPrefillItem.lengthCm));
    setDescription(
      `Pre-loved ${sellPrefillItem.color} ${sellPrefillItem.name} (${sellPrefillItem.brand}) in size ${sellPrefillItem.size}. Worn only ${sellPrefillItem.wornCount}x from my digital wardrobe.`,
    );
    clearSellPrefill();
  }, [sellPrefillItem, clearSellPrefill]);

  const calc = useMemo(
    () => calculateEarnings(dailyRate, durationDays, monthlyBookings, calcCommission),
    [dailyRate, durationDays, monthlyBookings, calcCommission],
  );

  const acceptedOfferRevenue = customerOffers
    .filter((o) => o.status === 'Accepted')
    .reduce((sum, o) => sum + o.offerAmount, 0);

  const activeListingsCount = sellerListings.filter((l) => l.status === 'Active').length;
  const bookingBonus = Math.max(0, bookings.length - 2) * 800;
  const grossTotal = 27800 + acceptedOfferRevenue + bookingBonus;
  const totalCommission = Math.round(grossTotal * (commissionRate / 100));
  const netTotal = grossTotal - totalCommission;

  const chartData = useMemo(
    () =>
      MONTHLY_EARNINGS_SERIES.map((pt, idx) =>
        idx === MONTHLY_EARNINGS_SERIES.length - 1
          ? {
              ...pt,
              rental: pt.rental + bookingBonus,
              resale: pt.resale + acceptedOfferRevenue,
            }
          : pt,
      ),
    [bookingBonus, acceptedOfferRevenue],
  );

  const startEditingListing = (listing: SellerListing) => {
    setEditingId(listing.id);
    setName(listing.name);
    setCategory(listing.category);
    setBrand(listing.brand);
    setCondition(listing.condition);
    setOriginalPrice(listing.originalPrice);
    setSalePrice(listing.salePrice);
    setRentalPricePerDay(listing.rentalPricePerDay || 250);
    setDeposit(listing.deposit || Math.max(500, (listing.rentalPricePerDay || 250) * 3));
    setSize(listing.size);
    setChestCm(listing.chestCm ? String(listing.chestCm) : '');
    setLengthCm(listing.lengthCm ? String(listing.lengthCm) : '');
    setVisibleDefects(listing.visibleDefects || '');
    setPickupLocation(listing.pickupLocation);
    setDescription(listing.description);
    setListingType(listing.listingType);
    setImage(listing.image);
    setFormError('');
    window.scrollTo({ top: 400, behavior: 'smooth' });
  };

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setBrand('');
    setDescription('');
    setChestCm('');
    setLengthCm('');
    setVisibleDefects('');
    setPricingNote('');
    setFormError('');
  };

  const handleGeminiSuggest = async () => {
    if (!name.trim()) {
      setFormError('Enter a garment name first so ReWear Local AI can suggest copy & pricing.');
      return;
    }
    setFormError('');
    setAiLoading(true);
    const res = await suggestListingLocally({
      name: name.trim(),
      category,
      brand: brand.trim(),
      condition,
      originalPrice,
    });
    setDescription(res.suggestion.description);
    setSalePrice(res.suggestion.suggestedResalePrice);
    setRentalPricePerDay(res.suggestion.suggestedRentalPrice);
    setDeposit(Math.max(500, res.suggestion.suggestedRentalPrice * 3));
    setPricingNote(res.suggestion.pricingAssumption);
    setAiLoading(false);
    notify('Local Listing Draft Ready', 'Review and adjust before publishing to IndexedDB & Map.', 'success');
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !description.trim()) {
      setFormError('Please enter both product name and description.');
      return;
    }
    if (salePrice <= 0 && listingType !== 'Rent') {
      setFormError('Expected sale price must be greater than ₹0.');
      return;
    }
    setFormError('');

    const payload = {
      name: name.trim(),
      category,
      brand: brand.trim() || 'Personal Closet',
      condition,
      originalPrice,
      salePrice,
      rentalPricePerDay: listingType === 'Sale' ? undefined : rentalPricePerDay,
      deposit: listingType === 'Sale' ? undefined : deposit,
      size,
      chestCm: Number(chestCm) > 0 ? Number(chestCm) : undefined,
      lengthCm: Number(lengthCm) > 0 ? Number(lengthCm) : undefined,
      visibleDefects: visibleDefects.trim() || undefined,
      description: description.trim(),
      pickupLocation,
      image,
      listingType,
    };

    if (editingId) {
      updateSellerListing(editingId, payload);
    } else {
      addSellerListing(payload);
    }

    resetForm();
  };

  return (
    <div className="min-h-screen bg-[#F8F7F4] dark:bg-[#121212] text-[#111111] dark:text-[#F5F5F5] pt-20 pb-24 lg:pb-16 transition-colors">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#111111]/10 dark:border-[#2E2E2E]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#176B4D] dark:text-[#C5A46D]">
              Wardrobe Monetization & Seller Studio · {cloudSynced ? 'Firestore Live' : 'Local Session'}
            </p>
            <h1 className="font-editorial text-4xl sm:text-5xl font-normal tracking-tight mt-1">
              Turn Unused Clothes Into Earnings
            </h1>
            <p className="text-sm text-[#5F5F5F] dark:text-[#A3A3A3] mt-1">
              Publish, edit, pause, or mark garments sold across The Thrift Edit & Rent The Look.
            </p>
          </div>
          <div className="text-xs text-[#5F5F5F] dark:text-[#A3A3A3] font-mono">
            Platform Commission: <strong className="text-[#176B4D] dark:text-[#C5A46D]">{commissionRate}%</strong>
          </div>
        </div>

        {/* FINANCIAL OVERVIEW METRIC STRIP */}
        <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { label: 'Gross (Demo)', value: `₹${grossTotal.toLocaleString('en-IN')}` },
            { label: 'This Month', value: `₹${(4800 + bookingBonus + acceptedOfferRevenue).toLocaleString('en-IN')}` },
            { label: 'Active Listings', value: `${activeListingsCount}` },
            { label: 'Rental Bookings', value: `${bookings.length}` },
            { label: `Commission (${commissionRate}%)`, value: `-₹${totalCommission.toLocaleString('en-IN')}` },
            { label: 'Net Earnings', value: `₹${netTotal.toLocaleString('en-IN')}`, highlight: true },
          ].map((stat) => (
            <div
              key={stat.label}
              className={`p-4 rounded-2xl border ${
                stat.highlight
                  ? 'bg-[#123C32] text-[#F8F7F4] border-[#C5A46D]/40'
                  : 'bg-white dark:bg-[#1A1A1A] border-[#111111]/10 dark:border-[#2E2E2E]'
              }`}
            >
              <div className={`text-[11px] ${stat.highlight ? 'text-[#C5A46D]' : 'text-[#5F5F5F] dark:text-[#A3A3A3]'}`}>
                {stat.label}
              </div>
              <div className="text-xl font-bold font-mono tabular-nums mt-1">
                {stat.value}
              </div>
            </div>
          ))}
        </section>

        {/* INTERACTIVE EARNINGS CALCULATOR + REVENUE CHART */}
        <section className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-[#111111] text-[#F8F7F4] rounded-3xl p-6 space-y-5 border border-[#C5A46D]/25">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#C5A46D]">
                  Interactive Earnings Calculator
                </p>
                <h2 className="font-editorial text-2xl font-normal mt-0.5">
                  Model Your Rental Income
                </h2>
              </div>
              <IndianRupee className="w-5 h-5 text-[#C5A46D]" />
            </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="sell-daily" className="flex justify-between text-xs text-white/75 mb-1.5">
                  <span>Rental Rate / Day</span>
                  <span className="font-mono font-bold text-white">₹{dailyRate}</span>
                </label>
                <input
                  id="sell-daily"
                  type="range"
                  min={80}
                  max={1200}
                  step={20}
                  value={dailyRate}
                  onChange={(e) => setDailyRate(Number(e.target.value))}
                  className="w-full accent-[#C5A46D]"
                />
              </div>

              <div>
                <label htmlFor="sell-duration" className="flex justify-between text-xs text-white/75 mb-1.5">
                  <span>Rental Duration</span>
                  <span className="font-mono font-bold text-white">{durationDays} days</span>
                </label>
                <input
                  id="sell-duration"
                  type="range"
                  min={1}
                  max={7}
                  value={durationDays}
                  onChange={(e) => setDurationDays(Number(e.target.value))}
                  className="w-full accent-[#C5A46D]"
                />
              </div>

              <div>
                <label htmlFor="sell-bookings" className="flex justify-between text-xs text-white/75 mb-1.5">
                  <span>Monthly Bookings</span>
                  <span className="font-mono font-bold text-white">{monthlyBookings} / month</span>
                </label>
                <input
                  id="sell-bookings"
                  type="range"
                  min={1}
                  max={12}
                  value={monthlyBookings}
                  onChange={(e) => setMonthlyBookings(Number(e.target.value))}
                  className="w-full accent-[#C5A46D]"
                />
              </div>

              <div>
                <label htmlFor="sell-comm" className="flex justify-between text-xs text-white/75 mb-1.5">
                  <span>Platform Commission</span>
                  <span className="font-mono font-bold text-white">{calcCommission}%</span>
                </label>
                <input
                  id="sell-comm"
                  type="range"
                  min={5}
                  max={30}
                  value={calcCommission}
                  onChange={(e) => setCalcCommission(Number(e.target.value))}
                  className="w-full accent-[#C5A46D]"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-white/10 space-y-2 text-xs font-mono tabular-nums">
              <div className="flex justify-between text-white/70">
                <span>Gross Income</span>
                <span>₹{calc.grossMonthly.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-white/60">
                <span>Platform Commission ({calcCommission}%)</span>
                <span>-₹{calc.commissionAmount.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-[#C5A46D] pt-2 border-t border-white/10">
                <span>Net Monthly Income</span>
                <span>₹{calc.netMonthly.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-white/55 text-[11px]">
                <span>Annualized Net Projection</span>
                <span>₹{calc.projectedAnnualNet.toLocaleString('en-IN')} / yr</span>
              </div>
            </div>
          </div>

          {/* Revenue Chart */}
          <div className="lg:col-span-7 bg-white dark:bg-[#1A1A1A] rounded-3xl border border-[#111111]/10 dark:border-[#2E2E2E] p-6 flex flex-col justify-between">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="font-editorial text-xl font-medium">
                  6-Month Closet Revenue (Demonstration Projection)
                </h2>
                <p className="text-xs text-[#5F5F5F] dark:text-[#A3A3A3]">
                  Combined Bengaluru rental payouts and thrift resale revenue (₹)
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#176B4D]" />
                  Rental
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#C5A46D]" />
                  Resale
                </span>
              </div>
            </div>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="rentalGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#176B4D" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#176B4D" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="resaleGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#C5A46D" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#C5A46D" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.2)" />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#888' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#888' }} tickFormatter={(v) => `₹${v}`} />
                  <Tooltip
                    formatter={(value) => [`₹${Number(value ?? 0).toLocaleString('en-IN')}`, '']}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid rgba(128,128,128,0.2)',
                      fontSize: '12px',
                      backgroundColor: '#1A1A1A',
                      color: '#F5F5F5',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="rental"
                    name="Rental Income"
                    stroke="#176B4D"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#rentalGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="resale"
                    name="Resale Revenue"
                    stroke="#C5A46D"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#resaleGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        {/* LISTING WIZARD + FULL LISTING MANAGEMENT */}
        <section className="grid lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handlePublish}
            className="lg:col-span-6 bg-white dark:bg-[#1A1A1A] rounded-3xl border border-[#111111]/10 dark:border-[#2E2E2E] p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-editorial text-2xl font-medium">
                  {editingId ? 'Edit Marketplace Listing' : 'Sell or Rent an Item'}
                </h2>
                <p className="text-xs text-[#5F5F5F] dark:text-[#A3A3A3]">
                  Review AI pricing suggestions before publishing live.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-3 py-2 rounded-xl border border-[#111111]/15 dark:border-[#2E2E2E] text-xs font-semibold"
                  >
                    Cancel Edit
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleGeminiSuggest}
                  disabled={aiLoading}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#176B4D] text-white text-xs font-semibold hover:bg-[#135A40]"
                >
                  {aiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  AI Copy & Price
                </button>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <FashionImage
                src={image}
                alt="Listing preview"
                className="w-20 h-24 rounded-xl object-cover shrink-0 bg-[#EFECE4] dark:bg-[#222222]"
              />
              <div className="space-y-2 flex-1">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => setImage(String(reader.result || ''));
                    reader.readAsDataURL(file);
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#111111]/15 dark:border-[#2E2E2E] text-xs font-semibold hover:bg-[#F8F7F4] dark:hover:bg-white/5"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Upload Garment Photo
                </button>
                <div className="flex gap-1.5">
                  {(['Sale & Rent', 'Sale', 'Rent'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setListingType(t)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                        listingType === t
                          ? 'bg-[#176B4D] text-white'
                          : 'bg-[#F8F7F4] dark:bg-[#121212] text-[#5F5F5F] dark:text-[#A3A3A3]'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="list-name" className="block text-xs font-semibold mb-1">
                  Product Name *
                </label>
                <input
                  id="list-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Tailored Linen Blazer"
                  className="w-full px-3 py-2 bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/12 dark:border-[#2E2E2E] rounded-xl text-sm"
                />
              </div>
              <div>
                <label htmlFor="list-brand" className="block text-xs font-semibold mb-1">
                  Brand
                </label>
                <input
                  id="list-brand"
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="e.g. Massimo Dutti"
                  className="w-full px-3 py-2 bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/12 dark:border-[#2E2E2E] rounded-xl text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="list-cat" className="block text-xs font-semibold mb-1">
                  Category
                </label>
                <select
                  id="list-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ThriftCategory)}
                  className="w-full px-2.5 py-2 bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/12 dark:border-[#2E2E2E] rounded-xl text-xs"
                >
                  {LISTING_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="list-cond" className="block text-xs font-semibold mb-1">
                  Condition
                </label>
                <select
                  id="list-cond"
                  value={condition}
                  onChange={(e) => setCondition(e.target.value as ConditionGrade)}
                  className="w-full px-2.5 py-2 bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/12 dark:border-[#2E2E2E] rounded-xl text-xs"
                >
                  {CONDITIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="list-size" className="block text-xs font-semibold mb-1">
                  Size
                </label>
                <input
                  id="list-size"
                  type="text"
                  value={size}
                  onChange={(e) => setSize(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/12 dark:border-[#2E2E2E] rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div>
                <label htmlFor="list-orig" className="block text-xs font-semibold mb-1">
                  Retail (₹)
                </label>
                <input
                  id="list-orig"
                  type="number"
                  value={originalPrice}
                  onChange={(e) => setOriginalPrice(Number(e.target.value) || 0)}
                  className="w-full px-2.5 py-2 bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/12 dark:border-[#2E2E2E] rounded-xl text-xs font-mono"
                />
              </div>
              <div>
                <label htmlFor="list-sale" className="block text-xs font-semibold mb-1">
                  Sale (₹)
                </label>
                <input
                  id="list-sale"
                  type="number"
                  value={salePrice}
                  onChange={(e) => setSalePrice(Number(e.target.value) || 0)}
                  className="w-full px-2.5 py-2 bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/12 dark:border-[#2E2E2E] rounded-xl text-xs font-mono"
                />
              </div>
              <div>
                <label htmlFor="list-rent" className="block text-xs font-semibold mb-1">
                  Rent/Day (₹)
                </label>
                <input
                  id="list-rent"
                  type="number"
                  value={rentalPricePerDay}
                  onChange={(e) => setRentalPricePerDay(Number(e.target.value) || 0)}
                  className="w-full px-2.5 py-2 bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/12 dark:border-[#2E2E2E] rounded-xl text-xs font-mono"
                />
              </div>
              <div>
                <label htmlFor="list-deposit" className="block text-xs font-semibold mb-1">
                  Deposit (₹)
                </label>
                <input
                  id="list-deposit"
                  type="number"
                  value={deposit}
                  onChange={(e) => setDeposit(Number(e.target.value) || 0)}
                  className="w-full px-2.5 py-2 bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/12 dark:border-[#2E2E2E] rounded-xl text-xs font-mono"
                />
              </div>
            </div>

            {/* Garment Measurements & Defects */}
            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label htmlFor="list-chest" className="block text-xs font-semibold mb-1">
                  Chest (cm)
                </label>
                <input
                  id="list-chest"
                  type="number"
                  value={chestCm}
                  onChange={(e) => setChestCm(e.target.value)}
                  placeholder="Optional"
                  className="w-full px-3 py-2 bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/12 dark:border-[#2E2E2E] rounded-xl text-xs font-mono"
                />
              </div>
              <div>
                <label htmlFor="list-length" className="block text-xs font-semibold mb-1">
                  Length (cm)
                </label>
                <input
                  id="list-length"
                  type="number"
                  value={lengthCm}
                  onChange={(e) => setLengthCm(e.target.value)}
                  placeholder="Optional"
                  className="w-full px-3 py-2 bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/12 dark:border-[#2E2E2E] rounded-xl text-xs font-mono"
                />
              </div>
              <div>
                <label htmlFor="list-defects" className="block text-xs font-semibold mb-1">
                  Visible Defects
                </label>
                <input
                  id="list-defects"
                  type="text"
                  value={visibleDefects}
                  onChange={(e) => setVisibleDefects(e.target.value)}
                  placeholder="None"
                  className="w-full px-3 py-2 bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/12 dark:border-[#2E2E2E] rounded-xl text-xs"
                />
              </div>
            </div>

            <div>
              <label htmlFor="list-pickup" className="block text-xs font-semibold mb-1">
                Approximate Pickup Neighbourhood (Never expose private home address)
              </label>
              <input
                id="list-pickup"
                type="text"
                value={pickupLocation}
                onChange={(e) => setPickupLocation(e.target.value)}
                className="w-full px-3 py-2 bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/12 dark:border-[#2E2E2E] rounded-xl text-sm"
              />
            </div>

            <div>
              <label htmlFor="list-desc" className="block text-xs font-semibold mb-1">
                Listing Description *
              </label>
              <textarea
                id="list-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe fit, fabric feel, and styling versatility..."
                className="w-full px-3 py-2 bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/12 dark:border-[#2E2E2E] rounded-xl text-sm"
              />
              {pricingNote && <p className="text-[11px] text-[#176B4D] dark:text-[#C5A46D] mt-1">{pricingNote}</p>}
            </div>

            {formError && <p className="text-xs font-medium text-red-600">{formError}</p>}

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#176B4D] text-white text-xs font-bold hover:bg-[#135A40] inline-flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              {editingId ? 'Save Listing Updates' : 'Publish Listing to Marketplace'}
            </button>
          </form>

          {/* Right Column: Listing Management + Incoming Offers */}
          <div className="lg:col-span-6 space-y-6">
            {/* Full Listing Management (Edit, Pause/Resume, Mark Sold, Delete) */}
            <section className="bg-white dark:bg-[#1A1A1A] rounded-3xl border border-[#111111]/10 dark:border-[#2E2E2E] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-editorial text-xl font-medium">Manage Published Listings</h2>
                  <p className="text-xs text-[#5F5F5F] dark:text-[#A3A3A3]">
                    Edit details, pause availability, mark sold, or remove listings
                  </p>
                </div>
                <span className="text-xs font-mono text-[#176B4D] dark:text-[#C5A46D] tabular-nums">
                  {activeListingsCount}/{sellerListings.length} active
                </span>
              </div>

              <div className="space-y-3">
                {sellerListings.map((listing) => (
                  <div
                    key={listing.id}
                    className="p-3.5 rounded-2xl bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/8 dark:border-[#2E2E2E] space-y-3"
                  >
                    <div className="flex items-center gap-3.5">
                      <FashionImage
                        src={listing.image}
                        alt={listing.name}
                        className="w-14 h-16 rounded-xl object-cover shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                              listing.status === 'Active'
                                ? 'bg-[#176B4D]/15 text-[#176B4D] dark:text-[#9BE3C6]'
                                : listing.status === 'Paused'
                                  ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                  : 'bg-[#111111]/10 dark:bg-white/15 opacity-75'
                            }`}
                          >
                            {listing.status}
                          </span>
                          <span className="text-[11px] opacity-60">
                            {listing.listingType} · Size {listing.size} · {listing.views} views
                          </span>
                        </div>
                        <h3 className="text-sm font-bold truncate mt-1">{listing.name}</h3>
                        <p className="text-xs font-mono tabular-nums mt-0.5">
                          Sale ₹{listing.salePrice.toLocaleString('en-IN')}
                          {listing.rentalPricePerDay ? ` · Rent ₹${listing.rentalPricePerDay}/day` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#111111]/8 dark:border-[#2E2E2E]">
                      <button
                        type="button"
                        onClick={() => startEditingListing(listing)}
                        className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#1A1A1A] border border-[#111111]/12 dark:border-[#2E2E2E] text-[11px] font-semibold inline-flex items-center gap-1"
                      >
                        <Edit3 className="w-3 h-3" />
                        Edit
                      </button>

                      {listing.status !== 'Sold' && (
                        <button
                          type="button"
                          onClick={() =>
                            updateSellerListing(listing.id, {
                              status: listing.status === 'Paused' ? 'Active' : 'Paused',
                            })
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#1A1A1A] border border-[#111111]/12 dark:border-[#2E2E2E] text-[11px] font-semibold inline-flex items-center gap-1"
                        >
                          {listing.status === 'Paused' ? (
                            <>
                              <PlayCircle className="w-3 h-3 text-[#176B4D]" />
                              Resume
                            </>
                          ) : (
                            <>
                              <PauseCircle className="w-3 h-3 text-amber-600" />
                              Pause
                            </>
                          )}
                        </button>
                      )}

                      {listing.status !== 'Sold' && (
                        <button
                          type="button"
                          onClick={() => updateSellerListing(listing.id, { status: 'Sold' })}
                          className="px-2.5 py-1.5 rounded-lg bg-[#176B4D]/12 text-[#176B4D] dark:text-[#9BE3C6] text-[11px] font-semibold inline-flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          Mark Sold
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => deleteSellerListing(listing.id)}
                        aria-label={`Remove listing ${listing.name}`}
                        className="ml-auto p-1.5 rounded-lg hover:bg-red-500/10 opacity-65 hover:opacity-100 hover:text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Incoming Offers */}
            <section className="bg-white dark:bg-[#1A1A1A] rounded-3xl border border-[#111111]/10 dark:border-[#2E2E2E] p-6 space-y-4">
              <div>
                <h2 className="font-editorial text-xl font-medium">Incoming Customer Offers (Demo)</h2>
                <p className="text-xs text-[#5F5F5F] dark:text-[#A3A3A3]">
                  Accepting an offer updates your demonstration earnings metrics live.
                </p>
              </div>
              <div className="space-y-3">
                {customerOffers.map((offer) => (
                  <div
                    key={offer.id}
                    className="p-4 rounded-2xl bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/8 dark:border-[#2E2E2E] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-[11px] text-[#5F5F5F] dark:text-[#A3A3A3]">
                        {offer.type} · {offer.buyerName} · {offer.createdAt}
                      </p>
                      <h3 className="text-sm font-bold">{offer.listingName}</h3>
                      <p className="text-xs font-mono font-bold text-[#176B4D] dark:text-[#C5A46D] mt-0.5">
                        Offer: ₹{offer.offerAmount.toLocaleString('en-IN')}
                      </p>
                    </div>
                    {offer.status === 'Pending' ? (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => respondToOffer(offer.id, 'Accepted')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#176B4D] text-white text-xs font-semibold"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => respondToOffer(offer.id, 'Declined')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#111111]/20 dark:border-[#2E2E2E] text-xs font-semibold"
                        >
                          <X className="w-3.5 h-3.5" />
                          Decline
                        </button>
                      </div>
                    ) : (
                      <span
                        className={`text-xs font-semibold ${
                          offer.status === 'Accepted'
                            ? 'text-[#176B4D] dark:text-[#C5A46D]'
                            : 'opacity-50'
                        }`}
                      >
                        {offer.status}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </div>
        </section>
      </div>
    </div>
  );
};
