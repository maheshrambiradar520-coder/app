import {
  FormalityLevel,
  GeneratedOutfit,
  OccasionType,
  OutfitRubricBreakdown,
  RentalProduct,
  StyleAesthetic,
  ThriftProduct,
  WardrobeCategory,
  WardrobeGap,
  WardrobeItem,
} from '../types/rewear';

const NEUTRAL_COLORS = new Set([
  'black',
  'obsidian',
  'white',
  'ivory',
  'cream',
  'beige',
  'sand',
  'charcoal',
  'grey',
  'slate',
  'camel',
  'espresso',
  'brown',
]);

const HARMONIOUS_PAIRS: Array<[string, string]> = [
  ['navy', 'camel'],
  ['navy', 'ivory'],
  ['navy', 'white'],
  ['navy', 'cognac'],
  ['navy', 'cream'],
  ['olive', 'cream'],
  ['olive', 'ivory'],
  ['olive', 'white'],
  ['olive', 'espresso'],
  ['olive', 'cognac'],
  ['forest', 'champagne'],
  ['forest', 'gold'],
  ['forest', 'ivory'],
  ['emerald', 'gold'],
  ['emerald', 'black'],
  ['indigo', 'white'],
  ['indigo', 'cream'],
  ['indigo', 'espresso'],
  ['indigo', 'camel'],
  ['burgundy', 'gold'],
  ['burgundy', 'ivory'],
  ['burgundy', 'cream'],
  ['sky', 'sand'],
  ['sky', 'navy'],
  ['sky', 'white'],
];

const OCCASION_TARGET_FORMALITY: Record<OccasionType, FormalityLevel[]> = {
  College: ['Casual', 'Smart Casual'],
  Interview: ['Formal', 'Smart Casual'],
  Office: ['Formal', 'Smart Casual'],
  Wedding: ['Festive', 'Formal'],
  Party: ['Smart Casual', 'Formal', 'Casual'],
  Date: ['Smart Casual', 'Formal'],
  'Casual outing': ['Casual', 'Smart Casual'],
  Farewell: ['Formal', 'Festive'],
  Festival: ['Festive', 'Smart Casual'],
  Travel: ['Casual', 'Smart Casual'],
};

export function areColorsCompatible(colorA: string, colorB: string): boolean {
  const a = colorA.toLowerCase();
  const b = colorB.toLowerCase();
  if (a === b) return true;
  if (NEUTRAL_COLORS.has(a) || NEUTRAL_COLORS.has(b)) return true;
  return HARMONIOUS_PAIRS.some(
    ([x, y]) => (a.includes(x) && b.includes(y)) || (a.includes(y) && b.includes(x)),
  );
}

export function scoreColorHarmony(colors: string[]): number {
  const unique = Array.from(new Set(colors.filter(Boolean).map((c) => c.toLowerCase())));
  if (unique.length <= 1) return 26;
  let compatiblePairs = 0;
  let totalPairs = 0;
  for (let i = 0; i < unique.length; i++) {
    for (let j = i + 1; j < unique.length; j++) {
      totalPairs++;
      if (areColorsCompatible(unique[i], unique[j])) {
        compatiblePairs++;
      }
    }
  }
  const ratio = totalPairs === 0 ? 1 : compatiblePairs / totalPairs;
  // Bonus for tonal 2-3 color restraint
  const palettePenalty = unique.length > 4 ? 3 : 0;
  return Math.max(12, Math.min(30, Math.round(ratio * 30) - palettePenalty));
}

export interface StyleLabPreferences {
  occasion: OccasionType;
  style: StyleAesthetic;
  weather: 'Warm & Sunny' | 'Pleasant Bengaluru' | 'Rainy & Cool' | 'Evening Chill';
  mood: 'Confident' | 'Relaxed' | 'Editorial' | 'Minimal';
  budget: number;
  preferredColor: string;
  comfort: 'Structured' | 'Balanced' | 'Relaxed';
  includeAccessories: boolean;
}

