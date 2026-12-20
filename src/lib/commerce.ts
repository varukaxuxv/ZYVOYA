import type { CartItem, Order, OrderStatus, PublicStoreSettings } from '../types/store';

export function formatInr(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(safe);
}

export function calculateCartTotals(
  items: CartItem[],
  _settings?: Partial<Pick<PublicStoreSettings, 'shippingChargeInr' | 'freeShippingThresholdInr'>>,
) {
  const subtotalInr = items.reduce(
    (sum, item) => sum + Math.max(0, item.priceInr) * Math.max(0, item.quantity),
    0,
  );
  const totalQuantity = items.reduce((sum, item) => sum + Math.max(0, item.quantity), 0);
  const shippingInr = 0;
  const totalInr = subtotalInr;
  return {
    subtotalInr,
    shippingInr,
    totalInr,
    totalQuantity,
    qualifiesForFreeShipping: false,
    amountForFreeShipping: 0,
  };
}

export function calculateEstimatedProfit(params: {
  sellingPriceInr: number;
  supplierCostInr: number;
  shippingCostInr: number;
  otherCostInr: number;
  quantity?: number;
}): number {
  const qty = Math.max(1, params.quantity ?? 1);
  return (
    (params.sellingPriceInr -
      params.supplierCostInr -
      params.shippingCostInr -
      params.otherCostInr) *
    qty
  );
}

export function generateOrderId(date: Date = new Date()): string {
  const yy = String(date.getFullYear()).slice(-2);
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  const bytes = new Uint8Array(6);
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
    for (let i = 0; i < 6; i++) {
      suffix += alphabet[bytes[i] % alphabet.length];
    }
  } else {
    for (let i = 0; i < 6; i++) {
      suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
  }
  return `ZYV-${yy}${mm}-${suffix}`;
}

export function buildTrackingLookupKey(orderId: string, mobile: string): string {
  return `${orderId.trim().toUpperCase()}_${mobile.replace(/\D/g, '')}`;
}

export function getTrackingStageIndex(status: OrderStatus): number {
  switch (status) {
    case 'Pending Confirmation':
    case 'Confirmed':
      return 0;
    case 'Processing':
      return 1;
    case 'Shipped':
      return 2;
    case 'Out for Delivery':
      return 3;
    case 'Delivered':
      return 4;
    case 'Cancelled':
      return -1;
    default:
      return 0;
  }
}

export function buildItemSummary(items: { name: string; quantity: number }[]): string {
  if (items.length === 0) return 'Empty order';
  if (items.length === 1) {
    return `${items[0].name} × ${items[0].quantity}`.slice(0, 280);
  }
  const rest = items.length - 1;
  return `${items[0].name} × ${items[0].quantity} (+${rest} more item${rest > 1 ? 's' : ''})`.slice(
    0,
    280,
  );
}

export function isSafeHttpOrAssetUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/src/assets/images/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeWhatsAppLink(phone: string, text: string): string | null {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) return null;
  const full = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${full}?text=${encodeURIComponent(text)}`;
}

export function escapeCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  const trimmed = raw.replace(/\r?\n/g, ' ');
  const neutralized = /^[=+\-@\t\r]/.test(trimmed) ? `'${trimmed}` : trimmed;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function formatDateShort(value: unknown): string {
  if (!value) return '—';
  let date: Date | null = null;
  if (typeof value === 'string') {
    const d = new Date(value);
    if (!Number.isNaN(d.getTime())) date = d;
  } else if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    date = (value as { toDate: () => Date }).toDate();
  }
  if (!date) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function ordersToCsv(orders: Order[]): string {
  const headers = [
    'Order ID',
    'Order Date',
    'Status',
    'Customer Name',
    'Mobile',
    'Email',
    'Address',
    'Locality',
    'City',
    'State',
    'PIN Code',
    'Delivery Instructions',
    'Items',
    'Total Quantity',
    'Subtotal (INR)',
    'Shipping (INR)',
    'Total (INR)',
    'Payment Method',
    'Payment Status',
    'Courier Name',
    'Tracking ID',
    'Supplier Ref',
  ];
  const rows = orders.map((o) =>
    [
      o.orderId,
      formatDateShort(o.createdAt),
      o.status,
      o.customerName,
      o.mobile,
      o.email,
      o.addressLine,
      o.locality,
      o.city,
      o.state,
      o.pinCode,
      o.deliveryInstructions,
      o.itemSummary,
      o.totalQuantity,
      o.subtotalInr,
      o.shippingInr,
      o.totalInr,
      o.paymentMethodLabel,
      o.paymentStatus,
      o.courierName,
      o.trackingId,
      o.supplierOrderRef,
    ]
      .map(escapeCsvCell)
      .join(','),
  );
  return [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80);
}

