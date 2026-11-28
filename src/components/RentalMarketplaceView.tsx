import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ChevronRight,
  Info,
  Ruler,
  Search,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import { useReWear } from '../context/ReWearContext';
import { RentalOccasion, RentalProduct, RentalTrackingStage } from '../types/rewear';
import { calculateRentalSummary } from '../services/fashionEngine';
import { calculateRegionalSizes } from '../services/fitEngine';
import { FashionImage } from './BrandLogo';
import { StaggerCard } from './MotionPrimitives';

const OCCASION_TABS: Array<'All' | RentalOccasion> = [
  'All',
  'Wedding',
  'Farewell',
  'Interview',
  'Corporate events',
  'Festivals',
  'Parties',
];

const TRACKING_STAGES: RentalTrackingStage[] = [
  'Booked',
  'Confirmed',
  'Picked Up',
  'Return Pending',
  'Returned',
  'Deposit Released',
];

export const RentalMarketplaceView: React.FC = () => {
  const {
    rentalProducts,
    bookings,
    createRentalBooking,
    advanceBookingStage,
    cancelRentalBooking,
    fitProfile,
    cloudSynced,
  } = useReWear();

  const [occasion, setOccasion] = useState<'All' | RentalOccasion>('All');
  const [search, setSearch] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<RentalProduct | null>(null);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [pickupDate, setPickupDate] = useState('2026-12-01');
  const [returnDate, setReturnDate] = useState('2026-12-03');
  const [fulfillment, setFulfillment] = useState<
    'Pickup in Chickpet' | 'Bengaluru Doorstep Delivery'
  >('Bengaluru Doorstep Delivery');
  const [bookingConfirmedId, setBookingConfirmedId] = useState<string | null>(null);
  const [rentalPayMode, setRentalPayMode] = useState<'Cash on Delivery / Pickup' | 'Simulated Demo Reservation'>('Cash on Delivery / Pickup');

  const regionalSizes = useMemo(() => calculateRegionalSizes(fitProfile), [fitProfile]);

  const filtered = useMemo(() => {
    return rentalProducts.filter((p) => {
      if (occasion !== 'All' && p.occasion !== occasion) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${p.name} ${p.brand} ${p.category} ${p.occasion}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rentalProducts, occasion, search]);

  const openDetail = (product: RentalProduct) => {
    setSelectedProduct(product);
    setActivePhotoIdx(0);
    const matchingSize = product.sizes.find(
      (s) => s === regionalSizes.topUS || s === regionalSizes.shoeUK,
    );
    setSelectedSize(matchingSize || product.sizes[0] || 'M');
    setPickupDate('2026-12-01');
    setReturnDate('2026-12-03');
    setBookingConfirmedId(null);
  };

  const liveRentalCalc = useMemo(() => {
    if (!selectedProduct) return null;
    return calculateRentalSummary(
      selectedProduct,
      pickupDate,
      returnDate,
      fulfillment,
      '2026-11-26',
    );
  }, [selectedProduct, pickupDate, returnDate, fulfillment]);

  const handleConfirmBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct || !liveRentalCalc || !liveRentalCalc.valid) return;
    const created = createRentalBooking({
      productId: selectedProduct.id,
      productName: selectedProduct.name,
      productImage: selectedProduct.image,
      size: selectedSize,
      pickupDate,
      returnDate,
      days: liveRentalCalc.days,
      rentalFee: liveRentalCalc.rentalFee,
      deposit: liveRentalCalc.deposit,
      deliveryFee: liveRentalCalc.deliveryFee,
      totalPayable: liveRentalCalc.totalPayable,
      fulfillment,
    });
    setBookingConfirmedId(created.id);
  };

  return (
    <div className="min-h-screen bg-[#F8F7F4] dark:bg-[#121212] text-[#111111] dark:text-[#F5F5F5] pt-20 pb-24 lg:pb-16 transition-colors">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#111111]/10 dark:border-[#2E2E2E]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#176B4D] dark:text-[#C5A46D]">
              Circular Couture Rentals · {cloudSynced ? 'Firestore Transaction Guard Active' : 'Local Session'}
            </p>
            <h1 className="font-editorial text-4xl sm:text-5xl font-normal tracking-tight mt-1">
              Rent The Look
            </h1>
            <p className="text-sm sm:text-base text-[#5F5F5F] dark:text-[#A3A3A3] mt-1">
              Own the moment, not the price tag. Suits from ₹400/day, Sherwanis from ₹600/day, Lehengas from ₹700/day.
            </p>
          </div>
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5F5F5F] dark:text-[#A3A3A3]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search suits, sherwanis, watches..."
              aria-label="Search rental catalog"
              className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-[#1A1A1A] border border-[#111111]/12 dark:border-[#2E2E2E] rounded-xl text-sm"
            />
          </div>
        </div>

        {/* Occasion Collection Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {OCCASION_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setOccasion(tab)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                occasion === tab
                  ? 'bg-[#176B4D] text-white'
                  : 'bg-white dark:bg-[#1A1A1A] border border-[#111111]/10 dark:border-[#2E2E2E] text-[#5F5F5F] dark:text-[#A3A3A3]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Rental Catalog Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filtered.map((item, idx) => (
            <StaggerCard key={item.id} index={idx}>
              <article className="editorial-card group bg-white dark:bg-[#1A1A1A] rounded-2xl overflow-hidden border border-[#111111]/8 dark:border-[#2E2E2E] flex flex-col h-full">
                <div className="aspect-[3/4] overflow-hidden bg-[#EFECE4] dark:bg-[#222222]">
                  <FashionImage
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <p className="text-[11px] text-[#176B4D] dark:text-[#C5A46D] font-semibold">
                      {item.occasion} · {item.brand}
                    </p>
                    <h2 className="text-sm font-bold mt-1 line-clamp-1">{item.name}</h2>
                    <p className="text-[11px] text-[#5F5F5F] dark:text-[#A3A3A3] mt-0.5 tabular-nums">
                      Retail ₹{item.retailValue.toLocaleString('en-IN')} · Deposit ₹{item.deposit.toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-[#111111]/8 dark:border-[#2E2E2E] flex items-center justify-between">
                    <div className="font-mono tabular-nums">
                      <span className="text-base font-bold">₹{item.pricePerDay}</span>
                      <span className="text-[11px] opacity-60">/day</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => openDetail(item)}
                      className="px-3.5 py-1.5 rounded-xl bg-[#176B4D] text-white text-xs font-semibold hover:bg-[#135A40]"
                    >
                      Book Dates
                    </button>
                  </div>
                </div>
              </article>
            </StaggerCard>
          ))}
        </div>

        {/* RENTAL TRACKING TIMELINE */}
        <section className="bg-white dark:bg-[#1A1A1A] rounded-3xl border border-[#111111]/10 dark:border-[#2E2E2E] p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#176B4D] dark:text-[#C5A46D]">
                Rental Lifecycle & Refundable Deposit Tracking
              </p>
              <h2 className="font-editorial text-2xl sm:text-3xl font-medium mt-0.5">
                Your Rental Bookings
              </h2>
            </div>
            <span className="text-xs text-[#5F5F5F] dark:text-[#A3A3A3] tabular-nums">
              {bookings.length} active bookings
            </span>
          </div>

          {bookings.length === 0 ? (
            <p className="text-sm text-[#5F5F5F] dark:text-[#A3A3A3] py-6 text-center">
              No active rental reservations. Pick any suit, sherwani, or couture look above to check dates.
            </p>
          ) : (
            <div className="space-y-5">
              {bookings.map((b) => {
                const currentIdx = TRACKING_STAGES.indexOf(b.stage);
                return (
                  <div
                    key={b.id}
                    className="rounded-2xl border border-[#111111]/10 dark:border-[#2E2E2E] p-4 sm:p-5 bg-[#F8F7F4] dark:bg-[#121212] space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-3.5">
                        <FashionImage
                          src={b.productImage}
                          alt={b.productName}
                          className="w-14 h-16 rounded-xl object-cover shrink-0"
                        />
                        <div>
                          <p className="text-xs font-mono opacity-65">
                            {b.id} · {b.pickupDate} → {b.returnDate} ({b.days} days)
                          </p>
                          <h3 className="text-sm font-bold">{b.productName}</h3>
                          <p className="text-xs text-[#5F5F5F] dark:text-[#A3A3A3]">
                            Size {b.size} · {b.fulfillment} · Total ₹{b.totalPayable.toLocaleString('en-IN')} (incl. ₹{b.deposit.toLocaleString('en-IN')} refundable deposit)
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {currentIdx <= 1 && (
                          <button
                            type="button"
                            onClick={() => cancelRentalBooking(b.id)}
                            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-red-500/35 text-red-700 dark:text-red-300 text-xs font-semibold hover:bg-red-500/10"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Cancel
                          </button>
                        )}
                        {currentIdx < TRACKING_STAGES.length - 1 && (
                          <button
                            type="button"
                            onClick={() => advanceBookingStage(b.id)}
                            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#176B4D] text-white text-xs font-semibold hover:bg-[#135A40] whitespace-nowrap"
                          >
                            Advance Stage
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* 6-Stage Progress Timeline */}
                    <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                      {TRACKING_STAGES.map((stage, sIdx) => {
                        const done = sIdx <= currentIdx;
                        return (
                          <div
                            key={stage}
                            className={`px-2.5 py-2 rounded-xl text-[11px] font-semibold text-center border transition-colors ${
                              done
                                ? 'bg-[#176B4D] text-white border-[#176B4D]'
                                : 'bg-white dark:bg-[#1A1A1A] opacity-50 border-[#111111]/10 dark:border-[#2E2E2E]'
                            }`}
                          >
                            {stage}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* RENTAL PRODUCT DETAIL & BOOKING MODAL */}
      {selectedProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Book ${selectedProduct.name}`}
        >
          <div className="w-full max-w-4xl bg-[#F8F7F4] dark:bg-[#1A1A1A] text-[#111111] dark:text-[#F5F5F5] rounded-3xl border border-[#111111]/15 dark:border-[#2E2E2E] shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
            <div className="px-6 py-4 bg-white dark:bg-[#121212] border-b border-[#111111]/10 dark:border-[#2E2E2E] flex items-center justify-between">
              <div>
                <p className="text-xs text-[#176B4D] dark:text-[#C5A46D] font-semibold">
                  {selectedProduct.occasion} · {selectedProduct.owner}
                </p>
                <h2 className="font-editorial text-xl font-medium">{selectedProduct.name}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                aria-label="Close rental modal"
                className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto grid md:grid-cols-12 gap-6">
              {/* Left Gallery & Availability Info */}
              <div className="md:col-span-5 space-y-3">
                <div className="aspect-[3/4] rounded-2xl overflow-hidden bg-[#EFECE4] dark:bg-[#222222]">
                  <FashionImage
                    src={selectedProduct.gallery[activePhotoIdx] || selectedProduct.image}
                    alt={selectedProduct.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                {selectedProduct.gallery.length > 1 && (
                  <div className="flex gap-2">
                    {selectedProduct.gallery.map((img, i) => (
                      <button
                        key={img + i}
                        type="button"
                        onClick={() => setActivePhotoIdx(i)}
                        className={`w-14 h-16 rounded-lg overflow-hidden border-2 ${
                          activePhotoIdx === i ? 'border-[#176B4D]' : 'border-transparent'
                        }`}
                      >
                        <FashionImage src={img} alt="Gallery view" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}

                <div className="p-3.5 rounded-xl bg-white dark:bg-[#121212] border border-[#111111]/10 dark:border-[#2E2E2E] text-xs space-y-1.5">
                  <div className="font-semibold flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#176B4D] dark:text-[#C5A46D]" />
                    Unavailable Booked Dates
                  </div>
                  {selectedProduct.bookedRanges.length === 0 ? (
                    <p className="text-[#176B4D] dark:text-[#9BE3C6]">Open availability for December 2026.</p>
                  ) : (
                    <ul className="space-y-1 opacity-70 font-mono">
                      {selectedProduct.bookedRanges.map((r, idx) => (
                        <li key={idx}>
                          {r.start} to {r.end} (Reserved)
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              {/* Right Booking Form */}
              <div className="md:col-span-7">
                {bookingConfirmedId ? (
                  <div className="bg-white dark:bg-[#121212] rounded-2xl border border-[#111111]/10 dark:border-[#2E2E2E] p-6 text-center space-y-4">
                    <CheckCircle2 className="w-12 h-12 text-[#176B4D] dark:text-[#C5A46D] mx-auto" />
                    <h3 className="font-editorial text-2xl font-medium">Rental Reservation Confirmed</h3>
                    <p className="text-sm text-[#5F5F5F] dark:text-[#A3A3A3]">
                      Booking reference <strong className="font-mono">{bookingConfirmedId}</strong> added to your tracking timeline with overlap protection.
                    </p>
                    <button
                      type="button"
                      onClick={() => setSelectedProduct(null)}
                      className="px-6 py-3 rounded-xl bg-[#176B4D] text-white text-xs font-bold"
                    >
                      View in Tracking Timeline
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleConfirmBooking} className="space-y-4">
                    <p className="text-sm text-[#5F5F5F] dark:text-[#A3A3A3] leading-relaxed">
                      {selectedProduct.description}
                    </p>

                    <div className="p-3 rounded-xl bg-[#176B4D]/10 border border-[#176B4D]/25 text-xs flex items-center gap-2 text-[#176B4D] dark:text-[#9BE3C6]">
                      <Ruler className="w-4 h-4 shrink-0" />
                      <span>
                        Personal Fit Profile suggests <strong>{regionalSizes.topIN} ({regionalSizes.topUS})</strong> · Waist <strong>{regionalSizes.bottomWaistIn}</strong>
                      </span>
                    </div>

                    <div>
                      <span className="block text-xs font-semibold mb-1.5">Select Size</span>
                      <div className="flex flex-wrap gap-2">
                        {selectedProduct.sizes.map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => setSelectedSize(s)}
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border ${
                              selectedSize === s
                                ? 'bg-[#176B4D] text-white border-[#176B4D]'
                                : 'bg-white dark:bg-[#121212] border-[#111111]/15 dark:border-[#2E2E2E]'
                            }`}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="rent-pickup" className="block text-xs font-semibold mb-1">
                          Pickup Date
                        </label>
                        <input
                          id="rent-pickup"
                          type="date"
                          value={pickupDate}
                          onChange={(e) => setPickupDate(e.target.value)}
                          className="w-full px-3 py-2.5 bg-white dark:bg-[#121212] border border-[#111111]/15 dark:border-[#2E2E2E] rounded-xl text-xs font-mono"
                        />
                      </div>
                      <div>
                        <label htmlFor="rent-return" className="block text-xs font-semibold mb-1">
                          Return Date
                        </label>
                        <input
                          id="rent-return"
                          type="date"
                          value={returnDate}
                          onChange={(e) => setReturnDate(e.target.value)}
                          className="w-full px-3 py-2.5 bg-white dark:bg-[#121212] border border-[#111111]/15 dark:border-[#2E2E2E] rounded-xl text-xs font-mono"
                        />
                      </div>
                    </div>

                    <div>
                      <span className="block text-xs font-semibold mb-1.5">Fulfillment Method</span>
                      <div className="grid grid-cols-2 gap-2">
                        {(['Pickup in Chickpet', 'Bengaluru Doorstep Delivery'] as const).map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setFulfillment(opt)}
                            className={`p-2.5 rounded-xl border text-xs font-semibold text-left ${
                              fulfillment === opt
                                ? 'bg-[#176B4D] text-white border-[#176B4D]'
                                : 'bg-white dark:bg-[#121212] border-[#111111]/15 dark:border-[#2E2E2E]'
                            }`}
                          >
                            <div>{opt}</div>
                            <div className={`text-[10px] mt-0.5 ${fulfillment === opt ? 'text-white/75' : 'opacity-60'}`}>
                              {opt === 'Pickup in Chickpet' ? 'Free pickup' : '₹99 two-way courier'}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {liveRentalCalc && !liveRentalCalc.valid && (
                      <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs font-medium text-red-700 dark:text-red-300">
                        {liveRentalCalc.error}
                      </div>
                    )}

                    {liveRentalCalc && liveRentalCalc.valid && (
                      <div className="bg-white dark:bg-[#121212] rounded-2xl border border-[#111111]/10 dark:border-[#2E2E2E] p-4 space-y-2 text-xs">
                        <div className="flex justify-between">
                          <span className="opacity-70">
                            Rental ({liveRentalCalc.days} days × ₹{selectedProduct.pricePerDay})
                          </span>
                          <span className="font-mono font-semibold tabular-nums">
                            ₹{liveRentalCalc.rentalFee.toLocaleString('en-IN')}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="opacity-70">Refundable Security Deposit</span>
                          <span className="font-mono font-semibold tabular-nums">
                            ₹{liveRentalCalc.deposit.toLocaleString('en-IN')}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="opacity-70">Delivery / Pickup</span>
                          <span className="font-mono font-semibold tabular-nums">
                            {liveRentalCalc.deliveryFee === 0 ? 'Free' : `₹${liveRentalCalc.deliveryFee}`}
                          </span>
                        </div>
                        <div className="pt-2 border-t border-[#111111]/10 dark:border-[#2E2E2E] flex justify-between text-sm font-bold">
                          <span>Total Due ({rentalPayMode})</span>
                          <span className="font-mono tabular-nums">
                            ₹{liveRentalCalc.totalPayable.toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      {(['Cash on Delivery / Pickup', 'Simulated Demo Reservation'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setRentalPayMode(m)}
                          className={`p-2.5 rounded-xl border text-[11px] font-semibold text-left ${
                            rentalPayMode === m
                              ? 'bg-[#176B4D] text-white border-[#176B4D]'
                              : 'bg-white dark:bg-[#121212] border-[#111111]/15 dark:border-[#2E2E2E]'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>

                    <div className="p-3 rounded-xl bg-amber-500/12 border border-amber-500/35 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                      <Info className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>
                        <strong>KEYLESS DEMO &amp; COD BOOKING:</strong> No online payment gateway is charged. Reservations and deposit schedules are tracked locally in IndexedDB.
                      </span>
                    </div>

                    <button
                      type="submit"
                      disabled={!liveRentalCalc?.valid}
                      className="w-full py-3.5 rounded-xl bg-[#176B4D] text-white text-xs font-bold hover:bg-[#135A40] disabled:opacity-40"
                    >
                      Confirm {rentalPayMode} (No Online Charge)
                    </button>
                    <p className="text-[11px] text-[#5F5F5F] dark:text-[#A3A3A3] flex items-center justify-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#176B4D] dark:text-[#C5A46D]" />
                      Free cancellation before pickup · Deposit released upon return check
                    </p>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