export function evaluateOutfitRubric(
  items: WardrobeItem[],
  prefs: StyleLabPreferences,
): OutfitRubricBreakdown {
  if (items.length === 0) {
    return { occasionFit: 0, colorHarmony: 0, styleAlignment: 0, weatherComfort: 0, total: 0 };
  }

  const targetFormalities = OCCASION_TARGET_FORMALITY[prefs.occasion] || ['Smart Casual'];
  let occasionPoints = 0;
  let stylePoints = 0;

  for (const item of items) {
    if (item.occasions.includes(prefs.occasion)) {
      occasionPoints += 1;
    } else if (targetFormalities.includes(item.formality)) {
      occasionPoints += 0.65;
    } else {
      occasionPoints += 0.2;
    }

    if (item.styles.includes(prefs.style)) {
      stylePoints += 1;
    } else {
      stylePoints += 0.35;
    }
  }

  const occasionFit = Math.min(35, Math.round((occasionPoints / items.length) * 35));
  const styleAlignment = Math.min(25, Math.round((stylePoints / items.length) * 25));

  const colors = items.map((i) => i.color);
  let colorHarmony = scoreColorHarmony(colors);
  if (
    prefs.preferredColor &&
    prefs.preferredColor !== 'Any' &&
    colors.some((c) => c.toLowerCase().includes(prefs.preferredColor.toLowerCase()))
  ) {
    colorHarmony = Math.min(30, colorHarmony + 2);
  }

  const hasLayer = items.some((i) => i.category === 'Blazers' || i.category === 'Jackets');
  let weatherComfort = 8;
  if (prefs.weather === 'Rainy & Cool' || prefs.weather === 'Evening Chill') {
    weatherComfort = hasLayer ? 10 : 6;
  } else if (prefs.weather === 'Warm & Sunny') {
    weatherComfort = hasLayer ? 7 : 10;
  } else {
    weatherComfort = 9;
  }

  const total = Math.min(100, occasionFit + colorHarmony + styleAlignment + weatherComfort);
  return { occasionFit, colorHarmony, styleAlignment, weatherComfort, total };
}

function rankItems(
  pool: WardrobeItem[],
  prefs: StyleLabPreferences,
): WardrobeItem[] {
  const targetFormalities = OCCASION_TARGET_FORMALITY[prefs.occasion] || ['Smart Casual'];
  return [...pool].sort((a, b) => {
    const score = (item: WardrobeItem) => {
      let s = 0;
      if (item.occasions.includes(prefs.occasion)) s += 35;
      if (item.styles.includes(prefs.style)) s += 30;
      if (targetFormalities.includes(item.formality)) s += 20;
      if (
        prefs.preferredColor &&
        prefs.preferredColor !== 'Any' &&
        item.color.toLowerCase().includes(prefs.preferredColor.toLowerCase())
      ) {
        s += 12;
      }
      if (item.favorite) s += 4;
      // Favor less-frequently worn items slightly to encourage wardrobe rotation
      s += Math.max(0, 5 - Math.floor(item.wornCount / 5));
      return s;
    };
    return score(b) - score(a);
  });
}

