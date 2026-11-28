import { OccasionType, StyleAesthetic, ThriftProduct, WardrobeItem } from '../types/rewear';
import { PersonalFitProfile } from './fitEngine';
import { areColorsCompatible, generateOutfitsFromWardrobe, StyleLabPreferences } from './fashionEngine';

export type StandardSizeCode = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL';

export interface SizeChartRow {
  size: StandardSizeCode;
  inLabel: string;
  ukLabel: string;
  euLabel: string;
  chestMinCm: number;
  chestMaxCm: number;
  waistMinCm: number;
  waistMaxCm: number;
  shoulderCm: number;
  hipMaxCm: number;
}

export const GARMENT_SIZE_CHART: SizeChartRow[] = [
  { size: 'XS', inLabel: '36', ukLabel: '34', euLabel: '44', chestMinCm: 84, chestMaxCm: 90, waistMinCm: 68, waistMaxCm: 74, shoulderCm: 41.5, hipMaxCm: 90 },
  { size: 'S', inLabel: '38', ukLabel: '36', euLabel: '46', chestMinCm: 90, chestMaxCm: 96, waistMinCm: 74, waistMaxCm: 80, shoulderCm: 43.5, hipMaxCm: 95 },
  { size: 'M', inLabel: '40', ukLabel: '38', euLabel: '48', chestMinCm: 96, chestMaxCm: 103, waistMinCm: 80, waistMaxCm: 86, shoulderCm: 45.5, hipMaxCm: 101 },
  { size: 'L', inLabel: '42', ukLabel: '40', euLabel: '50-52', chestMinCm: 103, chestMaxCm: 110, waistMinCm: 86, waistMaxCm: 93, shoulderCm: 47.5, hipMaxCm: 107 },
  { size: 'XL', inLabel: '44', ukLabel: '42', euLabel: '54', chestMinCm: 110, chestMaxCm: 118, waistMinCm: 93, waistMaxCm: 101, shoulderCm: 49.5, hipMaxCm: 114 },
  { size: 'XXL', inLabel: '46', ukLabel: '44', euLabel: '56', chestMinCm: 118, chestMaxCm: 128, waistMinCm: 101, waistMaxCm: 112, shoulderCm: 52, hipMaxCm: 122 },
];

export interface SizeRecommendationResult {
  recommendedSize: StandardSizeCode;
  alternateSize: StandardSizeCode | null;
  regionalLabel: string;
  fitVerdict: string;
  confidencePct: number;
  explanation: string;
  chartRow: SizeChartRow;
}

/**
 * Recommends an accurate size from actual garment size charts and user body measurements,
 * incorporating fit preference (Slim / Regular / Relaxed / Oversized) and optional garment flat specs.
 */
