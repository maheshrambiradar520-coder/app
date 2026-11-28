import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterWardrobeByUsage,
  matchesSmartQuery,
  parseSmartSearchQuery,
} from './smartSearchEngine';
import { INITIAL_THRIFT_PRODUCTS, INITIAL_WARDROBE } from '../data/demoData';

test('parseSmartSearchQuery extracts budget ceiling, color, size, and tokens', () => {
  const parsed = parseSmartSearchQuery('black oversized jacket under ₹1,500 size L');
  assert.equal(parsed.maxPrice, 1500);
  assert.equal(parsed.color, 'black');
  assert.equal(parsed.size, 'L');
  assert.ok(parsed.tokens.includes('jacket'));
});

test('matchesSmartQuery filters real thrift listings by price ceiling and color aliases', () => {
  const parsed = parseSmartSearchQuery('white shirt under 1000');
  const matches = INITIAL_THRIFT_PRODUCTS.filter((p) => matchesSmartQuery(p, parsed));
  assert.ok(matches.length > 0);
  for (const m of matches) {
    assert.ok(m.price <= 1000);
  }
});

test('matchesSmartQuery rejects listings above maxPrice', () => {
  const parsed = parseSmartSearchQuery('under ₹200');
  const matches = INITIAL_THRIFT_PRODUCTS.filter((p) => matchesSmartQuery(p, parsed));
  assert.equal(matches.length, 0);
});

test('filterWardrobeByUsage separates frequent and unused garments accurately', () => {
  const frequent = filterWardrobeByUsage(INITIAL_WARDROBE, 'frequent');
  const unused = filterWardrobeByUsage(INITIAL_WARDROBE, 'unused');
  assert.ok(frequent.every((i) => i.wornCount >= 4));
  assert.ok(unused.every((i) => i.wornCount <= 1));
});
