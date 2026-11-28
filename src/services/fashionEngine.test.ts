import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeWardrobeGaps,
  areColorsCompatible,
  buildTravelCapsule,
  calculateDiscountPercent,
  calculateEarnings,
  calculateRentalSummary,
  calculateSustainabilityMetrics,
  generateOutfitsFromWardrobe,
} from './fashionEngine';
import {
  INITIAL_RENTAL_PRODUCTS,
  INITIAL_THRIFT_PRODUCTS,
  INITIAL_WARDROBE,
} from '../data/demoData';

test('color compatibility accepts neutral pairings and harmonious tones', () => {
  assert.equal(areColorsCompatible('Navy', 'Camel'), true);
  assert.equal(areColorsCompatible('Black', 'Emerald'), true);
  assert.equal(areColorsCompatible('Forest', 'Champagne'), true);
});

test('outfit generator returns 3 looks strictly referencing owned wardrobe item IDs with deterministic rubric scores', () => {
  const ownedIds = new Set(INITIAL_WARDROBE.map((w) => w.id));
  const looks = generateOutfitsFromWardrobe(INITIAL_WARDROBE, {
    occasion: 'Interview',
    style: 'Old Money',
    weather: 'Pleasant Bengaluru',
    mood: 'Confident',
    budget: 3000,
    preferredColor: 'Any',
    comfort: 'Structured',
    includeAccessories: true,
  });

  assert.equal(looks.length, 3);
  for (const look of looks) {
    assert.ok(look.rubric.total >= 40 && look.rubric.total <= 100);
    const items = [look.top, look.bottom, look.shoes, look.outerwear, look.accessory, look.fullBody].filter(Boolean);
    assert.ok(items.length >= 3);
    for (const item of items) {
      assert.ok(ownedIds.has(item!.id), `Invented item ID found: ${item!.id}`);
    }
  }
});

test('smart gap finder identifies missing classic white shirt and computes real unlocked combinations', () => {
  const gaps = analyzeWardrobeGaps(
    INITIAL_WARDROBE,
    INITIAL_THRIFT_PRODUCTS,
    INITIAL_RENTAL_PRODUCTS,
  );
  assert.ok(gaps.length >= 2);
  const whiteShirtGap = gaps.find((g) => g.id === 'gap-white-shirt');
  assert.ok(whiteShirtGap, 'Expected Classic White Linen Oxford Shirt gap');
  assert.ok(whiteShirtGap!.outfitsUnlocked >= 6);
  assert.ok(whiteShirtGap!.matchingThriftIds.length >= 1);
  assert.ok(whiteShirtGap!.compatibleWardrobeItems.length >= 3);
});

test('rental summary validates dates, rejects conflicts, and calculates total accurately', () => {
  const suit = INITIAL_RENTAL_PRODUCTS[0]; // ₹400/day, ₹1500 deposit, booked 2026-12-04..2026-12-06
  const valid = calculateRentalSummary(
    suit,
    '2026-12-01',
    '2026-12-03',
    'Bengaluru Doorstep Delivery',
    '2026-11-26',
  );
  assert.equal(valid.valid, true);
  assert.equal(valid.days, 2);
  assert.equal(valid.rentalFee, 800);
  assert.equal(valid.deposit, 1500);
  assert.equal(valid.deliveryFee, 99);
  assert.equal(valid.totalPayable, 2399);

  const invalidOrder = calculateRentalSummary(
    suit,
    '2026-12-03',
    '2026-12-01',
    'Pickup in Chickpet',
    '2026-11-26',
  );
  assert.equal(invalidOrder.valid, false);

  const conflict = calculateRentalSummary(
    suit,
    '2026-12-05',
    '2026-12-07',
    'Pickup in Chickpet',
    '2026-11-26',
  );
  assert.equal(conflict.valid, false);
});

test('earnings calculator matches ₹400/day x 3 days x 4 bookings with 15% commission = ₹4,080 net', () => {
  const result = calculateEarnings(400, 3, 4, 15);
  assert.equal(result.grossMonthly, 4800);
  assert.equal(result.commissionAmount, 720);
  assert.equal(result.netMonthly, 4080);
});

test('discount percent, sustainability snapshot, and travel capsule compute cleanly', () => {
  assert.equal(calculateDiscountPercent(400, 2200), 82);

  const sust = calculateSustainabilityMetrics({
    wardrobe: INITIAL_WARDROBE,
    thriftPurchases: 4,
    rentalsCompleted: 3,
    itemsResold: 2,
    moneySavedInr: 18400,
  });
  assert.equal(sust.utilizationRate, 81);
  assert.equal(sust.illustrativeCo2KgAvoided, 58.5);

  const packing = buildTravelCapsule(INITIAL_WARDROBE, 4, 'Wedding Trip');
  assert.ok(packing.length >= 6);
});
