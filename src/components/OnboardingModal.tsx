import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Check, Sparkles, X } from 'lucide-react';
import { useReWear } from '../context/ReWearContext';
import { StyleAesthetic, UserProfile } from '../types/rewear';
import { ASSETS, getColorHex } from '../data/assets';
import { FashionImage } from './BrandLogo';
import { EDITORIAL_EASE } from './MotionPrimitives';

const STYLE_CARDS: Array<{ style: StyleAesthetic; img: string; caption: string }> = [
  { style: 'Old Money', img: ASSETS.camelBlazer, caption: 'Tailored camel, linen & quiet luxury' },
  { style: 'Streetwear', img: ASSETS.streetwearHoodie, caption: 'Heavyweight boxy fleece & denim' },
  { style: 'Minimalist', img: ASSETS.whiteLinenShirt, caption: 'Architectural monochrome staples' },
  { style: 'Traditional Indian', img: ASSETS.ivoryKurta, caption: 'Chanderi silks & heritage craft' },
  { style: 'Formal', img: ASSETS.navyFormalSuit, caption: 'Sharp suiting for interviews & decks' },
  { style: 'Vintage', img: ASSETS.vintageLeatherJacket, caption: 'Chickpet leather & selvedge finds' },
];

const COLOR_OPTIONS = ['Ivory', 'Obsidian', 'Forest', 'Camel', 'Navy', 'Olive', 'Burgundy', 'Champagne'];
const AREAS = [
  'Chickpet & Avenue Road',
  'Indiranagar',
  'Koramangala',
  'Jayanagar',
  'Malleswaram',
  'Whitefield',
];

