import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  Cpu,
  Eye,
  RefreshCw,
  Ruler,
  ShoppingBag,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { useReWear } from '../context/ReWearContext';
import {
  GeneratedOutfit,
  OccasionType,
  StyleAesthetic,
  WardrobeItem,
} from '../types/rewear';
import {
  generateOutfitsFromWardrobe,
  StyleLabPreferences,
} from '../services/fashionEngine';
import {
  generateLocalFashionAdvice,
  getLocalAiStatus,
  initLocalTransformersModel,
  LocalAiStatus,
  parseStylePromptToPrefs,
  rankItemsSemantically,
  recommendSizeFromChart,
  scoreClothingCompatibility,
} from '../services/localAiEngine';
import { FashionImage } from './BrandLogo';
import { StaggerCard } from './MotionPrimitives';

const OCCASIONS: OccasionType[] = [
  'Interview',
  'College',
  'Office',
  'Wedding',
  'Party',
  'Date',
  'Casual outing',
  'Farewell',
  'Festival',
  'Travel',
];

const STYLES: StyleAesthetic[] = [
  'Old Money',
  'Minimalist',
  'Streetwear',
  'Smart Casual',
  'Formal',
  'Traditional Indian',
  'Luxury',
  'Vintage',
  'Oversized',
  'Classic',
];

const WEATHER_OPTIONS: StyleLabPreferences['weather'][] = [
  'Pleasant Bengaluru',
  'Warm & Sunny',
  'Rainy & Cool',
  'Evening Chill',
];

const COLORS = ['Any', 'Ivory', 'Black', 'Navy', 'Camel', 'Olive', 'Emerald', 'Burgundy', 'Cream'];

const QUICK_BRIEFS = [
  'College streetwear look in black under ₹1,500',
  'Wedding traditional Indian look in emerald',
  'Minimalist date night outfit for evening chill',
  'Sharp Old Money tech interview under ₹2,000',
];