export function recommendSizeFromChart(
  fitProfile: PersonalFitProfile,
  category: string,
  garmentSpecs?: { chestCm?: number; waistCm?: number; shoulderCm?: number },
): SizeRecommendationResult {
  const easeBias =
    fitProfile.fitPreference === 'Slim'
      ? -1.5
      : fitProfile.fitPreference === 'Relaxed'
        ? 2.5
        : fitProfile.fitPreference === 'Oversized'
          ? 5.0
          : 0;

  const isBottom = /trouser|jean|chino|pant|denim|bottom/i.test(category);
  const targetChest = fitProfile.chestCm + easeBias;
  const targetWaist = fitProfile.waistCm + (fitProfile.fitPreference === 'Relaxed' ? 2 : 0);

  let bestIdx = 2; // Default M
  let minDelta = Infinity;

  GARMENT_SIZE_CHART.forEach((row, idx) => {
    const midChest = (row.chestMinCm + row.chestMaxCm) / 2;
    const midWaist = (row.waistMinCm + row.waistMaxCm) / 2;
    const delta = isBottom
      ? Math.abs(midWaist - targetWaist) + Math.abs(row.hipMaxCm - 3 - fitProfile.hipCm) * 0.3
      : Math.abs(midChest - targetChest) + Math.abs(row.shoulderCm - fitProfile.shoulderCm) * 0.65;
    if (delta < minDelta) {
      minDelta = delta;
      bestIdx = idx;
    }
  });

  const row = GARMENT_SIZE_CHART[bestIdx];
  const alternateRow =
    bestIdx < GARMENT_SIZE_CHART.length - 1 && (isBottom ? targetWaist > (row.waistMinCm + row.waistMaxCm) / 2 : targetChest > (row.chestMinCm + row.chestMaxCm) / 2)
      ? GARMENT_SIZE_CHART[bestIdx + 1]
      : bestIdx > 0
        ? GARMENT_SIZE_CHART[bestIdx - 1]
        : null;

  const waistInches = Math.max(26, Math.min(46, Math.round(fitProfile.waistCm / 2.54)));
  const regionalLabel = isBottom
    ? `${row.size} · Waist ${waistInches}" (EU ${row.euLabel})`
    : `${row.size} · IN ${row.inLabel} / UK ${row.ukLabel} / EU ${row.euLabel}`;

  let fitVerdict = `${fitProfile.fitPreference} Match`;
  let explanation = isBottom
    ? `Matched waist ${fitProfile.waistCm} cm (${waistInches}") & hip ${fitProfile.hipCm} cm against standard trouser grading.`
    : `Matched chest ${fitProfile.chestCm} cm & shoulder ${fitProfile.shoulderCm} cm for a ${fitProfile.fitPreference.toLowerCase()} drape.`;

  if (garmentSpecs?.chestCm && !isBottom) {
    const ease = Math.round((garmentSpecs.chestCm - fitProfile.chestCm) * 10) / 10;
    if (ease < 2) {
      fitVerdict = 'Runs Tight — Size Up';
      explanation = `Actual garment chest (${garmentSpecs.chestCm} cm) leaves only ${ease} cm ease over your ${fitProfile.chestCm} cm chest.`;
    } else if (ease <= 12) {
      fitVerdict = 'Verified True Fit';
      explanation = `Actual garment chest (${garmentSpecs.chestCm} cm) gives +${ease} cm ease — ideal for your saved profile.`;
    } else {
      fitVerdict = 'Relaxed / Oversized Fit';
      explanation = `Actual garment chest (${garmentSpecs.chestCm} cm) gives +${ease} cm ease for an intentionally roomy cut.`;
    }
  } else if (garmentSpecs?.waistCm && isBottom) {
    const ease = Math.round((garmentSpecs.waistCm - fitProfile.waistCm) * 10) / 10;
    if (ease < 0) {
      fitVerdict = 'Waist Too Snug';
      explanation = `Garment waist (${garmentSpecs.waistCm} cm) is ${Math.abs(ease)} cm smaller than your saved waist.`;
    } else {
      fitVerdict = ease <= 4 ? 'Tailored Waist Match' : 'Relaxed Waist (Belt Recommended)';
      explanation = `Garment waist (${garmentSpecs.waistCm} cm) provides +${ease} cm comfort allowance.`;
    }
  }

  const matchesPreferred = fitProfile.preferredSize && fitProfile.preferredSize === row.size;
  const confidencePct = Math.max(76, Math.min(98, Math.round(95 - minDelta * 1.4 + (matchesPreferred ? 2 : 0))));

  return {
    recommendedSize: row.size,
    alternateSize: alternateRow ? alternateRow.size : null,
    regionalLabel,
    fitVerdict,
    confidencePct,
    explanation,
    chartRow: row,
  };
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Pure clothing compatibility scorer combining color harmony, formality cohesion,
 * occasion fit, and budget alignment.
 */
export function scoreClothingCompatibility(params: {
  items: Array<{ name: string; color: string; formality?: string; occasions?: string[]; price?: number }>;
  occasion: string;
  preferredColor: string;
  budgetInr: number;
}): {
  overallScore: number;
  colorScore: number;
  formalityScore: number;
  budgetScore: number;
  verdict: string;
} {
  const { items, occasion, preferredColor, budgetInr } = params;
  if (items.length === 0) {
    return { overallScore: 0, colorScore: 0, formalityScore: 0, budgetScore: 100, verdict: 'Add pieces to evaluate compatibility.' };
  }

  let colorPairs = 0;
  let colorTotal = 0;
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      colorPairs += 1;
      colorTotal += areColorsCompatible(items[i].color, items[j].color) ? 1 : 0.48;
    }
  }
  let colorScore = colorPairs > 0 ? Math.round((colorTotal / colorPairs) * 100) : 86;
  if (preferredColor !== 'Any' && items.some((i) => i.color.toLowerCase().includes(preferredColor.toLowerCase()))) {
    colorScore = Math.min(100, colorScore + 6);
  }

  const occHits = items.filter((i) =>
    (i.occasions || []).some((o) => o.toLowerCase().includes(occasion.toLowerCase())),
  ).length;
  const formalityScore = Math.min(100, Math.round(70 + (occHits / items.length) * 30));

  const totalCost = items.reduce((sum, i) => sum + (i.price || 0), 0);
  const budgetScore =
    totalCost === 0
      ? 100
      : totalCost <= budgetInr
        ? 98
        : Math.max(45, Math.round(98 - ((totalCost - budgetInr) / Math.max(500, budgetInr)) * 45));

  const overallScore = Math.round(colorScore * 0.45 + formalityScore * 0.35 + budgetScore * 0.2);
  const verdict =
    overallScore >= 88
      ? 'Exceptional Editorial Cohesion'
      : overallScore >= 76
        ? 'Balanced Everyday Pairing'
        : 'Bold Contrast — Consider Neutralizing One Layer';

  return { overallScore, colorScore, formalityScore, budgetScore, verdict };
}

