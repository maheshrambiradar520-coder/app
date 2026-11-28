import { ThriftProduct, WardrobeItem } from '../types/rewear';

export interface ParsedSmartQuery {
  raw: string;
  maxPrice?: number;
  minPrice?: number;
  color?: string;
  size?: string;
  conditionKeyword?: string;
  tokens: string[];
}

const KNOWN_COLORS = [
  'black',
  'white',
  'ivory',
  'navy',
  'blue',
  'olive',
  'green',
  'emerald',
  'camel',
  'beige',
  'cream',
  'grey',
  'gray',
  'charcoal',
  'brown',
  'tan',
  'burgundy',
  'maroon',
  'red',
  'gold',
  'indigo',
  'obsidian',
  'stone',
  'khaki',
];

const STOP_WORDS = new Set([
  'find',
  'me',
  'a',
  'an',
  'the',
  'for',
  'with',
  'near',
  'in',
  'of',
  'to',
  'show',
  'looking',
  'under',
  'below',
  'less',
  'than',
  'above',
  'over',
  'rs',
  'inr',
  'rupees',
  'size',
  'cheap',
  'affordable',
  'bengaluru',
  'bangalore',
  'chickpet',
]);

/**
 * Pure natural-language parser for AI Smart Search queries such as:
 *   "black oversized jacket under ₹1500"
 *   "mint white shirt size M below 900"
 */
export function parseSmartSearchQuery(rawQuery: string): ParsedSmartQuery {
  const raw = rawQuery.trim();
  if (!raw) return { raw: '', tokens: [] };

  let normalized = raw.toLowerCase();
  let maxPrice: number | undefined;
  let minPrice: number | undefined;
  let color: string | undefined;
  let size: string | undefined;
  let conditionKeyword: string | undefined;

  // Parse budget ceiling: "under ₹1,500", "below 900", "< 1000"
  const maxMatch = normalized.match(/(?:under|below|less\s+than|max|<=?)\s*(?:₹|rs\.?|inr)?\s*([\d,]+)/i);
  if (maxMatch) {
    const val = Number(maxMatch[1].replace(/,/g, ''));
    if (Number.isFinite(val) && val > 0) {
      maxPrice = val;
    }
    normalized = normalized.replace(maxMatch[0], ' ');
  }

  // Parse budget floor: "above ₹500", "over 1000"
  const minMatch = normalized.match(/(?:above|over|min|>=?)\s*(?:₹|rs\.?|inr)?\s*([\d,]+)/i);
  if (minMatch) {
    const val = Number(minMatch[1].replace(/,/g, ''));
    if (Number.isFinite(val) && val > 0) {
      minPrice = val;
    }
    normalized = normalized.replace(minMatch[0], ' ');
  }

  // Parse explicit size: "size M", "size xl", "uk 9"
  const sizeMatch = normalized.match(/\b(?:size\s+(xs|s|m|l|xl|xxl|28|30|32|34|36)|uk\s*\d{1,2})\b/i);
  if (sizeMatch) {
    size = (sizeMatch[1] || sizeMatch[0]).toUpperCase().replace(/\s+/g, ' ');
    normalized = normalized.replace(sizeMatch[0], ' ');
  }

  // Parse condition hints
  if (/\b(mint|like\s+new|brand\s+new)\b/i.test(normalized)) {
    conditionKeyword = 'mint';
    normalized = normalized.replace(/\b(mint|like\s+new|brand\s+new)\b/gi, ' ');
  } else if (/\b(vintage|patina)\b/i.test(normalized)) {
    conditionKeyword = 'vintage';
  }

  // Extract recognized color
  for (const c of KNOWN_COLORS) {
    const re = new RegExp(`\\b${c}\\b`, 'i');
    if (re.test(normalized)) {
      color = c;
      normalized = normalized.replace(re, ' ');
      break;
    }
  }

  const tokens = normalized
    .replace(/[₹,.-]/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));

  return {
    raw,
    maxPrice,
    minPrice,
    color,
    size,
    conditionKeyword,
    tokens,
  };
}

export function matchesSmartQuery(product: ThriftProduct, parsed: ParsedSmartQuery): boolean {
  if (!parsed.raw) return true;
  if (parsed.maxPrice !== undefined && product.price > parsed.maxPrice) return false;
  if (parsed.minPrice !== undefined && product.price < parsed.minPrice) return false;

  if (parsed.size) {
    const prodSize = product.size.toUpperCase();
    if (prodSize !== parsed.size && !prodSize.includes(parsed.size)) {
      return false;
    }
  }

  if (parsed.conditionKeyword) {
    if (!product.condition.toLowerCase().includes(parsed.conditionKeyword)) {
      return false;
    }
  }

  const haystack = `${product.name} ${product.brand} ${product.category} ${product.color} ${product.seller} ${product.description} ${product.location}`.toLowerCase();

  if (parsed.color) {
    const colorAliases: Record<string, string[]> = {
      black: ['black', 'obsidian', 'charcoal', 'onyx'],
      white: ['white', 'ivory', 'cream', 'optic'],
      brown: ['brown', 'camel', 'cognac', 'tan', 'espresso'],
      grey: ['grey', 'gray', 'slate', 'graphite'],
      gray: ['grey', 'gray', 'slate', 'graphite'],
      green: ['green', 'emerald', 'olive', 'forest'],
      blue: ['blue', 'navy', 'indigo', 'denim'],
    };
    const candidates = colorAliases[parsed.color] || [parsed.color];
    if (!candidates.some((c) => haystack.includes(c))) return false;
  }

  for (const token of parsed.tokens) {
    if (!haystack.includes(token)) return false;
  }

  return true;
}

export type WardrobeUsageBucket = 'all' | 'frequent' | 'unused';

export function filterWardrobeByUsage(
  items: WardrobeItem[],
  bucket: WardrobeUsageBucket,
): WardrobeItem[] {
  if (bucket === 'frequent') {
    return items.filter((item) => item.wornCount >= 4).sort((a, b) => b.wornCount - a.wornCount);
  }
  if (bucket === 'unused') {
    return items.filter((item) => item.wornCount <= 1).sort((a, b) => a.wornCount - b.wornCount);
  }
  return items;
}
