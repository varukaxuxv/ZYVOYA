import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildItemSummary,
  buildTrackingLookupKey,
  calculateCartTotals,
  calculateEstimatedProfit,
  escapeCsvCell,
  generateOrderId,
  getTrackingStageIndex,
  isSafeHttpOrAssetUrl,
  ordersToCsv,
} from './commerce';
import { checkoutSchema, trackingLookupSchema } from './validation';
import type { Order } from '../types/store';

test('calculateCartTotals never adds shipping charges on any product order', () => {
  const settings = { shippingChargeInr: 49, freeShippingThresholdInr: 699 };

  const single = calculateCartTotals(
    [{ productId: 'item-1', slug: 'item-1', name: 'Test Item', priceInr: 450, image: '', quantity: 1 }],
    settings,
  );
  assert.equal(single.subtotalInr, 450);
  assert.equal(single.shippingInr, 0);
  assert.equal(single.totalInr, 450);
  assert.equal(single.amountForFreeShipping, 0);

  const two = calculateCartTotals(
    [{ productId: 'item-1', slug: 'item-1', name: 'Test Item', priceInr: 450, image: '', quantity: 2 }],
    settings,
  );
  assert.equal(two.subtotalInr, 900);
  assert.equal(two.shippingInr, 0);
  assert.equal(two.totalInr, 900);
  assert.equal(two.qualifiesForFreeShipping, false);
});

test('calculateEstimatedProfit implements exact owner formula', () => {
  const profit = calculateEstimatedProfit({
    sellingPriceInr: 450,
    supplierCostInr: 220,
    shippingCostInr: 60,
    otherCostInr: 30,
    quantity: 2,
  });
  assert.equal(profit, 280);
});

test('generateOrderId produces format matching Firestore security rules regex', () => {
  const id = generateOrderId(new Date('2026-12-20T10:00:00Z'));
  assert.match(id, /^ZYV-[0-9]{4}-[A-Z0-9]{6}$/);
  const key = buildTrackingLookupKey(id, '9876543210');
  assert.match(key, /^ZYV-[0-9]{4}-[A-Z0-9]{6}_[6-9][0-9]{9}$/);
});

test('tracking stage mapping handles normal progression and cancelled orders', () => {
  assert.equal(getTrackingStageIndex('Pending Confirmation'), 0);
  assert.equal(getTrackingStageIndex('Confirmed'), 0);
  assert.equal(getTrackingStageIndex('Processing'), 1);
  assert.equal(getTrackingStageIndex('Shipped'), 2);
  assert.equal(getTrackingStageIndex('Out for Delivery'), 3);
  assert.equal(getTrackingStageIndex('Delivered'), 4);
  assert.equal(getTrackingStageIndex('Cancelled'), -1);
});

test('checkoutSchema validates Indian mobile, PIN code, and terms acceptance', () => {
  const valid = checkoutSchema.safeParse({
    customerName: 'Aarav Sharma',
    mobile: '9876543210',
    email: 'aarav@example.com',
    addressLine: 'Flat 402, Lotus Residency',
    locality: 'Indiranagar',
    city: 'Bengaluru',
    state: 'Karnataka',
    pinCode: '560038',
    deliveryInstructions: 'Call on arrival',
    paymentMethod: 'manual_confirmation',
    termsAccepted: true,
  });
  assert.equal(valid.success, true);

  const invalid = checkoutSchema.safeParse({
    customerName: 'A',
    mobile: '12345',
    email: 'bad-email',
    addressLine: '12',
    locality: 'X',
    city: 'B',
    state: '',
    pinCode: '000123',
    deliveryInstructions: '',
    paymentMethod: 'manual_confirmation',
    termsAccepted: false,
  });
  assert.equal(invalid.success, false);
});

