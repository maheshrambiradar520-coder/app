import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isSafeMediaUrl,
  parseAndValidateWorkspaceImport,
  serializeWorkspaceExport,
} from './localDb';

test('isSafeMediaUrl allows https, relative paths, and image data URLs while blocking javascript and html payloads', () => {
  assert.equal(isSafeMediaUrl('/assets/shirt.jpg'), true);
  assert.equal(isSafeMediaUrl('https://example.com/item.webp'), true);
  assert.equal(isSafeMediaUrl('data:image/png;base64,iVBORw0KGgo='), true);
  assert.equal(isSafeMediaUrl('javascript:alert(1)'), false);
  assert.equal(isSafeMediaUrl('data:text/html;base64,PHNjcmlwdD4='), false);
  assert.equal(isSafeMediaUrl('//evil.example.com/a.jpg'), false);
});

test('serializeWorkspaceExport and parseAndValidateWorkspaceImport round-trip safely and strip dangerous URLs/keys', () => {
  const exported = serializeWorkspaceExport({
    wishlistIds: ['t-01', 't-04'],
    thriftProducts: [
      {
        id: 't-local-1',
        name: 'Linen Overshirt',
        brand: 'Local Craft',
        category: 'Branded Shirts',
        size: 'M',
        condition: 'Mint (Like New)',
        price: 750,
        originalPrice: 2200,
        seller: 'Aarav',
        location: 'Indiranagar, Bengaluru',
        color: 'Ivory',
        image: 'javascript:alert(1)',
        description: 'Breathable linen',
      },
    ],
  });

  const parsed = parseAndValidateWorkspaceImport(exported);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.summary?.thriftCount, 1);
  assert.equal(parsed.data?.thriftProducts?.[0].image, '');
  assert.deepEqual(parsed.data?.wishlistIds, ['t-01', 't-04']);

  const invalid = parseAndValidateWorkspaceImport('not json');
  assert.equal(invalid.ok, false);
});