export function generateOutfitsFromWardrobe(
  wardrobe: WardrobeItem[],
  prefs: StyleLabPreferences,
  variationSeed = 0,
): GeneratedOutfit[] {
  const isFormalOccasion =
    prefs.occasion === 'Interview' ||
    prefs.occasion === 'Office' ||
    prefs.occasion === 'Farewell';

  const allTops = wardrobe.filter((i) => i.category === 'Shirts' || i.category === 'T-shirts');
  const refinedTops = isFormalOccasion
    ? allTops.filter((i) => i.formality !== 'Casual' || i.category === 'Shirts')
    : allTops;
  const tops = rankItems(refinedTops.length > 0 ? refinedTops : allTops, prefs);

  const allBottoms = wardrobe.filter((i) => i.category === 'Trousers' || i.category === 'Jeans');
  const refinedBottoms = isFormalOccasion
    ? allBottoms.filter((i) => i.category === 'Trousers' || i.formality !== 'Casual')
    : allBottoms;
  const bottoms = rankItems(refinedBottoms.length > 0 ? refinedBottoms : allBottoms, prefs);

  const fullBody = rankItems(
    wardrobe.filter((i) => i.category === 'Ethnic wear' || i.category === 'Dresses'),
    prefs,
  );
  const allOuterwears = wardrobe.filter((i) => i.category === 'Blazers' || i.category === 'Jackets');
  const refinedOuterwears = isFormalOccasion
    ? allOuterwears.filter((i) => i.category === 'Blazers' || i.formality !== 'Casual')
    : allOuterwears;
  const outerwears = rankItems(refinedOuterwears.length > 0 ? refinedOuterwears : allOuterwears, prefs);

  const footwear = rankItems(
    wardrobe.filter((i) => i.category === 'Sneakers' || i.category === 'Formal shoes'),
    prefs,
  );
  const accessories = rankItems(
    wardrobe.filter((i) => i.category === 'Watches' || i.category === 'Accessories'),
    prefs,
  );

  const outfits: GeneratedOutfit[] = [];
  const wantsTraditional =
    prefs.style === 'Traditional Indian' ||
    prefs.occasion === 'Wedding' ||
    prefs.occasion === 'Festival';

  const titles = [
    `${prefs.style} ${prefs.occasion} Signature`,
    `Curated ${prefs.mood} Silhouette`,
    `Elevated Bengaluru ${prefs.occasion} Edit`,
  ];

  for (let idx = 0; idx < 3; idx++) {
    const offset = (idx + variationSeed) % 3;
    const useFullBody = wantsTraditional && fullBody.length > 0 && idx < Math.min(2, fullBody.length);

    if (useFullBody) {
      const hero = fullBody[(idx + variationSeed) % fullBody.length];
      const shoes = footwear[offset % Math.max(1, footwear.length)];
      const accessory = prefs.includeAccessories
        ? accessories[offset % Math.max(1, accessories.length)]
        : undefined;
      const items = [hero, shoes, accessory].filter((x): x is WardrobeItem => Boolean(x));
      const rubric = evaluateOutfitRubric(items, prefs);
      outfits.push({
        id: `look-${Date.now()}-${idx}-${variationSeed}`,
        title: titles[idx],
        occasion: prefs.occasion,
        style: prefs.style,
        fullBody: hero,
        shoes,
        accessory,
        colorPalette: Array.from(new Set(items.map((i) => i.color))),
        rubric,
        explanation: `Built around your owned ${hero.name} (${hero.color}) paired with ${shoes?.name || 'coordinated footwear'}${accessory ? ` and ${accessory.name}` : ''}. Evaluated via the ReWear Rubric: ${rubric.occasionFit}/35 occasion match and ${rubric.colorHarmony}/30 color harmony.`,
        stylingTip: 'Steam before wearing and keep accessories tonal to let the textile craftsmanship anchor the look.',
        source: 'rubric',
        alternatives: {
          shoes: footwear.filter((f) => f.id !== shoes?.id).slice(0, 3),
        },
      });
    } else {
      const top = tops[(idx + variationSeed) % Math.max(1, tops.length)];
      const compatibleBottoms = bottoms.filter((b) => !top || areColorsCompatible(top.color, b.color));
      const bottomPool = compatibleBottoms.length > 0 ? compatibleBottoms : bottoms;
      const bottom = bottomPool[(idx + variationSeed) % Math.max(1, bottomPool.length)];

      const needsLayer =
        prefs.occasion === 'Interview' ||
        prefs.occasion === 'Office' ||
        prefs.occasion === 'Farewell' ||
        prefs.weather === 'Rainy & Cool' ||
        prefs.weather === 'Evening Chill' ||
        idx === 0;

      const outerwear =
        needsLayer && outerwears.length > 0
          ? outerwears[(idx + variationSeed) % outerwears.length]
          : undefined;
      const shoes = footwear[(idx + variationSeed) % Math.max(1, footwear.length)];
      const accessory =
        prefs.includeAccessories && accessories.length > 0
          ? accessories[(idx + variationSeed) % accessories.length]
          : undefined;

      const items = [top, bottom, outerwear, shoes, accessory].filter(
        (x): x is WardrobeItem => Boolean(x),
      );
      const rubric = evaluateOutfitRubric(items, prefs);

      outfits.push({
        id: `look-${Date.now()}-${idx}-${variationSeed}`,
        title: titles[idx],
        occasion: prefs.occasion,
        style: prefs.style,
        top,
        bottom,
        outerwear,
        shoes,
        accessory,
        colorPalette: Array.from(new Set(items.map((i) => i.color))),
        rubric,
        explanation: `Pairs your ${top?.name || 'top'} with ${bottom?.name || 'bottom'}${outerwear ? `, layered under ${outerwear.name}` : ''}, anchored by ${shoes?.name || 'footwear'}. Scored ${rubric.total}/100 on our deterministic rubric (${rubric.occasionFit}/35 occasion, ${rubric.colorHarmony}/30 colour harmony, ${rubric.styleAlignment}/25 style).`,
        stylingTip:
          prefs.weather === 'Pleasant Bengaluru'
            ? 'Ideal for Bengaluru’s breezy 24°C shift — layer easily transitions from daytime desk to evening café.'
            : `Balanced for ${prefs.weather.toLowerCase()} with a ${prefs.comfort.toLowerCase()} silhouette.`,
        source: 'rubric',
        alternatives: {
          top: tops.filter((t) => t.id !== top?.id).slice(0, 3),
          bottom: bottoms.filter((b) => b.id !== bottom?.id).slice(0, 3),
          shoes: footwear.filter((f) => f.id !== shoes?.id).slice(0, 3),
          outerwear: outerwears.filter((o) => o.id !== outerwear?.id).slice(0, 3),
        },
      });
    }
  }

  return outfits.sort((a, b) => b.rubric.total - a.rubric.total);
}