export const OnboardingModal: React.FC = () => {
  const { onboardingOpen, setOnboardingOpen, profile, updateProfile, setView, notify } = useReWear();
  const [step, setStep] = useState(1);
  const [draft, setDraft] = useState<UserProfile>(profile);

  const totalSteps = 9;

  const toggleStyle = (style: StyleAesthetic) => {
    setDraft((prev) => ({
      ...prev,
      preferredStyles: prev.preferredStyles.includes(style)
        ? prev.preferredStyles.filter((s) => s !== style)
        : [...prev.preferredStyles, style],
    }));
  };

  const toggleColor = (color: string) => {
    setDraft((prev) => ({
      ...prev,
      favoriteColors: prev.favoriteColors.includes(color)
        ? prev.favoriteColors.filter((c) => c !== color)
        : [...prev.favoriteColors, color],
    }));
  };

  const finishOnboarding = () => {
    updateProfile({ ...draft, onboardingCompleted: true });
    setOnboardingOpen(false);
    setView('dashboard');
    notify('Welcome to your Fashion Studio', 'Your personalized Bengaluru style profile is ready.', 'success');
  };

  const enterGuestDemo = () => {
    updateProfile({ onboardingCompleted: true });
    setOnboardingOpen(false);
    setView('dashboard');
    notify('Guest Demo Mode Active', 'Loaded 26 wardrobe items, 32 thrift finds & 16 rentals.');
  };

  return (
    <AnimatePresence>
      {onboardingOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="ReWear AI Style Onboarding"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.26, ease: EDITORIAL_EASE }}
            className="w-full max-w-2xl bg-[#F8F7F4] dark:bg-[#1A1A1A] text-[#111111] dark:text-[#F5F5F5] rounded-3xl overflow-hidden border border-[#111111]/15 dark:border-[#2E2E2E] shadow-2xl flex flex-col max-h-[90vh]"
          >
            {/* Progress Header */}
            <div className="px-6 py-4 border-b border-[#111111]/10 dark:border-[#2E2E2E] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono font-semibold opacity-60 tabular-nums">
                  0{step} / 0{totalSteps}
                </span>
                <div className="w-32 sm:w-44 h-1.5 bg-[#EFECE4] dark:bg-[#2E2E2E] rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-[#176B4D] origin-left"
                    animate={{ scaleX: step / totalSteps }}
                    transition={{ duration: 0.3, ease: EDITORIAL_EASE }}
                  />
                </div>
              </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={enterGuestDemo}
              className="text-xs font-semibold text-[#176B4D] dark:text-[#C5A46D] hover:underline"
            >
              Skip to Guest Demo
            </button>
            <button
              type="button"
              onClick={() => setOnboardingOpen(false)}
              aria-label="Close onboarding"
              className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Step Body */}
        <div className="p-6 sm:p-8 overflow-y-auto flex-1">
          {step === 1 && (
            <div className="space-y-5">
              <p className="text-xs font-semibold tracking-wider uppercase text-[#123C32]">
                Step 1 · Welcome to ReWear AI
              </p>
              <h2 className="text-3xl sm:text-4xl font-display font-bold tracking-tight">
                Let’s tailor your personal wardrobe studio.
              </h2>
              <p className="text-sm text-[#09090B]/70 leading-relaxed">
                Answer a few quick visual prompts so our AI stylist, Smart Gap Finder, and Chickpet Thrift Edit match your exact fit, aesthetic, and budget. Every optional step can be skipped.
              </p>
              <div>
                <label htmlFor="onb-name" className="block text-xs font-semibold mb-1.5">
                  Your Name (optional)
                </label>
                <input
                  id="onb-name"
                  type="text"
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  className="w-full px-4 py-3 bg-white border border-[#09090B]/15 rounded-xl text-sm"
                  placeholder="e.g. Aarav Sharma"
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <p className="text-xs font-semibold tracking-wider uppercase text-[#123C32]">
                Step 2 · Fashion Preferences
              </p>
              <h2 className="text-2xl sm:text-3xl font-display font-bold">
                Which wardrobe catalog do you dress from?
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(['Menswear', 'Womenswear', 'Gender-Fluid'] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setDraft({ ...draft, fashionGender: opt })}
                    className={`p-5 rounded-2xl border text-left transition-all ${
                      draft.fashionGender === opt
                        ? 'bg-[#176B4D] text-white border-[#176B4D]'
                        : 'bg-white dark:bg-[#121212] border-[#111111]/12 dark:border-[#2E2E2E] hover:border-[#176B4D]'
                    }`}
                  >
                    <div className="font-display font-bold text-lg">{opt}</div>
                    <p className={`text-xs mt-1 ${draft.fashionGender === opt ? 'text-white/70' : 'text-[#09090B]/60'}`}>
                      {opt === 'Menswear'
                        ? 'Tailoring, shirts, kurtas & streetwear'
                        : opt === 'Womenswear'
                          ? 'Dresses, lehengas, blazers & basics'
                          : 'Complete curated Western + Indian edit'}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <p className="text-xs font-semibold tracking-wider uppercase text-[#123C32]">
                Step 3 · Preferred Clothing Styles
              </p>
              <h2 className="text-2xl sm:text-3xl font-display font-bold">
                Select the aesthetics that speak to you.
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {STYLE_CARDS.map((card) => {
                  const selected = draft.preferredStyles.includes(card.style);
                  return (
                    <button
                      key={card.style}
                      type="button"
                      onClick={() => toggleStyle(card.style)}
                      className={`group relative rounded-xl overflow-hidden border text-left transition-all ${
                        selected ? 'ring-2 ring-[#09090B] border-[#09090B]' : 'border-[#09090B]/10'
                      }`}
                    >
                      <FashionImage
                        src={card.img}
                        alt={card.style}
                        className="w-full h-28 object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="p-2.5 bg-white">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold">{card.style}</span>
                          {selected && <Check className="w-3.5 h-3.5 text-[#123C32]" />}
                        </div>
                        <p className="text-[11px] text-[#09090B]/55 line-clamp-1 mt-0.5">
                          {card.caption}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5">
              <p className="text-xs font-semibold tracking-wider uppercase text-[#123C32]">
                Step 4 · Clothing Sizes
              </p>
              <h2 className="text-2xl sm:text-3xl font-display font-bold">
                Your go-to sizes for thrift & rentals.
              </h2>
              <div className="space-y-4">
                <div>
                  <span className="block text-xs font-semibold mb-2">Tops / Blazers</span>
                  <div className="flex flex-wrap gap-2">
                    {['XS', 'S', 'M', 'L', 'XL'].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setDraft({ ...draft, shirtSize: s })}
                        className={`px-4 py-2 rounded-lg text-sm font-semibold border ${
                          draft.shirtSize === s
                            ? 'bg-[#09090B] text-white border-[#09090B]'
                            : 'bg-white border-[#09090B]/15'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="block text-xs font-semibold mb-2">Waist (Inches)</span>
                  <div className="flex flex-wrap gap-2">
                    {['28', '30', '32', '34', '36'].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setDraft({ ...draft, waistSize: s })}
                        className={`px-4 py-2 rounded-lg text-sm font-semibold border tabular-nums ${
                          draft.waistSize === s
                            ? 'bg-[#09090B] text-white border-[#09090B]'
                            : 'bg-white border-[#09090B]/15'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="block text-xs font-semibold mb-2">Footwear</span>
                  <div className="flex flex-wrap gap-2">
                    {['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10'].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setDraft({ ...draft, shoeSize: s })}
                        className={`px-4 py-2 rounded-lg text-sm font-semibold border ${
                          draft.shoeSize === s
                            ? 'bg-[#09090B] text-white border-[#09090B]'
                            : 'bg-white border-[#09090B]/15'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-5">
              <p className="text-xs font-semibold tracking-wider uppercase text-[#123C32]">
                Step 5 · Optional Fit & Measurements
              </p>
              <h2 className="text-2xl sm:text-3xl font-display font-bold">
                Fine-tune silhouette guidance (optional).
              </h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="onb-height" className="block text-xs font-semibold mb-1">
                    Height (cm)
                  </label>
                  <input
                    id="onb-height"
                    type="number"
                    value={draft.heightCm || ''}
                    onChange={(e) => setDraft({ ...draft, heightCm: Number(e.target.value) || undefined })}
                    className="w-full px-3.5 py-2.5 bg-white border border-[#09090B]/15 rounded-lg text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="onb-weight" className="block text-xs font-semibold mb-1">
                    Weight (kg)
                  </label>
                  <input
                    id="onb-weight"
                    type="number"
                    value={draft.weightKg || ''}
                    onChange={(e) => setDraft({ ...draft, weightKg: Number(e.target.value) || undefined })}
                    className="w-full px-3.5 py-2.5 bg-white border border-[#09090B]/15 rounded-lg text-sm tabular-nums"
                  />
                </div>
              </div>
              <div>
                <span className="block text-xs font-semibold mb-2">Preferred Fit</span>
                <div className="grid grid-cols-2 gap-2.5">
                  {(['Tailored Slim', 'Relaxed Drape', 'Oversized Street', 'Classic Structured'] as const).map((fit) => (
                    <button
                      key={fit}
                      type="button"
                      onClick={() => setDraft({ ...draft, preferredFit: fit })}
                      className={`p-3 rounded-lg border text-sm font-medium text-left ${
                        draft.preferredFit === fit
                          ? 'bg-[#09090B] text-white border-[#09090B]'
                          : 'bg-white border-[#09090B]/15'
                      }`}
                    >
                      {fit}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-5">
              <p className="text-xs font-semibold tracking-wider uppercase text-[#123C32]">
                Step 6 · Favourite Colours
              </p>
              <h2 className="text-2xl sm:text-3xl font-display font-bold">
                Pick the palette you feel sharpest in.
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {COLOR_OPTIONS.map((color) => {
                  const active = draft.favoriteColors.includes(color);
                  return (
                    <button
                      key={color}
                      type="button"
                      onClick={() => toggleColor(color)}
                      className={`p-3 rounded-xl border flex items-center gap-2.5 transition-all ${
                        active ? 'bg-[#09090B] text-white border-[#09090B]' : 'bg-white border-[#09090B]/12'
                      }`}
                    >
                      <span
                        className="w-6 h-6 rounded-full border border-black/15 shrink-0"
                        style={{ backgroundColor: getColorHex(color) }}
                      />
                      <span className="text-xs font-semibold">{color}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 7 && (
            <div className="space-y-5">
              <p className="text-xs font-semibold tracking-wider uppercase text-[#123C32]">
                Step 7 · Monthly Fashion Budget
              </p>
              <h2 className="text-2xl sm:text-3xl font-display font-bold">
                How much do you typically budget per month?
              </h2>
              <div className="bg-white border border-[#09090B]/10 rounded-xl p-6 space-y-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs text-[#09090B]/60">Target Monthly Spend</span>
                  <span className="text-3xl font-display font-bold font-mono tabular-nums">
                    ₹{draft.monthlyBudget.toLocaleString('en-IN')}
                  </span>
                </div>
                <input
                  type="range"
                  min={500}
                  max={15000}
                  step={500}
                  value={draft.monthlyBudget}
                  onChange={(e) => setDraft({ ...draft, monthlyBudget: Number(e.target.value) })}
                  aria-label="Monthly fashion budget in rupees"
                  className="w-full accent-[#123C32]"
                />
                <div className="flex justify-between text-xs text-[#09090B]/55 tabular-nums">
                  <span>₹500 (Student Thrift)</span>
                  <span>₹4,000 (Balanced)</span>
                  <span>₹15,000 (Luxury)</span>
                </div>
              </div>
            </div>
          )}

          {step === 8 && (
            <div className="space-y-5">
              <p className="text-xs font-semibold tracking-wider uppercase text-[#123C32]">
                Step 8 · Bengaluru Pilot Location
              </p>
              <h2 className="text-2xl sm:text-3xl font-display font-bold">
                Choose your neighbourhood for thrift & rentals.
              </h2>
              <div className="grid grid-cols-2 gap-3">
                {AREAS.map((area) => (
                  <button
                    key={area}
                    type="button"
                    onClick={() => setDraft({ ...draft, area, city: 'Bengaluru' })}
                    className={`p-4 rounded-xl border text-left transition-all ${
                      draft.area === area
                        ? 'bg-[#09090B] text-white border-[#09090B]'
                        : 'bg-white border-[#09090B]/12'
                    }`}
                  >
                    <div className="text-sm font-semibold">{area}</div>
                    <div className={`text-xs mt-0.5 ${draft.area === area ? 'text-white/65' : 'text-[#09090B]/55'}`}>
                      Bengaluru Pilot Zone
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 9 && (
            <div className="space-y-5 text-center py-4">
              <div className="w-12 h-12 rounded-2xl bg-[#176B4D] text-[#C5A46D] flex items-center justify-center mx-auto">
                <Sparkles className="w-6 h-6" />
              </div>
              <h2 className="font-editorial text-3xl font-medium">
                Your ReWear AI Studio is Ready, {draft.name.split(' ')[0] || 'Stylist'}.
              </h2>
              <p className="text-sm text-[#5F5F5F] dark:text-[#A3A3A3] max-w-md mx-auto">
                We’ve calibrated your dashboard for <strong>{draft.area}, Bengaluru</strong> with{' '}
                <strong>{draft.preferredStyles.slice(0, 3).join(', ') || 'Curated'}</strong> styling and a{' '}
                <strong className="font-mono">₹{draft.monthlyBudget.toLocaleString('en-IN')}/mo</strong> smart budget.
              </p>
              <button
                type="button"
                onClick={finishOnboarding}
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-[#176B4D] text-white font-semibold text-sm hover:bg-[#135A40] transition-colors"
              >
                Enter Personalized Dashboard
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Footer Controls */}
        {step < 9 && (
          <div className="px-6 py-4 border-t border-[#111111]/10 dark:border-[#2E2E2E] flex items-center justify-between bg-white dark:bg-[#121212]">
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              disabled={step === 1}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl border border-[#111111]/15 dark:border-[#2E2E2E] disabled:opacity-35"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back
            </button>
            <div className="flex items-center gap-2">
              {step >= 4 && step <= 6 && (
                <button
                  type="button"
                  onClick={() => setStep((s) => Math.min(totalSteps, s + 1))}
                  className="px-4 py-2 text-xs font-semibold opacity-65 hover:opacity-100"
                >
                  Skip Optional
                </button>
              )}
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(totalSteps, s + 1))}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold rounded-xl bg-[#176B4D] text-white hover:bg-[#135A40]"
              >
                Continue
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>
      )}
    </AnimatePresence>
  );
};