test('trackingLookupSchema uppercases valid order IDs and rejects invalid ones', () => {
  const ok = trackingLookupSchema.safeParse({ orderId: 'zyv-2612-ab34cd', mobile: '9876543210' });
  assert.equal(ok.success, true);
  if (ok.success) {
    assert.equal(ok.data.orderId, 'ZYV-2612-AB34CD');
  }
  const bad = trackingLookupSchema.safeParse({ orderId: 'BAD', mobile: '123' });
  assert.equal(bad.success, false);
});

test('escapeCsvCell neutralizes spreadsheet formula injection', () => {
  assert.equal(escapeCsvCell('=CMD("calc")'), `"'=CMD(""calc"")"`);
  assert.equal(escapeCsvCell('Normal Name'), '"Normal Name"');
});

test('ordersToCsv emits header and order rows safely', () => {
  const sample: Order = {
    orderId: 'ZYV-2612-AB34CD',
    trackingLookupKey: 'ZYV-2612-AB34CD_9876543210',
    idempotencyKey: 'idem_12345678',
    primaryProductId: 'nibbler-lint-remover',
    customerName: 'Meera Nair',
    mobile: '9876543210',
    email: '',
    addressLine: '12 MG Road',
    locality: 'Kochi South',
    city: 'Kochi',
    state: 'Kerala',
    pinCode: '682016',
    deliveryInstructions: '',
    items: [
      {
        productId: 'nibbler-lint-remover',
        slug: 'nibbler-lint-remover',
        name: 'NIBBLER Rechargeable Fabric Lint Remover',
        priceInr: 450,
        quantity: 1,
        image: '',
      },
    ],
    itemSummary: buildItemSummary([{ name: 'NIBBLER Rechargeable Fabric Lint Remover', quantity: 1 }]),
    totalQuantity: 1,
    subtotalInr: 450,
    shippingInr: 49,
    totalInr: 499,
    paymentMethod: 'manual_confirmation',
    paymentMethodLabel: 'Order Request (Confirm Before Dispatch)',
    paymentStatus: 'Pending',
    status: 'Pending Confirmation',
    courierName: '',
    trackingId: '',
    supplierOrderRef: '',
    adminNotes: '',
    termsAccepted: true,
    createdAt: '2026-12-20T00:00:00Z',
  };
  const csv = ordersToCsv([sample]);
  assert.ok(csv.includes('"ZYV-2612-AB34CD"'));
  assert.ok(csv.includes('"Meera Nair"'));
});

test('isSafeHttpOrAssetUrl blocks javascript and data URIs', () => {
  assert.equal(isSafeHttpOrAssetUrl('https://example.com/p.jpg'), true);
  assert.equal(isSafeHttpOrAssetUrl('/src/assets/images/nibbler.jpg'), true);
  assert.equal(isSafeHttpOrAssetUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpOrAssetUrl('data:text/html,hi'), false);
});

test('detectNewOrderIds returns only previously unseen order IDs', async () => {
  const { detectNewOrderIds } = await import('./commerce');
  const prev = new Set(['ZYV-2612-AAA111']);
  const incoming = [{ orderId: 'ZYV-2612-BBB222' }, { orderId: 'ZYV-2612-AAA111' }];
  assert.deepEqual(detectNewOrderIds(prev, incoming), ['ZYV-2612-BBB222']);
});