// SMART GAP FINDER — Computes real unlocked outfit combinations from owned items!
interface CapsuleAnchorRule {
  id: string;
  missingItemName: string;
  category: WardrobeCategory;
  color: string;
  reason: string;
  estimatedNewBudget: number;
  checkOwned: (wardrobe: WardrobeItem[]) => boolean;
  matchThrift: (p: ThriftProduct) => boolean;
  matchRental: (r: RentalProduct) => boolean;
}

const CAPSULE_ANCHORS: CapsuleAnchorRule[] = [
  {
    id: 'gap-white-shirt',
    missingItemName: 'Classic White Linen Oxford Shirt',
    category: 'Shirts',
    color: 'White',
    reason:
      'A crisp white collared shirt is the highest-leverage wardrobe anchor — bridging interviews, college presentations, Old Money layering, and smart casual dinners.',
    estimatedNewBudget: 2200,
    checkOwned: (w) =>
      w.some(
        (i) =>
          i.category === 'Shirts' &&
          (i.color.toLowerCase().includes('white') || i.name.toLowerCase().includes('white')),
      ),
    matchThrift: (p) =>
      p.category === 'Branded Shirts' && p.color.toLowerCase().includes('white'),
    matchRental: (r) => r.name.toLowerCase().includes('white'),
  },
  {
    id: 'gap-navy-blazer',
    missingItemName: 'Structured Midnight Navy Blazer',
    category: 'Blazers',
    color: 'Navy',
    reason:
      'A structured navy blazer multiplies formal and smart-casual combinations across your black pleated trousers, olive chinos, and raw indigo denim.',
    estimatedNewBudget: 6000,
    checkOwned: (w) =>
      w.some(
        (i) =>
          i.category === 'Blazers' &&
          (i.color.toLowerCase().includes('navy') || i.name.toLowerCase().includes('navy')),
      ),
    matchThrift: (p) =>
      p.name.toLowerCase().includes('navy') &&
      (p.name.toLowerCase().includes('blazer') || p.name.toLowerCase().includes('jacket')),
    matchRental: (r) => r.name.toLowerCase().includes('navy'),
  },
  {
    id: 'gap-beige-chinos',
    missingItemName: 'Warm Stone Tailored Chinos',
    category: 'Trousers',
    color: 'Beige',
    reason:
      'Light stone chinos unlock daytime summer pairings with your charcoal streetwear fleece, sky chambray shirt, and espresso leather jacket.',
    estimatedNewBudget: 2500,
    checkOwned: (w) =>
      w.some(
        (i) =>
          i.category === 'Trousers' &&
          (i.color.toLowerCase().includes('beige') || i.color.toLowerCase().includes('khaki')),
      ),
    matchThrift: (p) => p.name.toLowerCase().includes('chinos'),
    matchRental: (r) => r.name.toLowerCase().includes('trouser'),
  },
  {
    id: 'gap-black-sneakers',
    missingItemName: 'Monochrome Stealth Sneakers',
    category: 'Sneakers',
    color: 'Black',
    reason:
      'A dark tonal sneaker anchors monochrome streetwear and Bengaluru monsoon commutes without scuffed white midsoles.',
    estimatedNewBudget: 4500,
    checkOwned: (w) =>
      w.some(
        (i) => i.category === 'Sneakers' && i.color.toLowerCase().includes('black'),
      ),
    matchThrift: (p) => p.category === 'Sneakers',
    matchRental: () => false,
  },
];

