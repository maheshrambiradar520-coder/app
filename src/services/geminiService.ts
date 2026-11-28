import { GeneratedOutfit, RentalProduct, ThriftProduct, UserProfile, WardrobeItem } from '../types/rewear';
import { StyleLabPreferences } from './fashionEngine';
import { PersonalFitProfile } from './fitEngine';
import { generateLocalFashionAdvice, recommendSizeFromChart } from './localAiEngine';

export interface LiveWeatherResult {
  live: boolean;
  temperatureC: number | null;
  humidityPercent?: number;
  windKmh?: number;
  condition: string;
  styleAdvice: string;
}

export interface IntegrationServiceStatus {
  id: string;
  name: string;
  status: 'connected' | 'fallback_active' | 'unconfigured' | 'awaiting_config';
  detail: string;
}

export interface ListingSuggestion {
  description: string;
  stylingNote: string;
  suggestedResalePrice: number;
  suggestedRentalPrice: number;
  pricingAssumption: string;
}

export async function checkAiHealth(): Promise<{ geminiConfigured: boolean; model?: string; keylessMode?: boolean }> {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) return { geminiConfigured: false, keylessMode: true };
    return (await res.json()) as { geminiConfigured: boolean; model?: string; keylessMode?: boolean };
  } catch {
    return { geminiConfigured: false, keylessMode: true };
  }
}

export async function fetchIntegrationsStatus(): Promise<{
  checkedAt: string;
  services: IntegrationServiceStatus[];
} | null> {
  try {
    const res = await fetch('/api/integrations/status');
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function fetchLiveWeather(lat = 12.9716, lng = 77.5946): Promise<LiveWeatherResult> {
  try {
    const res = await fetch(`/api/weather?lat=${lat}&lng=${lng}`);
    if (!res.ok) throw new Error('Weather failed');
    return (await res.json()) as LiveWeatherResult;
  } catch {
    return {
      live: false,
      temperatureC: null,
      condition: 'Weather unavailable',
      styleAdvice: 'Check local conditions before selecting heavy layers.',
    };
  }
}

/**
 * Keyless local listing copy & resale/rental pricing helper (runs 100% locally in browser).
 */
export async function suggestListingLocally(params: {
  name: string;
  category: string;
  brand?: string;
  condition: string;
  originalPrice: number;
}): Promise<{ ok: true; suggestion: ListingSuggestion; model: string }> {
  const original = Math.max(300, Number(params.originalPrice) || 2000);
  const conditionFactor =
    params.condition.includes('Mint') ? 0.42 : params.condition.includes('Grade A') ? 0.34 : 0.28;
  const suggestedResalePrice = Math.max(250, Math.round((original * conditionFactor) / 10) * 10);
  const suggestedRentalPrice = Math.max(80, Math.round((original * 0.06) / 10) * 10);
  const brandPrefix = params.brand?.trim() ? `${params.brand.trim()} ` : '';

  return {
    ok: true,
    model: 'ReWear Local Pricing & Copy Engine',
    suggestion: {
      description: `Pre-loved ${brandPrefix}${params.name.trim()} (${params.category}) in ${params.condition} condition. Cleanly inspected, freshly steamed, and ready for sustainable re-wear across Bengaluru.`,
      stylingNote: `Pair this ${params.category.toLowerCase()} with crisp ivory or obsidian staples to anchor an effortless circular capsule.`,
      suggestedResalePrice,
      suggestedRentalPrice,
      pricingAssumption: `Calculated locally as ${Math.round(conditionFactor * 100)}% of original retail (₹${original.toLocaleString('en-IN')}) for resale and ~6%/day for occasion rentals.`,
    },
  };
}

/**
 * Local keyless outfit narration & size-aware notes (replaces paid cloud AI call).
 */
export async function enrichOutfitsLocally(
  preferences: StyleLabPreferences,
  outfits: GeneratedOutfit[],
  naturalPrompt?: string,
  fitProfile?: PersonalFitProfile,
): Promise<{
  ok: true;
  model: string;
  notes: Array<{ id: string; editorialTitle: string; explanation: string; stylingTip: string }>;
}> {
  const sizeHint = fitProfile ? recommendSizeFromChart(fitProfile, 'Shirts').regionalLabel : 'Regular Tailored Fit';
  const notes = outfits.map((o) => {
    const pieces = [o.fullBody, o.top, o.bottom, o.outerwear, o.shoes, o.accessory]
      .filter((i): i is WardrobeItem => Boolean(i))
      .map((i) => i.name);
    const briefNote = naturalPrompt?.trim()
      ? ` Curated for your brief "${naturalPrompt.trim().slice(0, 60)}".`
      : '';
    return {
      id: o.id,
      editorialTitle: o.title,
      explanation: `${o.explanation}${briefNote}`,
      stylingTip: `Recommended fit calibration: ${sizeHint}. Anchor with ${pieces[0] || 'your primary piece'} and keep accessories intentional for ${preferences.occasion}.`,
    };
  });
  return {
    ok: true,
    model: 'Transformers.js + Local Fashion Engine',
    notes,
  };
}

/**
 * Keyless local stylist response generator (never requires cloud API keys).
 */
export async function sendLocalStylistAdvice(params: {
  message: string;
  wardrobe: WardrobeItem[];
  thrift: ThriftProduct[];
  rentals: RentalProduct[];
  profile: UserProfile;
  fitProfile: PersonalFitProfile;
  semanticRankIds?: string[];
  engineLabel?: 'Transformers.js Local AI' | 'Lightweight Rule-Based Engine';
}) {
  const q = params.message.toLowerCase();
  const occasion = q.includes('interview')
    ? 'Interview'
    : q.includes('wedding')
      ? 'Wedding'
      : q.includes('college')
        ? 'College'
        : q.includes('party') || q.includes('date')
          ? 'Date'
          : 'Office';
  const style = q.includes('street')
    ? 'Streetwear'
    : q.includes('ethnic') || q.includes('kurta') || q.includes('wedding')
      ? 'Traditional Indian'
      : q.includes('minimal')
        ? 'Minimalist'
        : 'Old Money';

  const budgetMatch = q.match(/(?:under|below|max|₹|rs\.?\s*)(\d{3,5})/i);
  const budgetInr = budgetMatch ? Number(budgetMatch[1]) : params.profile.monthlyBudget;

  return generateLocalFashionAdvice({
    query: params.message,
    occasion,
    style,
    preferredColor: 'Any',
    budgetInr,
    wardrobe: params.wardrobe,
    thrift: params.thrift,
    fitProfile: params.fitProfile,
    semanticRankIds: params.semanticRankIds,
    engineLabel: params.engineLabel,
  });
}
