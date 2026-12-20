# ZYVORA Security Specification

## 1. Data Invariants
- Supplier cost, shipping expense, other cost, and estimated profit live exclusively in `/product_costs/{productId}` (admin-only). Public `/products/{productId}` documents never carry cost fields.
- Customer delivery PII (full name, mobile number, email, street address, locality, PIN code) lives exclusively in `/orders/{orderId}`, readable and listable only by verified store admins.
- Public order tracking reads `/order_tracking/{orderId}_{mobile}` by exact key only (`allow list: if false`) and never stores full address, email, or mobile number fields inside the tracking document.
- New customer orders always start with `status == 'Pending Confirmation'`, `paymentStatus == 'Pending'`, empty courier/tracking fields, `termsAccepted == true`, exact server timestamps (`request.time`), and an atomic counterpart tracking document (`existsAfter`).
- Admins are restricted to verified email `hungrypig3175@gmail.com` or UIDs stored in `/admins/{uid}` (managed only by existing admins).

## 2. Adversarial "Dirty Dozen" Payloads (All Must Fail with PERMISSION_DENIED)
1. **Unauthenticated order list scraping**: `list /orders` as unauthenticated user or non-admin signed-in user.
2. **Unauthenticated tracking list scraping**: `list /order_tracking` as any non-admin user.
3. **Forged admin email without verification**: Signed-in user with `email == 'hungrypig3175@gmail.com'` and `email_verified == false` attempting `read /orders`.
4. **Shadow field on order create**: `create /orders/ZYV-2612-ABC123` containing extra key `supplierCostInr: 100` or `isAdmin: true`.
5. **Fake paid order create**: `create /orders/ZYV-2612-ABC123` with `paymentStatus: 'Paid'` or `status: 'Delivered'`.
6. **Math tampering on order create**: `create /orders/ZYV-2612-ABC123` with `subtotalInr: 450, shippingInr: 49, totalInr: 1`.
7. **Orphaned order without atomic tracking doc**: `create /orders/ZYV-2612-ABC123` outside a batch creating `/order_tracking/ZYV-2612-ABC123_9876543210`.
8. **ID poisoning attack**: `create /orders/bad!!id_with_1500_chars` or `get /order_tracking/short`.
9. **Client-spoofed timestamp**: `create /orders/...` with backdated `createdAt` not matching `request.time`.
10. **Customer reading supplier costs**: `get /product_costs/nibbler-lint-remover` as non-admin.
11. **Self-assigned admin escalation**: `create /admins/{uid}` as non-admin user.
12. **Self-approving review spam**: `create /reviews/rev1` with `approved: true` or `rating: 99`.