export function analyzeWardrobeGaps(
  wardrobe: WardrobeItem[],
  thriftProducts: ThriftProduct[],
  rentalProducts: RentalProduct[],
): WardrobeGap[] {
  const bottoms = wardrobe.filter((i) => i.category === 'Trousers' || i.category === 'Jeans');
  const tops = wardrobe.filter((i) => i.category === 'Shirts' || i.category === 'T-shirts');
  const outerwear = wardrobe.filter((i) => i.category === 'Blazers' || i.category === 'Jackets');
  const footwear = wardrobe.filter((i) => i.category === 'Sneakers' || i.category === 'Formal shoes');

  const gaps: WardrobeGap[] = [];

  for (const rule of CAPSULE_ANCHORS) {
    if (rule.checkOwned(wardrobe)) continue;

    let compatibleItems: WardrobeItem[] = [];
    let outfitsUnlocked = 0;

    if (rule.category === 'Shirts' || rule.category === 'T-shirts') {
      const compatBottoms = bottoms.filter((b) => areColorsCompatible(rule.color, b.color));
      const compatOuter = outerwear.filter((o) => areColorsCompatible(rule.color, o.color));
      const compatShoes = footwear.filter((f) => areColorsCompatible(rule.color, f.color));
      compatibleItems = [...compatBottoms.slice(0, 3), ...compatOuter.slice(0, 2), ...compatShoes.slice(0, 2)];
      // Real valid combinations: bottoms * (1 unlayered + compatible outerwear) * min(2 footwear tones)
      outfitsUnlocked =
        compatBottoms.length * Math.max(1, 1 + Math.min(2, compatOuter.length)) * Math.min(2, Math.max(1, compatShoes.length));
    } else if (rule.category === 'Blazers' || rule.category === 'Jackets') {
      const compatTops = tops.filter((t) => areColorsCompatible(rule.color, t.color));
      const compatBottoms = bottoms.filter((b) => areColorsCompatible(rule.color, b.color));
      compatibleItems = [...compatTops.slice(0, 3), ...compatBottoms.slice(0, 3)];
      outfitsUnlocked = compatTops.length * compatBottoms.length;
    } else if (rule.category === 'Trousers' || rule.category === 'Jeans') {
      const compatTops = tops.filter((t) => areColorsCompatible(rule.color, t.color));
      const compatShoes = footwear.filter((f) => areColorsCompatible(rule.color, f.color));
      compatibleItems = [...compatTops.slice(0, 4), ...compatShoes.slice(0, 2)];
      outfitsUnlocked = compatTops.length * Math.min(2, Math.max(1, compatShoes.length));
    } else {
      const compatBottoms = bottoms.filter((b) => areColorsCompatible(rule.color, b.color));
      const compatTops = tops.filter((t) => areColorsCompatible(rule.color, t.color));
      compatibleItems = [...compatBottoms.slice(0, 3), ...compatTops.slice(0, 3)];
      outfitsUnlocked = Math.min(18, compatBottoms.length * Math.min(3, compatTops.length));
    }

    gaps.push({
      id: rule.id,
      missingItemName: rule.missingItemName,
      category: rule.category,
      color: rule.color,
      reason: rule.reason,
      compatibleWardrobeItems: compatibleItems,
      outfitsUnlocked: Math.max(3, outfitsUnlocked),
      estimatedNewBudget: rule.estimatedNewBudget,
      matchingThriftIds: thriftProducts.filter(rule.matchThrift).slice(0, 3).map((p) => p.id),
      matchingRentalIds: rentalProducts.filter(rule.matchRental).slice(0, 2).map((r) => r.id),
    });
  }

  return gaps.sort((a, b) => b.outfitsUnlocked - a.outfitsUnlocked);
}