export interface ParsedPromptResult {
  patch: Partial<StyleLabPreferences>;
  detectedTags: string[];
}

/**
 * Parses a natural-language styling brief (e.g. "Relaxed streetwear outfit for college party
 * in black under ₹1500") into structured StyleLabPreferences so AI Lab responds accurately
 * to free-text prompts both with and without Transformers.js embeddings loaded.
 */
export function parseStylePromptToPrefs(prompt: string): ParsedPromptResult {
  const text = prompt.trim().toLowerCase();
  if (!text) return { patch: {}, detectedTags: [] };

  const patch: Partial<StyleLabPreferences> = {};
  const detectedTags: string[] = [];

  const occasionRules: Array<[RegExp, OccasionType]> = [
    [/\b(wedding|shaadi|sangeet|reception|baraat|mehendi)\b/i, 'Wedding'],
    [/\b(interview|placement|pitch|boardroom)\b/i, 'Interview'],
    [/\b(office|work|corporate|client|meeting)\b/i, 'Office'],
    [/\b(college|campus|university|class|lecture)\b/i, 'College'],
    [/\b(party|club|cocktail|night\s*out|birthday)\b/i, 'Party'],
    [/\b(date|dinner|romantic|anniversary|wine)\b/i, 'Date'],
    [/\b(farewell|convocation|prom|gala)\b/i, 'Farewell'],
    [/\b(festival|diwali|puja|navratri|eid|festive|ethnic\s*day)\b/i, 'Festival'],
    [/\b(travel|flight|airport|vacation|trip|weekend\s*getaway)\b/i, 'Travel'],
    [/\b(casual|brunch|coffee|outing|mall|everyday|hangout)\b/i, 'Casual outing'],
  ];
  for (const [regex, occ] of occasionRules) {
    if (regex.test(text)) {
      patch.occasion = occ;
      detectedTags.push(occ);
      break;
    }
  }

  const styleRules: Array<[RegExp, StyleAesthetic]> = [
    [/\b(old\s*money|quiet\s*luxury|preppy|heritage)\b/i, 'Old Money'],
    [/\b(streetwear|street|hype|urban|sneakerhead)\b/i, 'Streetwear'],
    [/\b(traditional|ethnic|indian|kurta|sherwani|lehenga|saree|desi)\b/i, 'Traditional Indian'],
    [/\b(minimal|minimalist|clean|monochrome|capsule)\b/i, 'Minimalist'],
    [/\b(oversized|baggy|boxy|slouchy)\b/i, 'Oversized'],
    [/\b(vintage|retro|90s|thrift|archive)\b/i, 'Vintage'],
    [/\b(luxury|couture|editorial|high[\s-]*fashion)\b/i, 'Luxury'],
    [/\b(formal|sharp|tailored|suit|business|blazer)\b/i, 'Formal'],
    [/\b(smart\s*casual|semi[\s-]*formal|elevated\s*casual)\b/i, 'Smart Casual'],
    [/\b(classic|timeless)\b/i, 'Classic'],
  ];
  for (const [regex, st] of styleRules) {
    if (regex.test(text)) {
      patch.style = st;
      detectedTags.push(st);
      break;
    }
  }

  const colorRules: Array<[RegExp, string]> = [
    [/\b(black|obsidian|onyx|noir)\b/i, 'Black'],
    [/\b(ivory|white|off[\s-]*white)\b/i, 'Ivory'],
    [/\b(navy|midnight\s*blue|dark\s*blue)\b/i, 'Navy'],
    [/\b(camel|tan|khaki|beige|sand)\b/i, 'Camel'],
    [/\b(olive|sage|moss)\b/i, 'Olive'],
    [/\b(emerald|forest|green)\b/i, 'Emerald'],
    [/\b(burgundy|maroon|wine|crimson|red)\b/i, 'Burgundy'],
    [/\b(cream|oatmeal|ecru)\b/i, 'Cream'],
  ];
  for (const [regex, col] of colorRules) {
    if (regex.test(text)) {
      patch.preferredColor = col;
      detectedTags.push(col);
      break;
    }
  }

  if (/\b(summer|hot|warm|sunny|breathable|linen|humid)\b/i.test(text)) {
    patch.weather = 'Warm & Sunny';
    detectedTags.push('Warm & Sunny');
  } else if (/\b(rain|rainy|monsoon|drizzle|wet)\b/i.test(text)) {
    patch.weather = 'Rainy & Cool';
    detectedTags.push('Rainy & Cool');
  } else if (/\b(chill|chilly|cold|winter|evening|night|layering)\b/i.test(text)) {
    patch.weather = 'Evening Chill';
    detectedTags.push('Evening Chill');
  }

  if (/\b(relaxed|comfy|comfortable|loose|easy)\b/i.test(text)) {
    patch.comfort = 'Relaxed';
  } else if (/\b(structured|sharp|crisp|tailored)\b/i.test(text)) {
    patch.comfort = 'Structured';
  }

  const budgetMatch = text.match(/(?:under|below|max|budget|within|upto|up\s*to|₹|rs\.?)\s*₹?\s*([0-9][0-9,]{2,5})/i);
  if (budgetMatch) {
    const parsedNum = Number(budgetMatch[1].replace(/,/g, ''));
    if (Number.isFinite(parsedNum) && parsedNum >= 300) {
      const clamped = Math.max(500, Math.min(8000, Math.round(parsedNum / 250) * 250));
      patch.budget = clamped;
      detectedTags.push(`≤ ₹${clamped.toLocaleString('en-IN')}`);
    }
  }

  return { patch, detectedTags };
}

