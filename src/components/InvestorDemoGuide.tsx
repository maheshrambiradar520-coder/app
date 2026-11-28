import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, CheckCircle2, Sparkles, X } from 'lucide-react';
import { useReWear } from '../context/ReWearContext';
import { AppView } from '../types/rewear';
import { EDITORIAL_EASE } from './MotionPrimitives';

interface DemoBeat {
  step: number;
  title: string;
  pitch: string;
  view: AppView;
  actionLabel?: string;
}

const DEMO_BEATS: DemoBeat[] = [
  {
    step: 1,
    title: 'Cinematic Brand Introduction',
    pitch: 'ReWear AI unites AI wardrobe styling, Chickpet thrift, rentals, and closet monetization for Bengaluru Gen Z & young professionals.',
    view: 'landing',
  },
  {
    step: 2,
    title: 'Personalized Fashion Dashboard',
    pitch: 'Bento fashion studio featuring Today’s Look collage, Bengaluru weather cue, smart gap alert, and all 7 quick actions.',
    view: 'dashboard',
  },
  {
    step: 3,
    title: 'Digital Wardrobe Studio',
    pitch: '26 pre-cataloged Western & Indian garments organized across 12 categories with wear-frequency tracking.',
    view: 'wardrobe',
  },
  {
    step: 4,
    title: 'Upload & Digitize a Garment',
    pitch: 'Click “Upload Clothing” to drag-and-drop or test a sample garment photo straight into your digital closet.',
    view: 'wardrobe',
  },
  {
    step: 5,
    title: 'Local Wardrobe Tagging & IndexedDB Storage',
    pitch: 'Upload garment photos locally with rule-based auto-drafts and full manual control — persisted privately in IndexedDB with zero cloud keys.',
    view: 'wardrobe',
  },
  {
    step: 6,
    title: 'Select Interview Occasion in AI Style Lab',
    pitch: 'Now entering THE AI STYLE LAB — pre-configured for an Interview in an Old Money aesthetic.',
    view: 'style-lab',
  },
  {
    step: 7,
    title: 'Generate Three Styled Outfits',
    pitch: 'Three complete editorial collages built strictly from owned item IDs, scored via our transparent 100-point rubric.',
    view: 'style-lab',
  },
  {
    step: 8,
    title: 'Identify Missing Wardrobe Anchor',
    pitch: 'Smart Gap Finder detects the missing Classic White Linen Oxford Shirt and calculates real unlocked outfit combinations.',
    view: 'gap-finder',
  },
  {
    step: 9,
    title: 'Discover Compatible Chickpet Thrift Find',
    pitch: 'Fill the exact wardrobe gap in The Thrift Edit for ₹400 instead of ₹2,200 retail (82% savings).',
    view: 'thrift',
  },
  {
    step: 10,
    title: 'Explore Premium Formal Suit Rental',
    pitch: 'Rent The Look lets students and professionals rent an Italian Wool Formal Suit for ₹400/day instead of buying for ₹18,500.',
    view: 'rent',
  },
  {
    step: 11,
    title: 'Complete Simulated Rental Booking',
    pitch: 'Pick dates, validate against conflicts, inspect the refundable deposit, and track all 6 lifecycle stages.',
    view: 'rent',
  },
  {
    step: 12,
    title: 'Live Seller Earnings & Monetization',
    pitch: 'Turn unworn suits into ₹4,080/month net income after ReWear AI’s transparent 15% commission.',
    view: 'sell',
  },
  {
    step: 13,
    title: 'Circular Sustainability Impact',
    pitch: 'Close the pitch with wardrobe utilization, rupees saved, unlocked achievements, and disclosed circular impact metrics.',
    view: 'sustainability',
  },
];

export const InvestorDemoGuide: React.FC = () => {
  const {
    demoModeActive,
    demoStep,
    setDemoStep,
    stopInvestorDemo,
    setView,
    openStyleLabWithPreset,
    openThriftWithFilter,
    notify,
  } = useReWear();

  const beat = DEMO_BEATS[demoStep] || DEMO_BEATS[0];
  const isLast = demoStep >= DEMO_BEATS.length - 1;

  const goToStep = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(DEMO_BEATS.length - 1, nextIdx));
    setDemoStep(clamped);
    const target = DEMO_BEATS[clamped];

    if (target.step === 6) {
      openStyleLabWithPreset({ occasion: 'Interview', style: 'Old Money', autoGenerate: false });
    } else if (target.step === 7) {
      openStyleLabWithPreset({ occasion: 'Interview', style: 'Old Money', autoGenerate: true });
    } else if (target.step === 9) {
      openThriftWithFilter('White');
    } else {
      setView(target.view);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <AnimatePresence>
      {demoModeActive && (
        <motion.aside
          initial={{ opacity: 0, y: 28, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 24, scale: 0.97 }}
          transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
          aria-label="Experience ReWear AI Guided Investor Demo"
          className="fixed bottom-16 lg:bottom-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-2xl rounded-2xl bg-[#09090B]/95 backdrop-blur-xl text-[#F8F7F4] border border-[#C5A46D]/45 shadow-2xl p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <motion.div
              key={beat.step}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
              className="space-y-1 min-w-0"
            >
              <div className="flex items-center gap-2 text-[11px] font-mono text-[#C5A46D]">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>
                  EXPERIENCE REWEAR AI · STEP {beat.step} / {DEMO_BEATS.length}
                </span>
              </div>
              <h3 className="text-sm font-display font-bold truncate">{beat.title}</h3>
              <p className="text-xs text-white/75 leading-snug">{beat.pitch}</p>
            </motion.div>

            <button
              type="button"
              onClick={stopInvestorDemo}
              aria-label="Exit guided demo"
              className="p-1.5 rounded-lg hover:bg-white/10 text-white/65 shrink-0 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between gap-3">
            <div className="flex-1 h-1.5 bg-white/12 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-[#C5A46D] origin-left"
                animate={{ scaleX: (demoStep + 1) / DEMO_BEATS.length }}
                transition={{ duration: 0.3, ease: EDITORIAL_EASE }}
              />
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={demoStep === 0}
                onClick={() => goToStep(demoStep - 1)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/18 text-xs font-semibold disabled:opacity-35 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Prev
              </button>
              {isLast ? (
                <button
                  type="button"
                  onClick={() => {
                    stopInvestorDemo();
                    notify('Demo Complete', 'Thank you for experiencing ReWear AI!', 'success');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#C5A46D] text-[#09090B] text-xs font-bold hover:bg-[#b59259] transition-colors"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Finish Demo
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => goToStep(demoStep + 1)}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#C5A46D] text-[#09090B] text-xs font-bold hover:bg-[#b59259] transition-colors"
                >
                  Next Step
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
};
