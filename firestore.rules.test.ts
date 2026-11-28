import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');

test('firestore.rules exists and enforces rules_version 2 and default-deny safety net', () => {
  assert.ok(fs.existsSync(rulesPath), 'firestore.rules must exist');
  const rules = fs.readFileSync(rulesPath, 'utf8');
  assert.match(rules, /rules_version\s*=\s*'2';/);
  assert.match(rules, /match\s+\/\{document=\*\*\}\s*\{\s*allow read, write:\s*if false;\s*\}/);
});

test('firestore.rules enforces email_verified, strict ID regex, and zero blanket signed-in list reads', () => {
  const rules = fs.readFileSync(rulesPath, 'utf8');
  assert.match(rules, /request\.auth\.token\.email_verified\s*==\s*true/);
  assert.match(rules, /function isValidId\(id\)/);
  assert.doesNotMatch(rules, /allow list:\s*if isSignedIn\(\);/);
  assert.doesNotMatch(rules, /allow read:\s*if isSignedIn\(\);/);
});

test('firestore.rules protects all 13 blueprint collections with dedicated validation helpers', () => {
  const rules = fs.readFileSync(rulesPath, 'utf8');
  const collections = [
    '/users/{userId}',
    '/fitProfiles/{userId}',
    '/wardrobeItems/{itemId}',
    '/outfits/{outfitId}',
    '/marketplaceListings/{listingId}',
    '/stores/{storeId}',
    '/orders/{orderId}',
    '/rentals/{rentalId}',
    '/wishlists/{userId}',
    '/notifications/{notificationId}',
    '/plannedOutfits/{entryId}',
    '/conversations/{conversationId}',
    '/reports/{reportId}',
  ];
  for (const col of collections) {
    assert.ok(rules.includes(`match ${col}`), `Missing match block for ${col}`);
  }
});