export interface LocalFashionAdvice {
  headline: string;
  summary: string;
  colorTip: string;
  budgetTip: string;
  sizeTip: string;
  recommendedThriftIds: string[];
  recommendedWardrobeIds: string[];
  engineLabel: 'Transformers.js Local AI' | 'Lightweight Rule-Based Engine';
}

export function generateLocalFashionAdvice(params: {
  query: string;
  occasion: OccasionType;
  style: StyleAesthetic;
  preferredColor: string;
  budgetInr: number;
  wardrobe: WardrobeItem[];
  thrift: ThriftProduct[];
  fitProfile: PersonalFitProfile;
  semanticRankIds?: string[];
  engineLabel?: LocalFashionAdvice['engineLabel'];
}): LocalFashionAdvice {
  const {
    query,
    occasion,
    style,
    preferredColor,
    budgetInr,
    wardrobe,
    thrift,
    fitProfile,
    semanticRankIds,
    engineLabel = 'Lightweight Rule-Based Engine',
  } = params;

  const prefs: StyleLabPreferences = {
    occasion,
    style,
    weather: 'Pleasant Bengaluru',
    mood: 'Confident',
    budget: budgetInr,
    preferredColor,
    comfort: 'Balanced',
    includeAccessories: true,
  };

  const outfits = generateOutfitsFromWardrobe(wardrobe, prefs);
  const topOutfit = outfits[0];

  const topSize = recommendSizeFromChart(fitProfile, 'Shirts');
  const bottomSize = recommendSizeFromChart(fitProfile, 'Trousers');

  const budgetMatches = thrift
    .filter((t) => t.price <= budgetInr)
    .sort((a, b) => {
      if (semanticRankIds && semanticRankIds.length > 0) {
        const idxA = semanticRankIds.indexOf(a.id);
        const idxB = semanticRankIds.indexOf(b.id);
        if (idxA !== -1 || idxB !== -1) {
          return (idxA === -1 ? 999 : idxA) - (idxB === -1 ? 999 : idxB);
        }
      }
      const colorBoostA =
        preferredColor !== 'Any' && a.color.toLowerCase().includes(preferredColor.toLowerCase()) ? 1 : 0;
      const colorBoostB =
        preferredColor !== 'Any' && b.color.toLowerCase().includes(preferredColor.toLowerCase()) ? 1 : 0;
      if (colorBoostA !== colorBoostB) return colorBoostB - colorBoostA;
      return a.price - b.price;
    })
    .slice(0, 3);

  const wardrobeIds = topOutfit
    ? [topOutfit.fullBody, topOutfit.top, topOutfit.bottom, topOutfit.outerwear, topOutfit.shoes, topOutfit.accessory]
        .filter((x): x is WardrobeItem => Boolean(x))
        .map((x) => x.id)
    : [];

  return {
    headline: topOutfit
      ? `${topOutfit.title} (${topOutfit.rubric.total}/100 Match)`
      : `${style} Curation for ${occasion}`,
    summary: query.trim()
      ? `Tailored for "${query.trim()}" using your ${wardrobe.length}-piece closet and ${style} aesthetic (${occasion}).`
      : `Built locally for ${occasion} in a ${style} palette without requiring any cloud AI API keys.`,
    colorTip:
      preferredColor === 'Any'
        ? 'Anchor with Ivory, Obsidian, or Navy neutrals and introduce one warm accent such as Camel or Forest.'
        : `Prioritizing ${preferredColor} pieces balanced against clean Ivory, Charcoal, or Sand neutrals.`,
    budgetTip:
      budgetMatches.length > 0
        ? `Found ${budgetMatches.length} pre-loved marketplace pieces under ₹${budgetInr.toLocaleString('en-IN')} starting at ₹${budgetMatches[0].price}.`
        : `Your owned wardrobe covers this brief at ₹0 additional spend.`,
    sizeTip: `Size Chart Match: Tops ${topSize.regionalLabel} · Bottoms ${bottomSize.regionalLabel} (${fitProfile.fitPreference} fit).`,
    recommendedThriftIds: budgetMatches.map((t) => t.id),
    recommendedWardrobeIds: wardrobeIds,
    engineLabel,
  };
}

