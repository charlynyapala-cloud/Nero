# Security Specification — Kora Vault Storefront

## 1. Data Invariants
1. Only verified admins (matching `charlynyapala@gmail.com` with `email_verified == true` or an existing `/admins/{uid}` doc) may create, update, or delete `/products/{productId}` and `/storeSettings/main`.
2. `/products/{productId}` documents must strictly contain valid allowed keys, bounded strings, numeric non-negative price and stock, valid category/condition enums, bounded variants list (`<= 10`), `ownerUid == request.auth.uid` on create (immutable thereafter), and server timestamps (`request.time`).
3. `/orders/{orderId}` contains customer PII (`customerName`, `phone`, `address`, `buyerEmail`). Read (`get`/`list`) is strictly restricted to the verified admin or the owning buyer (`buyerUid == request.auth.uid`).
4. Orders can only be created by a verified authenticated user (`request.auth.token.email_verified == true`), with `buyerUid == request.auth.uid`, `status == 'pending'`, bounded line items (`1 <= size <= 20`), valid numeric totals (`total >= 0`), and `createdAt == request.time`.
5. Terminal order states (`delivered`, `cancelled`) are locked against buyer modification; only verified admins may update fulfillment `status` and `notes`, while a buyer may only cancel their own `pending` order.
6. All document IDs (`productId`, `orderId`, `settingId`, `adminId`) must match `^[a-zA-Z0-9_\-]+$` with length `<= 128`.
7. Client writes to `/admins/{adminId}` are strictly forbidden to prevent privilege escalation.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unverified Admin Spoof**: `auth: { uid: 'u1', token: { email: 'charlynyapala@gmail.com', email_verified: false } }` writing to `/products/p1`. Must return `PERMISSION_DENIED`.
2. **Non-Admin Product Create**: Regular verified user attempting `create` on `/products/p1`. Must return `PERMISSION_DENIED`.
3. **Shadow Field Injection on Product**: Admin creating `/products/p1` with extra key `isVerified: true`. Must return `PERMISSION_DENIED`.
4. **Negative Price / Poisoning**: Admin creating `/products/p1` with `price: -50`. Must return `PERMISSION_DENIED`.
5. **Unbounded Variants Array**: Admin creating `/products/p1` with 15 items in `variants`. Must return `PERMISSION_DENIED`.
6. **ID Poisoning**: Creating `/orders/` with a 150-char document ID containing spaces or `$`. Must return `PERMISSION_DENIED`.
7. **Order Identity Spoofing**: Buyer `u2` creating `/orders/o1` with `buyerUid: 'u1'`. Must return `PERMISSION_DENIED`.
8. **Order Status Shortcutting**: Buyer `u2` creating `/orders/o1` with `status: 'delivered'`. Must return `PERMISSION_DENIED`.
9. **Cross-User PII Read**: Buyer `u3` calling `get` or unbounded `list` on `/orders/o1` owned by `u2`. Must return `PERMISSION_DENIED`.
10. **Order Total Poisoning**: Buyer `u2` updating `total: 0` or `items` after placing order. Must return `PERMISSION_DENIED`.
11. **Terminal State Reversal**: Buyer `u2` attempting to change a `delivered` order back to `pending` or `cancelled`. Must return `PERMISSION_DENIED`.
12. **Client Privilege Escalation**: Any user attempting `setDoc` on `/admins/{uid}` to become admin. Must return `PERMISSION_DENIED`.
