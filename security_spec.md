# ReWear AI 2.0 — Security Specification (Phase 0 TDD)

## 1. Core Data Invariants
1. **PII Isolation**: `/users/{userId}` and `/fitProfiles/{userId}` contain PII (email, area, body measurements) and are strictly readable/writable only by `userId == request.auth.uid` or a verified Admin (`maheshrambiradar520@gmail.com` with `email_verified == true` or `/admins/{uid}` document).
2. **No Self-Assigned Privileges**: A user creating `/users/{userId}` may only set `role: "customer"` (unless verified Admin). Users cannot modify their own `role` field on update.
3. **Private Closet & Conversations**: `/wardrobeItems`, `/outfits`, `/wishlists`, `/notifications`, `/plannedOutfits`, and `/conversations` enforce `resource.data.userId == request.auth.uid` on `get`, `list`, `update`, and `delete`, and `request.resource.data.userId == request.auth.uid` on `create`.
4. **Marketplace Ownership**: `/marketplaceListings` allows public reads only when `resource.data.status == 'Active'` (or to the seller/admin). Only the listing's `sellerId` (or Admin) may edit or delete it; `sellerId` and `createdAt` are immutable.
5. **Order & Rental Integrity**: Orders and Rentals are readable only by buyer/renter, seller, or Admin. Terminal states (`Completed`, `Cancelled`, `Deposit Released`) are locked against non-admin mutation.
6. **Temporal & Volumetric Integrity**: All `createdAt`/`updatedAt` timestamps must match `request.time`. All strings enforce `.size() <= MAX` and all arrays enforce bounded `.size()` + element type checks.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Self-Admin Escalation**: `POST /users/{uid}` with `{ uid, displayName, role: "admin", ... }` by non-admin user.
2. **Role Mutation on Update**: `PATCH /users/{uid}` updating `role` from `"customer"` to `"verified_store"`.
3. **Shadow Ghost Field Injection**: `POST /wardrobeItems/{id}` including an extra `isVerified: true` field not in `hasOnly`.
4. **Cross-User PII Read**: Authenticated User B attempting `GET /users/{userA}` or `GET /fitProfiles/{userA}`.
5. **Unverified Admin Email Spoof**: User with `email == "maheshrambiradar520@gmail.com"` and `email_verified == false` attempting admin write.
6. **Identity Spoofing on Create**: User A creating `/wardrobeItems/{id}` with `userId: "userB"`.
7. **Seller Impersonation**: User A updating `/marketplaceListings/{listingOfUserB}` to change `salePrice` to `1`.
8. **ID Poisoning Attack**: Writing document with a 500-character junk ID containing spaces or `$` symbols.
9. **Denial-of-Wallet Oversized String**: Submitting a 10,000-char `description` on `/marketplaceListings/{id}`.
10. **Terminal State Bypass**: Buyer attempting to revert `/orders/{id}` from `status: "Completed"` back to `"Pending"`.
11. **Backdated Timestamp Forgery**: Creating `/rentals/{id}` with a client-supplied `createdAt` timestamp from 2020 instead of `request.time`.
12. **Blanket List Scraping**: User B attempting unfiltered `LIST /wardrobeItems` or `LIST /orders` without matching `userId`/`buyerId`.