test('formatFullOrderDetails includes order ID, customer, address, items, and INR totals', async () => {
  const { formatFullOrderDetails } = await import('./commerce');
  const sample: Order = {
    orderId: 'ZYV-2612-ZZ99AA',
    trackingLookupKey: 'ZYV-2612-ZZ99AA_9876543210',
    idempotencyKey: 'idem_99887766',
    primaryProductId: 'nibbler-lint-remover',
    customerName: 'Riya Sharma',
    mobile: '9876543210',
    email: 'riya@example.com',
    addressLine: '42 Park Street',
    locality: 'Indiranagar',
    city: 'Bengaluru',
    state: 'Karnataka',
    pinCode: '560038',
    deliveryInstructions: 'Ring the bell',
    items: [
      {
        productId: 'nibbler-lint-remover',
        slug: 'nibbler-lint-remover',
        name: 'NIBBLER Rechargeable Fabric Lint Remover',
        priceInr: 450,
        quantity: 2,
        image: '',
      },
    ],
    itemSummary: 'NIBBLER Rechargeable Fabric Lint Remover × 2',
    totalQuantity: 2,
    subtotalInr: 900,
    shippingInr: 0,
    totalInr: 900,
    paymentMethod: 'manual_confirmation',
    paymentMethodLabel: 'Order Request (Confirm Before Dispatch)',
    paymentStatus: 'Pending',
    status: 'Pending Confirmation',
    courierName: '',
    trackingId: '',
    supplierOrderRef: '',
    adminNotes: '',
    termsAccepted: true,
    createdAt: '2026-12-20T00:00:00Z',
  };
  const formatted = formatFullOrderDetails(sample);
  assert.ok(formatted.includes('Order ID: ZYV-2612-ZZ99AA'));
  assert.ok(formatted.includes('Customer: Riya Sharma'));
  assert.ok(formatted.includes('Mobile: 9876543210'));
  assert.ok(formatted.includes('Email: riya@example.com'));
  assert.ok(formatted.includes('42 Park Street, Indiranagar'));
  assert.ok(formatted.includes('Bengaluru, Karnataka - 560038'));
  assert.ok(formatted.includes('Instructions: Ring the bell'));
  assert.ok(formatted.includes('NIBBLER Rechargeable Fabric Lint Remover × 2'));
  assert.ok(formatted.includes('₹900'));
});

test('evaluateLoginAttemptLimit enforces lockout after 5 failed attempts', async () => {
  const { evaluateLoginAttemptLimit, recordFailedLoginAttempt, LOGIN_LOCKOUT_MS } = await import(
    './commerce'
  );
  let state = { failedCount: 0, lockedUntilMs: 0 };
  const t0 = 1_000_000;
  for (let i = 0; i < 4; i++) {
    state = recordFailedLoginAttempt(state, t0);
    const status = evaluateLoginAttemptLimit(state, t0);
    assert.equal(status.isLocked, false);
    assert.equal(status.remainingAttempts, 4 - i);
  }
  state = recordFailedLoginAttempt(state, t0);
  const locked = evaluateLoginAttemptLimit(state, t0);
  assert.equal(locked.isLocked, true);
  assert.equal(locked.remainingAttempts, 0);
  assert.ok(locked.remainingSeconds > 0);

  const afterCooldown = evaluateLoginAttemptLimit(state, t0 + LOGIN_LOCKOUT_MS + 1000);
  assert.equal(afterCooldown.isLocked, false);
  assert.equal(afterCooldown.remainingAttempts, 5);
});

test('validateImageUploadFile accepts JPG/PNG/WEBP under 5MB and rejects invalid types or oversized files', async () => {
  const { validateImageUploadFile } = await import('./commerce');
  assert.deepEqual(
    validateImageUploadFile({ name: 'photo.jpg', type: 'image/jpeg', size: 250_000 }),
    { ok: true },
  );
  assert.deepEqual(
    validateImageUploadFile({ name: 'photo.webp', type: 'image/webp', size: 1_000_000 }),
    { ok: true },
  );
  const badType = validateImageUploadFile({ name: 'doc.pdf', type: 'application/pdf', size: 5000 });
  assert.equal(badType.ok, false);
  const tooBig = validateImageUploadFile({
    name: 'huge.png',
    type: 'image/png',
    size: 6 * 1024 * 1024,
  });
  assert.equal(tooBig.ok, false);
});

test('formatVariantLabel joins name and value cleanly', async () => {
  const { formatVariantLabel } = await import('./commerce');
  assert.equal(formatVariantLabel({ name: 'Color', value: 'Lavender' }), 'Color: Lavender');
  assert.equal(formatVariantLabel({ name: '', value: 'Large' }), 'Large');
});



