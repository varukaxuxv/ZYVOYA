export type OrderStatus =
  | 'Pending Confirmation'
  | 'Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethod = 'cod' | 'manual_confirmation' | 'online';

export type PaymentStatus =
  | 'Pending'
  | 'Paid'
  | 'COD Pending Collection'
  | 'Refunded';

export interface ProductVariant {
  id: string;
  name: string;
  value: string;
  priceInr: number;
  stockQuantity: number;
  inStock: boolean;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: string;
  shortDescription: string;
  description: string;
  priceInr: number;
  compareAtPriceInr: number;
  isNewArrival: boolean;
  isBestSeller: boolean;
  active: boolean;
  inStock: boolean;
  stockQuantity: number;
  images: string[];
  features: string[];
  variants?: ProductVariant[];
  ratingAvg: number;
  ratingCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProductCost {
  productId: string;
  supplierName: string;
  supplierUrl: string;
  supplierCostInr: number;
  shippingCostInr: number;
  otherCostInr: number;
  notes: string;
  updatedAt?: unknown;
}

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  priceInr: number;
  image: string;
  quantity: number;
  variantLabel?: string;
}

export interface OrderItem {
  productId: string;
  slug: string;
  name: string;
  priceInr: number;
  quantity: number;
  image: string;
  variantLabel?: string;
}

export interface Order {
  orderId: string;
  trackingLookupKey: string;
  idempotencyKey: string;
  primaryProductId: string;
  customerName: string;
  mobile: string;
  email: string;
  addressLine: string;
  locality: string;
  city: string;
  state: string;
  pinCode: string;
  deliveryInstructions: string;
  items: OrderItem[];
  itemSummary: string;
  totalQuantity: number;
  subtotalInr: number;
  shippingInr: number;
  totalInr: number;
  paymentMethod: PaymentMethod;
  paymentMethodLabel: string;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  courierName: string;
  trackingId: string;
  supplierOrderRef: string;
  adminNotes: string;
  termsAccepted: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OrderTracking {
  orderId: string;
  status: OrderStatus;
  paymentMethodLabel: string;
  paymentStatus: PaymentStatus;
  itemSummary: string;
  totalQuantity: number;
  totalInr: number;
  city: string;
  state: string;
  courierName: string;
  trackingId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Review {
  id: string;
  productId: string;
  authorName: string;
  rating: number;
  comment: string;
  approved: boolean;
  createdAt?: unknown;
}

export interface ContactMessage {
  id: string;
  name: string;
  contact: string;
  orderId: string;
  message: string;
  status: 'Open' | 'Resolved';
  createdAt?: unknown;
}

export interface PublicStoreSettings {
  codEnabled: boolean;
  codNotice: string;
  onlinePaymentEnabled: boolean;
  onlinePaymentProvider: string;
  manualConfirmationEnabled: boolean;
  shippingChargeInr: number;
  freeShippingThresholdInr: number;
  whatsappNumber: string;
  supportEmail: string;
  instagramHandle: string;
  analyticsGaId: string;
  metaPixelId: string;
  announcementText?: string;
  heroEyebrow?: string;
  heroHeading?: string;
  heroSubheading?: string;
  heroCtaLabel?: string;
  heroImageUrl?: string;
  categories?: string[];
  updatedAt?: unknown;
}

export interface PrivateStoreSettings {
  primarySupplier: string;
  manualFulfilmentChecklist: string;
  shippingPartnerName: string;
  codArrangementConfirmed: boolean;
  updatedAt?: unknown;
}

export interface OrderConfirmationSnapshot {
  orderId: string;
  status: OrderStatus;
  paymentMethodLabel: string;
  paymentStatus: PaymentStatus;
  customerName: string;
  mobile: string;
  email: string;
  addressLine: string;
  locality: string;
  city: string;
  state: string;
  pinCode: string;
  items: OrderItem[];
  subtotalInr: number;
  shippingInr: number;
  totalInr: number;
  createdAtIso: string;
}