// RENTAL DATE VALIDATION & DYNAMIC PRICING
export interface RentalCalculation {
  valid: boolean;
  error?: string;
  days: number;
  rentalFee: number;
  deposit: number;
  deliveryFee: number;
  totalPayable: number;
}

export function hasBookingConflict(
  pickupDate: string,
  returnDate: string,
  bookedRanges: Array<{ start: string; end: string }>,
): boolean {
  const start = new Date(pickupDate).getTime();
  const end = new Date(returnDate).getTime();
  return bookedRanges.some((range) => {
    const rStart = new Date(range.start).getTime();
    const rEnd = new Date(range.end).getTime();
    return start <= rEnd && end >= rStart;
  });
}

export function calculateRentalSummary(
  product: Pick<RentalProduct, 'pricePerDay' | 'deposit' | 'bookedRanges'>,
  pickupDate: string,
  returnDate: string,
  fulfillment: 'Pickup in Chickpet' | 'Bengaluru Doorstep Delivery',
  todayIso = '2026-11-26',
): RentalCalculation {
  if (!pickupDate || !returnDate) {
    return {
      valid: false,
      error: 'Select both pickup and return dates.',
      days: 0,
      rentalFee: 0,
      deposit: product.deposit,
      deliveryFee: 0,
      totalPayable: 0,
    };
  }

  const startMs = new Date(pickupDate).getTime();
  const endMs = new Date(returnDate).getTime();
  const todayMs = new Date(todayIso).getTime();

  if (Number.isNaN(startMs) || Number.isNaN(endMs)) {
    return {
      valid: false,
      error: 'Invalid date format.',
      days: 0,
      rentalFee: 0,
      deposit: product.deposit,
      deliveryFee: 0,
      totalPayable: 0,
    };
  }

  if (startMs < todayMs) {
    return {
      valid: false,
      error: 'Pickup date cannot be in the past.',
      days: 0,
      rentalFee: 0,
      deposit: product.deposit,
      deliveryFee: 0,
      totalPayable: 0,
    };
  }

  const diffDays = Math.round((endMs - startMs) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) {
    return {
      valid: false,
      error: 'Return date must be at least 1 day after pickup date.',
      days: 0,
      rentalFee: 0,
      deposit: product.deposit,
      deliveryFee: 0,
      totalPayable: 0,
    };
  }

  if (diffDays > 14) {
    return {
      valid: false,
      error: 'Maximum standard rental duration is 14 days.',
      days: diffDays,
      rentalFee: 0,
      deposit: product.deposit,
      deliveryFee: 0,
      totalPayable: 0,
    };
  }

  if (hasBookingConflict(pickupDate, returnDate, product.bookedRanges)) {
    return {
      valid: false,
      error: 'Selected dates overlap with an existing confirmed booking.',
      days: diffDays,
      rentalFee: 0,
      deposit: product.deposit,
      deliveryFee: 0,
      totalPayable: 0,
    };
  }

  const rentalFee = diffDays * product.pricePerDay;
  const deliveryFee = fulfillment === 'Bengaluru Doorstep Delivery' ? 99 : 0;
  const totalPayable = rentalFee + product.deposit + deliveryFee;

  return {
    valid: true,
    days: diffDays,
    rentalFee,
    deposit: product.deposit,
    deliveryFee,
    totalPayable,
  };
}