export function detectNewOrderIds(
  previousOrderIds: Set<string>,
  incomingOrders: Pick<Order, 'orderId'>[],
): string[] {
  return incomingOrders
    .map((o) => o.orderId)
    .filter((id) => !previousOrderIds.has(id));
}

export function formatFullOrderDetails(order: Order): string {
  const lines = [
    `Order ID: ${order.orderId}`,
    `Status: ${order.status}`,
    `Payment: ${order.paymentMethodLabel} (${order.paymentStatus})`,
    `Customer: ${order.customerName}`,
    `Mobile: ${order.mobile}`,
    order.email ? `Email: ${order.email}` : '',
    `Address: ${order.addressLine}, ${order.locality}`,
    `City/State: ${order.city}, ${order.state} - ${order.pinCode}`,
    order.deliveryInstructions ? `Instructions: ${order.deliveryInstructions}` : '',
    `Items: ${order.itemSummary}`,
    `Total: ${formatInr(order.totalInr)} (Subtotal ${formatInr(order.subtotalInr)} + Shipping ${formatInr(order.shippingInr)})`,
  ];
  return lines.filter(Boolean).join('\n');
}

export const LOGIN_MAX_ATTEMPTS = 5;
export const LOGIN_LOCKOUT_MS = 15 * 60 * 1000;

export interface LoginAttemptState {
  failedCount: number;
  lockedUntilMs: number;
}

export function evaluateLoginAttemptLimit(
  state: LoginAttemptState,
  nowMs: number = Date.now(),
): {
  isLocked: boolean;
  remainingAttempts: number;
  remainingSeconds: number;
} {
  if (state.lockedUntilMs > nowMs) {
    return {
      isLocked: true,
      remainingAttempts: 0,
      remainingSeconds: Math.ceil((state.lockedUntilMs - nowMs) / 1000),
    };
  }
  const activeCount = state.lockedUntilMs > 0 ? 0 : state.failedCount;
  return {
    isLocked: false,
    remainingAttempts: Math.max(0, LOGIN_MAX_ATTEMPTS - activeCount),
    remainingSeconds: 0,
  };
}

export function recordFailedLoginAttempt(
  state: LoginAttemptState,
  nowMs: number = Date.now(),
): LoginAttemptState {
  const baseCount = state.lockedUntilMs > 0 && state.lockedUntilMs <= nowMs ? 0 : state.failedCount;
  const nextCount = baseCount + 1;
  if (nextCount >= LOGIN_MAX_ATTEMPTS) {
    return {
      failedCount: nextCount,
      lockedUntilMs: nowMs + LOGIN_LOCKOUT_MS,
    };
  }
  return {
    failedCount: nextCount,
    lockedUntilMs: 0,
  };
}

const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export function validateImageUploadFile(file: {
  name: string;
  type: string;
  size: number;
}): { ok: true } | { ok: false; reason: string } {
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type.toLowerCase())) {
    return {
      ok: false,
      reason: `"${file.name}" is not a supported image format. Upload JPG, PNG, or WEBP files.`,
    };
  }
  if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) {
    return {
      ok: false,
      reason: `"${file.name}" must be smaller than 5 MB.`,
    };
  }
  return { ok: true };
}

export function formatVariantLabel(variant: { name: string; value: string }): string {
  const name = variant.name.trim();
  const value = variant.value.trim();
  if (!name) return value;
  if (!value) return name;
  return `${name}: ${value}`;
}

export function getCartLineId(productId: string, variantLabel?: string): string {
  return variantLabel ? `${productId}::${variantLabel}` : productId;
}