// ---------- Transformers.js Browser Local AI Runtime ----------

export type LocalAiStatus = 'idle' | 'loading' | 'ready' | 'fallback';

type FeatureExtractorFn = (
  text: string,
  options?: { pooling?: 'mean'; normalize?: boolean },
) => Promise<{ data: Float32Array | number[] }>;

let extractorPromise: Promise<FeatureExtractorFn> | null = null;
let currentStatus: LocalAiStatus = 'idle';
const embeddingCache = new Map<string, number[]>();

export function getLocalAiStatus(): LocalAiStatus {
  return currentStatus;
}

/**
 * Loads a lightweight open-source sentence embedding model (Xenova/all-MiniLM-L6-v2)
 * locally in the browser using Transformers.js. Falls back safely on unsupported devices.
 */
export async function initLocalTransformersModel(
  onStatus?: (status: LocalAiStatus, detail?: string) => void,
): Promise<LocalAiStatus> {
  if (currentStatus === 'ready' && extractorPromise) {
    onStatus?.('ready', 'Xenova/all-MiniLM-L6-v2 loaded in browser');
    return 'ready';
  }

  currentStatus = 'loading';
  onStatus?.('loading', 'Initializing Transformers.js browser runtime (Xenova/all-MiniLM-L6-v2)...');

  try {
    if (!extractorPromise) {
      extractorPromise = (async () => {
        const cdnModuleUrl =
          'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.1/+esm';
        const transformers = (await import(/* @vite-ignore */ cdnModuleUrl)) as {
          env?: { allowLocalModels?: boolean };
          pipeline: (
            task: string,
            model: string,
            options?: Record<string, unknown>,
          ) => Promise<unknown>;
        };
        if (transformers.env) {
          transformers.env.allowLocalModels = false;
        }
        const pipe = await transformers.pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2', {
          dtype: 'q8',
          progress_callback: (info: { status?: string; file?: string; progress?: number }) => {
            if (typeof info?.progress === 'number') {
              const pct = Math.max(1, Math.min(100, Math.round(info.progress)));
              onStatus?.(
                'loading',
                `Downloading local browser model (${info.file || 'weights'}) — ${pct}%`,
              );
            } else if (info?.status === 'initiate') {
              onStatus?.('loading', `Fetching ${info.file || 'model file'} into browser cache...`);
            }
          },
        });
        return pipe as unknown as FeatureExtractorFn;
      })();
    }

    const timeout = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Local model init timeout')), 22000),
    );
    await Promise.race([extractorPromise, timeout]);
    currentStatus = 'ready';
    onStatus?.('ready', 'Transformers.js neural embeddings active locally (zero API keys).');
    return 'ready';
  } catch {
    extractorPromise = null;
    currentStatus = 'fallback';
    onStatus?.(
      'fallback',
      'Browser model download unavailable on this network — using instant on-device semantic + rule engine (zero keys).',
    );
    return 'fallback';
  }
}