// SELLER EARNINGS CALCULATOR
export interface EarningsCalculation {
  grossMonthly: number;
  commissionAmount: number;
  netMonthly: number;
  projectedAnnualNet: number;
}

export function calculateEarnings(
  dailyRate: number,
  durationDays: number,
  monthlyBookings: number,
  commissionPercent = 15,
): EarningsCalculation {
  const safeDaily = Math.max(0, dailyRate);
  const safeDays = Math.max(1, durationDays);
  const safeBookings = Math.max(0, monthlyBookings);
  const safeCommission = Math.min(50, Math.max(0, commissionPercent));

  const grossMonthly = Math.round(safeDaily * safeDays * safeBookings);
  const commissionAmount = Math.round(grossMonthly * (safeCommission / 100));
  const netMonthly = grossMonthly - commissionAmount;

  return {
    grossMonthly,
    commissionAmount,
    netMonthly,
    projectedAnnualNet: netMonthly * 12,
  };
}

export function calculateDiscountPercent(price: number, originalPrice: number): number {
  if (originalPrice <= 0 || price >= originalPrice) return 0;
  return Math.round(((originalPrice - price) / originalPrice) * 100);
}

// SUSTAINABILITY ANALYTICS (Explicit, transparent illustrative methodology)
export interface SustainabilitySnapshot {
  totalRewears: number;
  utilizationRate: number; // % of wardrobe worn at least once
  thriftCount: number;
  rentalCount: number;
  resoldCount: number;
  moneySavedInr: number;
  illustrativeCo2KgAvoided: number; // Explicit assumption: 6.5 kg CO2e per circular item vs new fast-fashion production
  illustrativeWaterLitersSaved: number; // Explicit assumption: 2,400 L water per diverted garment
}

export function calculateSustainabilityMetrics(params: {
  wardrobe: WardrobeItem[];
  thriftPurchases: number;
  rentalsCompleted: number;
  itemsResold: number;
  moneySavedInr: number;
}): SustainabilitySnapshot {
  const totalRewears = params.wardrobe.reduce((acc, item) => acc + item.wornCount, 0);
  const wornItems = params.wardrobe.filter((i) => i.wornCount > 0).length;
  const utilizationRate =
    params.wardrobe.length === 0
      ? 0
      : Math.round((wornItems / params.wardrobe.length) * 100);

  const circularActions = params.thriftPurchases + params.rentalsCompleted + params.itemsResold;
  const illustrativeCo2KgAvoided = Math.round(circularActions * 6.5 * 10) / 10;
  const illustrativeWaterLitersSaved = circularActions * 2400;

  return {
    totalRewears,
    utilizationRate,
    thriftCount: params.thriftPurchases,
    rentalCount: params.rentalsCompleted,
    resoldCount: params.itemsResold,
    moneySavedInr: params.moneySavedInr,
    illustrativeCo2KgAvoided,
    illustrativeWaterLitersSaved,
  };
}

