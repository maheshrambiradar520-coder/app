import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_FIT_PROFILE } from './fitEngine';
import {
  cosineSimilarity,
  generateLocalFashionAdvice,
  parseStylePromptToPrefs,
  recommendSizeFromChart,
  scoreClothingCompatibility,
} from './localAiEngine';
import { INITIAL_THRIFT_PRODUCTS, INITIAL_WARDROBE } from '../data/demoData';

test('recommendSizeFromChart matches chest/waist against garment size charts and flags tight garment specs', () => {
  const recM = recommendSizeFromChart(DEFAULT_FIT_PROFILE, 'Shirts');
  assert.equal(recM.recommendedSize, 'M');
  assert.ok(recM.confidencePct >= 75 && recM.confidencePct <= 99);

  const tightCheck = recommendSizeFromChart(DEFAULT_FIT_PROFILE, 'Shirts', { chestCm: 97 });
  assert.equal(tightCheck.fitVerdict, 'Runs Tight — Size Up');

  const bottomRec = recommendSizeFromChart(DEFAULT_FIT_PROFILE, 'Trousers');
  assert.match(bottomRec.regionalLabel, /Waist 32"/);
});

test('cosineSimilarity and scoreClothingCompatibility return bounded scores', () => {
  assert.equal(Math.round(cosineSimilarity([1, 0, 0], [1, 0, 0]) * 100), 100);
  assert.equal(Math.round(cosineSimilarity([1, 0], [0, 1]) * 100), 0);

  const score = scoreClothingCompatibility({
    items: [
      { name: 'Cream Polo', color: 'Cream', occasions: ['Office', 'College'], price: 580 },
      { name: 'Black Trousers', color: 'Black', occasions: ['Office'], price: 620 },
    ],
    occasion: 'Office',
    preferredColor: 'Cream',
    budgetInr: 2000,
  });
  assert.ok(score.overallScore >= 80 && score.overallScore <= 100);
  assert.equal(score.budgetScore, 98);
});

test('generateLocalFashionAdvice returns personalized keyless recommendations under budget', () => {
  const advice = generateLocalFashionAdvice({
    query: 'sharp interview look',
    occasion: 'Interview',
    style: 'Old Money',
    preferredColor: 'Navy',
    budgetInr: 1600,
    wardrobe: INITIAL_WARDROBE,
    thrift: INITIAL_THRIFT_PRODUCTS,
    fitProfile: DEFAULT_FIT_PROFILE,
  });
  assert.ok(advice.recommendedWardrobeIds.length > 0);
  assert.ok(advice.recommendedThriftIds.length > 0);
  assert.match(advice.sizeTip, /Size Chart Match/);
});

test('parseStylePromptToPrefs extracts occasion, style, color, weather, and budget from natural prompts', () => {
  const res1 = parseStylePromptToPrefs('Relaxed streetwear outfit for college party in black under ₹1500');
  assert.equal(res1.patch.occasion, 'College');
  assert.equal(res1.patch.style, 'Streetwear');
  assert.equal(res1.patch.preferredColor, 'Black');
  assert.equal(res1.patch.budget, 1500);
  assert.equal(res1.patch.comfort, 'Relaxed');
  assert.ok(res1.detectedTags.length >= 4);

  const res2 = parseStylePromptToPrefs('Breathable summer wedding ethnic kurta in emerald under 4000');
  assert.equal(res2.patch.occasion, 'Wedding');
  assert.equal(res2.patch.style, 'Traditional Indian');
  assert.equal(res2.patch.preferredColor, 'Emerald');
  assert.equal(res2.patch.weather, 'Warm & Sunny');
  assert.equal(res2.patch.budget, 4000);
});