export const AIStyleLab: React.FC = () => {
  const {
    wardrobe,
    thriftProducts,
    fitProfile,
    saveOutfit,
    setTodayOutfit,
    openTryOnWithOutfit,
    addToCart,
    setView,
    styleLabPreset,
    clearStyleLabPreset,
    notify,
  } = useReWear();

  const [prefs, setPrefs] = useState<StyleLabPreferences>({
    occasion: 'Interview',
    style: 'Old Money',
    weather: 'Pleasant Bengaluru',
    mood: 'Confident',
    budget: 3000,
    preferredColor: 'Any',
    comfort: 'Structured',
    includeAccessories: true,
  });

  const [naturalPrompt, setNaturalPrompt] = useState('');
  const [detectedTags, setDetectedTags] = useState<string[]>([]);
  const [aiStatus, setAiStatus] = useState<LocalAiStatus>(() => getLocalAiStatus());
  const [aiStatusDetail, setAiStatusDetail] = useState(
    'Ready — instant on-device fashion engine active; optionally enable Transformers.js (all-MiniLM-L6-v2) for neural semantic ranking.',
  );
  const [generating, setGenerating] = useState(false);
  const [semanticRanking, setSemanticRanking] = useState<string[]>([]);
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});
  const [variationTick, setVariationTick] = useState(0);
  const [outfits, setOutfits] = useState<GeneratedOutfit[]>(() =>
    generateOutfitsFromWardrobe(wardrobe, {
      occasion: 'Interview',
      style: 'Old Money',
      weather: 'Pleasant Bengaluru',
      mood: 'Confident',
      budget: 3000,
      preferredColor: 'Any',
      comfort: 'Structured',
      includeAccessories: true,
    }),
  );

  const buildStyledOutfits = (
    targetPrefs: StyleLabPreferences,
    engineName: 'Transformers.js Embeddings' | 'Deterministic Fashion Rubric',
    rotateSeed = 0,
  ): GeneratedOutfit[] => {
    const base = generateOutfitsFromWardrobe(wardrobe, targetPrefs);
    const sizeLabel = recommendSizeFromChart(fitProfile, 'Shirts').regionalLabel;
    return base.map((outfit, idx) => {
      let next = { ...outfit };
      // When user clicks Generate repeatedly with the same filters, rotate pieces through alternatives
      if (rotateSeed > 0) {
        const slots: Array<'top' | 'bottom' | 'outerwear' | 'shoes'> = ['top', 'bottom', 'outerwear', 'shoes'];
        const slot = slots[(rotateSeed + idx) % slots.length];
        const alts = next.alternatives[slot] || [];
        const current = next[slot];
        if (alts.length > 0 && current) {
          const picked = alts[(rotateSeed - 1) % alts.length];
          if (picked && picked.id !== current.id) {
            next = {
              ...next,
              [slot]: picked,
              alternatives: {
                ...next.alternatives,
                [slot]: [...alts.filter((a) => a.id !== picked.id), current],
              },
            };
          }
        }
      }
      return {
        ...next,
        stylingTip: `Recommended Size: ${sizeLabel} · Ranked locally via ${engineName}.`,
      };
    });
  };

  useEffect(() => {
    if (styleLabPreset) {
      const next: StyleLabPreferences = {
        ...prefs,
        occasion: styleLabPreset.occasion || prefs.occasion,
        style: styleLabPreset.style || prefs.style,
      };
      setPrefs(next);
      setOutfits(
        buildStyledOutfits(
          next,
          aiStatus === 'ready' ? 'Transformers.js Embeddings' : 'Deterministic Fashion Rubric',
        ),
      );
      clearStyleLabPreset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [styleLabPreset]);

  // Keep outfit cards live whenever user adjusts dropdowns, budget, or wardrobe contents
  useEffect(() => {
    setOutfits(
      buildStyledOutfits(
        prefs,
        aiStatus === 'ready' ? 'Transformers.js Embeddings' : 'Deterministic Fashion Rubric',
      ),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefs.occasion, prefs.style, prefs.preferredColor, prefs.weather, prefs.budget, wardrobe.length, fitProfile.chestCm, fitProfile.fitPreference]);

  const handleLoadTransformersModel = async () => {
    const status = await initLocalTransformersModel((st, detail) => {
      setAiStatus(st);
      if (detail) setAiStatusDetail(detail);
    });
    if (status === 'ready') {
      notify(
        'Transformers.js Loaded Locally',
        'Browser neural embeddings active — zero cloud API keys used.',
        'success',
      );
    } else {
      notify(
        'On-Device Rule Engine Active',
        'Instant local fashion & size-chart engine running cleanly without external downloads.',
        'default',
      );
    }
  };

  const runGeneration = async (overridePrompt?: string) => {
    const activePrompt = overridePrompt !== undefined ? overridePrompt : naturalPrompt;
    setGenerating(true);

    // Parse natural-language intent into concrete preferences so free-text prompts truly steer outfits
    const parsed = parseStylePromptToPrefs(activePrompt);
    const effectivePrefs: StyleLabPreferences = {
      ...prefs,
      ...parsed.patch,
    };
    const prefsChanged =
      effectivePrefs.occasion !== prefs.occasion ||
      effectivePrefs.style !== prefs.style ||
      effectivePrefs.preferredColor !== prefs.preferredColor ||
      effectivePrefs.weather !== prefs.weather ||
      effectivePrefs.budget !== prefs.budget ||
      effectivePrefs.comfort !== prefs.comfort;

    if (prefsChanged) {
      setPrefs(effectivePrefs);
    }
    setDetectedTags(parsed.detectedTags);

    // Brief skeleton transition so updates are visually clear
    await new Promise((r) => setTimeout(r, 180));

    const queryText =
      activePrompt.trim() ||
      `${effectivePrefs.style} ${effectivePrefs.occasion} ${effectivePrefs.preferredColor !== 'Any' ? effectivePrefs.preferredColor : ''} ${effectivePrefs.weather}`;

    const semantic = await rankItemsSemantically(
      queryText,
      thriftProducts,
      (t) => `${t.name} ${t.brand} ${t.category} ${t.color} ${t.description}`,
    );
    setSemanticRanking(semantic.rankedIds);

    const nextSeed = prefsChanged ? 0 : variationTick + 1;
    setVariationTick(nextSeed);

    const engineLabel =
      semantic.engine === 'transformers' ? 'Transformers.js Embeddings' : 'Deterministic Fashion Rubric';
    const enriched = buildStyledOutfits(effectivePrefs, engineLabel, nextSeed);

    setOutfits(enriched);
    setGenerating(false);
    notify(
      'Local AI Outfits Curated',
      parsed.detectedTags.length > 0
        ? `Matched ${parsed.detectedTags.join(' · ')} across ${enriched.length} outfits.`
        : `Scored ${enriched.length} ${effectivePrefs.style} looks for ${effectivePrefs.occasion}.`,
      'success',
    );
  };

  const handleGenerate = async (e?: React.FormEvent) => {
    e?.preventDefault();
    await runGeneration();
  };

  const localAdvice = useMemo(
    () =>
      generateLocalFashionAdvice({
        query: naturalPrompt,
        occasion: prefs.occasion,
        style: prefs.style,
        preferredColor: prefs.preferredColor,
        budgetInr: prefs.budget,
        wardrobe,
        thrift: thriftProducts,
        fitProfile,
        semanticRankIds: semanticRanking,
        engineLabel:
          aiStatus === 'ready' ? 'Transformers.js Local AI' : 'Lightweight Rule-Based Engine',
      }),
    [naturalPrompt, prefs, wardrobe, thriftProducts, fitProfile, semanticRanking, aiStatus],
  );

  const recommendedThrift = useMemo(
    () =>
      localAdvice.recommendedThriftIds
        .map((id) => thriftProducts.find((t) => t.id === id))
        .filter((x): x is NonNullable<typeof x> => Boolean(x)),
    [localAdvice.recommendedThriftIds, thriftProducts],
  );

  const swapPiece = (
    outfitId: string,
    slot: 'top' | 'bottom' | 'shoes' | 'outerwear',
  ) => {
    setOutfits((prev) =>
      prev.map((o) => {
        if (o.id !== outfitId) return o;
        const current = o[slot];
        const alts = o.alternatives[slot] || [];
        if (!alts.length) return o;
        const [nextItem, ...restAlts] = alts;
        const updatedAlts = current ? [...restAlts, current] : restAlts;
        return {
          ...o,
          [slot]: nextItem,
          alternatives: {
            ...o.alternatives,
            [slot]: updatedAlts,
          },
        };
      }),
    );
  };

  return (
    <div className="min-h-screen bg-[#F8F7F4] dark:bg-[#121212] text-[#111111] dark:text-[#F5F5F5] pt-20 pb-24 lg:pb-16 transition-colors">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#111111]/10 dark:border-[#2E2E2E]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#176B4D] dark:text-[#C5A46D] inline-flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5" />
              Local Browser AI · Transformers.js + Deterministic Fashion Rubric · Zero Cloud Keys
            </p>
            <h1 className="font-editorial text-4xl sm:text-5xl font-normal tracking-tight mt-1">
              AI Styling Dashboard
            </h1>
            <p className="text-sm sm:text-base text-[#5F5F5F] dark:text-[#A3A3A3] mt-1">
              Personalized outfit combinations, clothing compatibility scoring, and real size-chart recommendations running 100% locally.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={aiStatus === 'loading'}
              onClick={() => void handleLoadTransformersModel()}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-colors ${
                aiStatus === 'ready'
                  ? 'bg-[#176B4D]/15 text-[#176B4D] dark:text-[#9BE3C6] border border-[#176B4D]/30'
                  : 'bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111]'
              }`}
            >
              <Cpu className={`w-3.5 h-3.5 ${aiStatus === 'loading' ? 'animate-spin' : ''}`} />
              {aiStatus === 'ready'
                ? 'Transformers.js Active Locally'
                : aiStatus === 'loading'
                  ? 'Loading Local Model...'
                  : 'Enable Transformers.js Local Model'}
            </button>
          </div>
        </div>

        {/* Styling Controls + Local AI Brief */}
        <form
          onSubmit={handleGenerate}
          className="bg-white dark:bg-[#1A1A1A] rounded-3xl border border-[#111111]/10 dark:border-[#2E2E2E] p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-col md:flex-row gap-3">
            <div className="flex-1">
              <label htmlFor="ai-brief" className="block text-xs font-semibold mb-1.5">
                Describe your occasion, vibe, or colour preference
              </label>
              <input
                id="ai-brief"
                type="text"
                value={naturalPrompt}
                onChange={(e) => setNaturalPrompt(e.target.value)}
                placeholder='e.g. "Sharp breathable outfit for a Bengaluru tech interview under ₹2,000"'
                className="w-full px-4 py-2.5 rounded-xl bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/12 dark:border-[#2E2E2E] text-sm"
              />
            </div>
            <div className="md:self-end">
              <button
                type="submit"
                disabled={generating}
                className="w-full md:w-auto px-6 py-2.5 rounded-xl bg-[#176B4D] text-white text-xs font-bold hover:bg-[#135A40] inline-flex items-center justify-center gap-2"
              >
                <Wand2 className="w-4 h-4" />
                {generating ? 'Scoring Outfits...' : 'Generate Local Recommendations'}
              </button>
            </div>
          </div>

          {/* Quick curated prompt starters */}
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className="opacity-60 font-medium">Try a brief:</span>
            {QUICK_BRIEFS.map((brief) => (
              <button
                key={brief}
                type="button"
                onClick={() => {
                  setNaturalPrompt(brief);
                  void runGeneration(brief);
                }}
                className="px-2.5 py-1 rounded-lg bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/10 dark:border-[#2E2E2E] hover:border-[#176B4D] transition-colors"
              >
                {brief}
              </button>
            ))}
          </div>

          {detectedTags.length > 0 && (
            <p className="text-xs font-medium text-[#176B4D] dark:text-[#9BE3C6]">
              Parsed from your brief: {detectedTags.join(' · ')}
            </p>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
            <div>
              <label htmlFor="sl-occ" className="block opacity-70 font-semibold mb-1">
                Occasion
              </label>
              <select
                id="sl-occ"
                value={prefs.occasion}
                onChange={(e) => setPrefs((p) => ({ ...p, occasion: e.target.value as OccasionType }))}
                className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/12 dark:border-[#2E2E2E]"
              >
                {OCCASIONS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="sl-style" className="block opacity-70 font-semibold mb-1">
                Style Aesthetic
              </label>
              <select
                id="sl-style"
                value={prefs.style}
                onChange={(e) => setPrefs((p) => ({ ...p, style: e.target.value as StyleAesthetic }))}
                className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/12 dark:border-[#2E2E2E]"
              >
                {STYLES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="sl-color" className="block opacity-70 font-semibold mb-1">
                Preferred Colour
              </label>
              <select
                id="sl-color"
                value={prefs.preferredColor}
                onChange={(e) => setPrefs((p) => ({ ...p, preferredColor: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/12 dark:border-[#2E2E2E]"
              >
                {COLORS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="sl-weather" className="block opacity-70 font-semibold mb-1">
                Climate Context
              </label>
              <select
                id="sl-weather"
                value={prefs.weather}
                onChange={(e) =>
                  setPrefs((p) => ({ ...p, weather: e.target.value as StyleLabPreferences['weather'] }))
                }
                className="w-full px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/12 dark:border-[#2E2E2E]"
              >
                {WEATHER_OPTIONS.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <label htmlFor="sl-budget" className="block opacity-70 font-semibold mb-1">
                Budget Cap: <strong className="font-mono">₹{prefs.budget.toLocaleString('en-IN')}</strong>
              </label>
              <input
                id="sl-budget"
                type="range"
                min={500}
                max={8000}
                step={250}
                value={prefs.budget}
                onChange={(e) => setPrefs((p) => ({ ...p, budget: Number(e.target.value) }))}
                className="w-full accent-[#176B4D] mt-2"
              />
            </div>
          </div>

          <p className="text-[11px] opacity-65 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#176B4D] dark:text-[#C5A46D]" />
            {aiStatusDetail}
          </p>
        </form>

        {/* Local AI Insights Banner (Size Chart + Colour + Budget) */}
        <section className="grid md:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-2xl bg-white dark:bg-[#1A1A1A] border border-[#111111]/10 dark:border-[#2E2E2E] space-y-1">
            <p className="font-semibold text-[#176B4D] dark:text-[#C5A46D] flex items-center gap-1.5">
              <Ruler className="w-3.5 h-3.5" />
              Garment Size Chart Guidance
            </p>
            <p className="leading-relaxed opacity-85">{localAdvice.sizeTip}</p>
          </div>
          <div className="p-4 rounded-2xl bg-white dark:bg-[#1A1A1A] border border-[#111111]/10 dark:border-[#2E2E2E] space-y-1">
            <p className="font-semibold text-[#176B4D] dark:text-[#C5A46D]">
              Colour &amp; Palette Strategy
            </p>
            <p className="leading-relaxed opacity-85">{localAdvice.colorTip}</p>
          </div>
          <div className="p-4 rounded-2xl bg-white dark:bg-[#1A1A1A] border border-[#111111]/10 dark:border-[#2E2E2E] space-y-1">
            <p className="font-semibold text-[#176B4D] dark:text-[#C5A46D]">
              Budget Alignment ({localAdvice.engineLabel})
            </p>
            <p className="leading-relaxed opacity-85">{localAdvice.budgetTip}</p>
          </div>
        </section>

        {/* Skeleton Loading or Curated Outfit Cards with Compatibility Scoring */}
        {generating ? (
          <div className="grid lg:grid-cols-3 gap-6">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-[460px] rounded-3xl bg-white dark:bg-[#1A1A1A] border border-[#111111]/10 dark:border-[#2E2E2E] p-5 animate-pulse space-y-4"
              >
                <div className="h-6 w-2/3 rounded bg-[#EFECE4] dark:bg-[#262626]" />
                <div className="grid grid-cols-2 gap-3">
                  <div className="h-36 rounded-xl bg-[#EFECE4] dark:bg-[#262626]" />
                  <div className="h-36 rounded-xl bg-[#EFECE4] dark:bg-[#262626]" />
                </div>
                <div className="h-20 rounded-xl bg-[#EFECE4] dark:bg-[#262626]" />
              </div>
            ))}
          </div>
        ) : outfits.length === 0 ? (
          <div className="bg-white dark:bg-[#1A1A1A] rounded-3xl border border-[#111111]/10 dark:border-[#2E2E2E] p-10 text-center space-y-3">
            <h2 className="font-editorial text-2xl">Add a few wardrobe garments to compose outfits</h2>
            <p className="text-xs text-[#5F5F5F] dark:text-[#A3A3A3] max-w-md mx-auto">
              Your digital closet currently has fewer than two pieces. Upload garments in Wardrobe Studio or browse budget-matched pre-loved additions below.
            </p>
            <button
              type="button"
              onClick={() => setView('wardrobe')}
              className="px-5 py-2.5 rounded-xl bg-[#176B4D] text-white text-xs font-bold hover:bg-[#135A40]"
            >
              Open Wardrobe Studio
            </button>
          </div>
        ) : (
          <div className="grid lg:grid-cols-3 gap-6">
            {outfits.map((outfit, idx) => {
              const pieces = [
                { slot: 'outerwear' as const, item: outfit.outerwear },
                { slot: 'fullBody' as const, item: outfit.fullBody },
                { slot: 'top' as const, item: outfit.top },
                { slot: 'bottom' as const, item: outfit.bottom },
                { slot: 'shoes' as const, item: outfit.shoes },
                { slot: 'accessory' as const, item: outfit.accessory },
              ].filter((p): p is { slot: 'outerwear' | 'fullBody' | 'top' | 'bottom' | 'shoes' | 'accessory'; item: WardrobeItem } => Boolean(p.item));

              const compat = scoreClothingCompatibility({
                items: pieces.map((p) => ({
                  name: p.item.name,
                  color: p.item.color,
                  occasions: p.item.occasions,
                  price: 0,
                })),
                occasion: prefs.occasion,
                preferredColor: prefs.preferredColor,
                budgetInr: prefs.budget,
              });

              return (
                <StaggerCard key={outfit.id} index={idx}>
                  <article className="bg-white dark:bg-[#1A1A1A] rounded-3xl border border-[#111111]/10 dark:border-[#2E2E2E] p-5 flex flex-col justify-between h-full space-y-4">
                    <div className="space-y-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#176B4D] dark:text-[#C5A46D]">
                            Look {idx + 1} · {outfit.occasion} · {outfit.style}
                          </p>
                          <h2 className="font-editorial text-2xl font-medium mt-0.5">
                            {outfit.title}
                          </h2>
                        </div>
                        <div className="text-right font-mono tabular-nums shrink-0">
                          <div className="text-xl font-bold text-[#176B4D] dark:text-[#C5A46D]">
                            {compat.overallScore}%
                          </div>
                          <div className="text-[10px] opacity-60">Compatibility</div>
                        </div>
                      </div>

                      {/* Garment Pieces Grid */}
                      <div className="grid grid-cols-2 gap-2.5">
                        {pieces.slice(0, 4).map(({ slot, item }) => {
                          const alts =
                            slot === 'top' || slot === 'bottom' || slot === 'shoes' || slot === 'outerwear'
                              ? outfit.alternatives[slot] || []
                              : [];
                          return (
                            <div
                              key={item.id}
                              className="rounded-xl overflow-hidden bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/8 dark:border-[#2E2E2E]"
                            >
                              <FashionImage
                                src={item.image}
                                alt={item.name}
                                className="w-full h-28 object-cover"
                              />
                              <div className="p-2 flex items-center justify-between gap-1">
                                <div className="min-w-0">
                                  <p className="text-[9px] uppercase opacity-55">{item.category}</p>
                                  <p className="text-[11px] font-semibold truncate">{item.name}</p>
                                </div>
                                {alts.length > 0 && (slot === 'top' || slot === 'bottom' || slot === 'shoes' || slot === 'outerwear') && (
                                  <button
                                    type="button"
                                    title="Swap with another owned piece"
                                    aria-label={`Swap ${item.name}`}
                                    onClick={() => swapPiece(outfit.id, slot)}
                                    className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 shrink-0"
                                  >
                                    <RefreshCw className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Compatibility Rubric Breakdown */}
                      <div className="p-3 rounded-xl bg-[#F8F7F4] dark:bg-[#121212] space-y-1.5 text-[11px]">
                        <div className="flex justify-between font-semibold">
                          <span>{compat.verdict}</span>
                          <span className="font-mono tabular-nums">
                            Colour {compat.colorScore}% · Occasion {compat.formalityScore}%
                          </span>
                        </div>
                        <p className="opacity-75 leading-relaxed">{outfit.explanation}</p>
                        {outfit.stylingTip && (
                          <p className="text-[#176B4D] dark:text-[#9BE3C6] font-medium">
                            {outfit.stylingTip}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#111111]/8 dark:border-[#2E2E2E]">
                      <button
                        type="button"
                        onClick={() => openTryOnWithOutfit(outfit)}
                        className="py-2 rounded-xl bg-[#176B4D] text-white text-xs font-semibold inline-flex items-center justify-center gap-1 hover:bg-[#135A40]"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        2D Try-On
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          saveOutfit(outfit);
                          setSavedIds((prev) => ({ ...prev, [outfit.id]: true }));
                        }}
                        className="py-2 rounded-xl border border-[#111111]/15 dark:border-[#2E2E2E] text-xs font-semibold inline-flex items-center justify-center gap-1"
                      >
                        {savedIds[outfit.id] ? <Check className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
                        {savedIds[outfit.id] ? 'Saved' : 'Save'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setTodayOutfit(outfit)}
                        className="py-2 rounded-xl bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-xs font-semibold"
                      >
                        Wear Today
                      </button>
                    </div>
                  </article>
                </StaggerCard>
              );
            })}
          </div>
        )}

        {/* Budget-Matched Marketplace Suggestions */}
        {recommendedThrift.length > 0 && (
          <section className="bg-white dark:bg-[#1A1A1A] rounded-3xl border border-[#111111]/10 dark:border-[#2E2E2E] p-6 space-y-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#176B4D] dark:text-[#C5A46D]">
                Semantic &amp; Budget Marketplace Matches Under ₹{prefs.budget.toLocaleString('en-IN')}
              </p>
              <h2 className="font-editorial text-2xl mt-0.5">
                Recommended Additions From Pre-Loved Marketplace
              </h2>
            </div>
            <div className="grid sm:grid-cols-3 gap-4">
              {recommendedThrift.map((item) => {
                const sizeMatch = recommendSizeFromChart(fitProfile, item.category, {
                  chestCm: item.chestCm,
                  waistCm: item.waistCm,
                });
                return (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-2xl bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/8 dark:border-[#2E2E2E] flex items-center gap-3"
                  >
                    <FashionImage
                      src={item.image}
                      alt={item.name}
                      className="w-16 h-20 rounded-xl object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0 space-y-1">
                      <p className="text-xs font-bold truncate">{item.name}</p>
                      <p className="text-[11px] opacity-65">
                        Listed {item.size} · Rec {sizeMatch.recommendedSize}
                      </p>
                      <div className="flex items-center justify-between pt-1">
                        <span className="font-mono font-bold text-sm text-[#176B4D] dark:text-[#C5A46D] tabular-nums">
                          ₹{item.price.toLocaleString('en-IN')}
                        </span>
                        <button
                          type="button"
                          onClick={() => addToCart(item)}
                          className="px-2.5 py-1 rounded-lg bg-[#176B4D] text-white text-[11px] font-semibold inline-flex items-center gap-1"
                        >
                          <ShoppingBag className="w-3 h-3" />
                          Bag
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