// RULE-BASED FALLBACK CLOTHING ANALYZER (Clearly labelled when Gemini isn't used)
export function inferRuleBasedClothingTags(fileName: string) {
  const lower = fileName.toLowerCase();
  let category: WardrobeCategory = 'Shirts';
  let formality: FormalityLevel = 'Smart Casual';
  let color = 'Ivory';
  let pattern = 'Solid';

  if (lower.includes('blazer') || lower.includes('suit')) {
    category = 'Blazers';
    formality = 'Formal';
  } else if (lower.includes('kurta') || lower.includes('sherwani') || lower.includes('lehenga')) {
    category = 'Ethnic wear';
    formality = 'Festive';
  } else if (lower.includes('jean') || lower.includes('denim')) {
    category = 'Jeans';
    formality = 'Casual';
  } else if (lower.includes('trouser') || lower.includes('chino') || lower.includes('pant')) {
    category = 'Trousers';
    formality = 'Smart Casual';
  } else if (lower.includes('sneaker') || lower.includes('trainer')) {
    category = 'Sneakers';
    formality = 'Casual';
  } else if (lower.includes('loafer') || lower.includes('oxford') || lower.includes('shoe')) {
    category = 'Formal shoes';
    formality = 'Formal';
  } else if (lower.includes('watch')) {
    category = 'Watches';
    formality = 'Formal';
  } else if (lower.includes('jacket') || lower.includes('leather')) {
    category = 'Jackets';
    formality = 'Smart Casual';
  } else if (lower.includes('hoodie') || lower.includes('tee')) {
    category = 'T-shirts';
    formality = 'Casual';
  } else if (lower.includes('dress')) {
    category = 'Dresses';
    formality = 'Formal';
  }

  if (lower.includes('black') || lower.includes('obsidian')) color = 'Black';
  else if (lower.includes('white')) color = 'White';
  else if (lower.includes('navy') || lower.includes('indigo')) color = 'Navy';
  else if (lower.includes('olive') || lower.includes('green') || lower.includes('emerald')) color = 'Olive';
  else if (lower.includes('camel') || lower.includes('brown') || lower.includes('cognac')) color = 'Camel';
  else if (lower.includes('burgundy') || lower.includes('red')) color = 'Burgundy';

  if (lower.includes('stripe')) pattern = 'Striped';
  else if (lower.includes('check')) pattern = 'Checked';
  else if (lower.includes('embroider')) pattern = 'Embroidered';

  return {
    suggestedName: `${color} ${category.replace(/s$/, '')} (Review Tag)`,
    category,
    dominantColor: color,
    secondaryColors: [] as string[],
    pattern,
    visibleMaterial: 'Unverified — confirm fabric feel manually',
    formality,
    suitableOccasions:
      formality === 'Formal'
        ? (['Interview', 'Office', 'Farewell'] as OccasionType[])
        : formality === 'Festive'
          ? (['Wedding', 'Festival'] as OccasionType[])
          : (['College', 'Casual outing', 'Travel'] as OccasionType[]),
    compatibleColors: ['Ivory', 'Obsidian', 'Camel', 'Navy'],
    stylingSuggestions:
      'Rule-based tag draft generated from filename heuristics. Edit any field to match the physical garment.',
    visibleBrand: '',
  };
}

// TRAVEL PACKING ASSISTANT
export function buildTravelCapsule(wardrobe: WardrobeItem[], tripDays: number, tripType: 'Business' | 'Weekend Getaway' | 'Wedding Trip') {
  const safeDays = Math.min(10, Math.max(2, tripDays));
  const targetOccasion: OccasionType =
    tripType === 'Business' ? 'Office' : tripType === 'Wedding Trip' ? 'Wedding' : 'Travel';

  const topsCount = Math.min(safeDays, 5);
  const bottomsCount = Math.max(2, Math.ceil(safeDays / 2));

  const pickByCat = (cats: WardrobeCategory[], count: number) =>
    wardrobe
      .filter((i) => cats.includes(i.category))
      .sort((a, b) => Number(b.occasions.includes(targetOccasion)) - Number(a.occasions.includes(targetOccasion)))
      .slice(0, count);

  const selected = [
    ...pickByCat(['Shirts', 'T-shirts'], topsCount),
    ...pickByCat(['Trousers', 'Jeans'], bottomsCount),
    ...pickByCat(['Blazers', 'Jackets'], 1),
    ...(tripType === 'Wedding Trip' ? pickByCat(['Ethnic wear', 'Dresses'], 2) : []),
    ...pickByCat(['Sneakers', 'Formal shoes'], 2),
    ...pickByCat(['Watches', 'Accessories'], 1),
  ];

  const uniqueMap = new Map(selected.map((i) => [i.id, i]));
  return Array.from(uniqueMap.values());
}