async function embedTextLocally(text: string): Promise<number[] | null> {
  if (currentStatus !== 'ready' || !extractorPromise) return null;
  const key = text.trim().toLowerCase().slice(0, 240);
  if (embeddingCache.has(key)) return embeddingCache.get(key)!;
  try {
    const extractor = await extractorPromise;
    const output = await extractor(key, { pooling: 'mean', normalize: true });
    const vec = Array.from(output.data);
    embeddingCache.set(key, vec);
    return vec;
  } catch {
    return null;
  }
}

function lexicalSimilarity(query: string, doc: string): number {
  const qTokens = new Set(query.toLowerCase().split(/[^a-z0-9]+/).filter((t) => t.length > 1));
  if (qTokens.size === 0) return 0;
  const dTokens = new Set(doc.toLowerCase().split(/[^a-z0-9]+/).filter((t) => t.length > 1));
  let hits = 0;
  qTokens.forEach((t) => {
    if (dTokens.has(t)) hits += 1;
  });
  return hits / Math.sqrt(qTokens.size * Math.max(1, dTokens.size));
}

/**
 * Ranks clothing items by semantic similarity to a natural-language query using
 * Transformers.js embeddings when loaded, or deterministic lexical scoring otherwise.
 */
export async function rankItemsSemantically<T extends { id: string }>(
  query: string,
  items: T[],
  describe: (item: T) => string,
): Promise<{ rankedIds: string[]; scores: Record<string, number>; engine: 'transformers' | 'rule-based' }> {
  const cleanQuery = query.trim();
  if (!cleanQuery || items.length === 0) {
    return { rankedIds: items.map((i) => i.id), scores: {}, engine: 'rule-based' };
  }

  const qVec = await embedTextLocally(cleanQuery);
  if (qVec) {
    const scored: Array<{ id: string; score: number }> = [];
    for (const item of items.slice(0, 24)) {
      const vec = await embedTextLocally(describe(item));
      const sim = vec ? cosineSimilarity(qVec, vec) : lexicalSimilarity(cleanQuery, describe(item));
      scored.push({ id: item.id, score: Math.round(Math.max(0, sim) * 100) });
    }
    scored.sort((a, b) => b.score - a.score);
    const scores: Record<string, number> = {};
    scored.forEach((s) => {
      scores[s.id] = s.score;
    });
    return { rankedIds: scored.map((s) => s.id), scores, engine: 'transformers' };
  }

  const fallbackScored = items.map((item) => ({
    id: item.id,
    score: Math.round(lexicalSimilarity(cleanQuery, describe(item)) * 100),
  }));
  fallbackScored.sort((a, b) => b.score - a.score);
  const scores: Record<string, number> = {};
  fallbackScored.forEach((s) => {
    scores[s.id] = s.score;
  });
  return { rankedIds: fallbackScored.map((s) => s.id), scores, engine: 'rule-based' };
}
