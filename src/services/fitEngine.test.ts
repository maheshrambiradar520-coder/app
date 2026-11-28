import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateRegionalSizes,
  cmToInches,
  compareGarmentToFitProfile,
  DEFAULT_FIT_PROFILE,
  formatMeasurement,
  inchesToCm,
} from './fitEngine';

describe('fitEngine pure math & regional sizing', () => {
  it('converts cm <-> inches accurately with 1 decimal rounding', () => {
    assert.equal(cmToInches(100), 39.4);
    assert.equal(inchesToCm(39.4), 100.1);
    assert.equal(formatMeasurement(100, 'cm'), '100 cm');
    assert.equal(formatMeasurement(100, 'in'), '39.4 in');
  });

  it('computes IN/US/UK/EU top, waist, and footwear equivalents from FitProfile', () => {
    const sizes = calculateRegionalSizes(DEFAULT_FIT_PROFILE);
    assert.equal(sizes.topIN, 'M (40)');
    assert.equal(sizes.topUS, 'M');
    assert.equal(sizes.bottomWaistIn, '32"');
    assert.ok(sizes.shoeUK.startsWith('UK '));
    assert.ok(sizes.shoeEU.startsWith('EU '));

    const oversized = calculateRegionalSizes({
      ...DEFAULT_FIT_PROFILE,
      chestCm: 102,
      fitPreference: 'Oversized',
    });
    assert.equal(oversized.topUS, 'L');
  });

  it('compares garment measurements against user FitProfile accurately', () => {
    const ideal = compareGarmentToFitProfile(DEFAULT_FIT_PROFILE, {
      garmentChestCm: 106,
      garmentWaistCm: 83,
      garmentShoulderCm: 46,
    });
    assert.equal(ideal.verdict, 'Ideal Match');
    assert.equal(ideal.details.length, 3);

    const tight = compareGarmentToFitProfile(DEFAULT_FIT_PROFILE, {
      garmentChestCm: 97,
    });
    assert.equal(tight.verdict, 'Likely Too Tight');
  });
});
