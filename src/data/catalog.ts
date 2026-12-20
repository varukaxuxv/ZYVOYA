import type {
  PrivateStoreSettings,
  Product,
  ProductCost,
  PublicStoreSettings,
} from '../types/store';

export const STUDIO_IMAGES = {
  heroBanner: '/src/assets/images/zyvora_brand_hero_1797755280384.jpg',
} as const;

export const STUDIO_IMAGE_OPTIONS = [
  { label: 'ZYVORA Editorial Backdrop', url: STUDIO_IMAGES.heroBanner },
];

export const DEFAULT_PRODUCTS: Product[] = [];

export const DEFAULT_PRODUCT_COSTS: Record<string, ProductCost> = {};

export const DEFAULT_PUBLIC_SETTINGS: PublicStoreSettings = {
  codEnabled: false,
  codNotice:
    'Cash on Delivery is enabled once a compatible COD courier arrangement is confirmed by the store.',
  onlinePaymentEnabled: false,
  onlinePaymentProvider: 'Razorpay (Not Yet Connected)',
  manualConfirmationEnabled: true,
  shippingChargeInr: 0,
  freeShippingThresholdInr: 0,
  whatsappNumber: '',
  supportEmail: 'support@zyvora.in',
  instagramHandle: '@zyvora.in',
  analyticsGaId: '',
  metaPixelId: '',
  announcementText: 'Welcome to ZYVORA | Discover products that make everyday life easier!',
  heroEyebrow: 'Discover More. Live Better.',
  heroHeading: 'Small Discoveries. Big Everyday Convenience.',
  heroSubheading:
    'Explore innovative, useful and affordable products selected to make your everyday life better.',
  heroCtaLabel: 'EXPLORE COLLECTION',
  heroImageUrl: STUDIO_IMAGES.heroBanner,
  categories: ['Everyday Essentials', 'Home & Living', 'Garment Care', 'Travel & Tech'],
};

export const DEFAULT_PRIVATE_SETTINGS: PrivateStoreSettings = {
  primarySupplier: 'Meesho (Manual Fulfilment)',
  manualFulfilmentChecklist:
    '1. Verify order details & mobile number with customer.\n2. Confirm payment arrangement (prepaid link or COD partner).\n3. Place order manually on Meesho with customer shipping address.\n4. Paste supplier order reference and courier tracking ID back into the order.',
  shippingPartnerName: 'Pending courier selection',
  codArrangementConfirmed: false,
};

export const STORE_FAQS = [
  {
    q: 'Is Cash on Delivery (COD) available?',
    a: 'COD availability is shown clearly on product and checkout pages based on whether a compatible COD shipping and collection arrangement is currently active. Orders submitted under Manual Confirmation are verified before dispatch.',
  },
  {
    q: 'How can I track my ZYVORA order?',
    a: 'Visit the Track My Order page and enter your unique Order ID (format ZYV-XXXX-XXXXXX) along with the 10-digit mobile number used at checkout.',
  },
  {
    q: 'When is my order confirmed?',
    a: 'When you submit an order request, it is recorded with Pending Confirmation status. Our team reviews the details and confirms fulfilment before shipping updates are added.',
  },
  {
    q: 'How do I cancel or report an issue with my order?',
    a: 'Contact us with your Order ID through the Contact Us page. Orders not yet dispatched can be cancelled upon verification.',
  },
];

export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
];

export const ORDER_STATUS_OPTIONS = [
  'Pending Confirmation',
  'Confirmed',
  'Processing',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
] as const;

export const PAYMENT_STATUS_OPTIONS = [
  'Pending',
  'Paid',
  'COD Pending Collection',
  'Refunded',
] as const;

export const TRACKING_STAGES = [
  { key: 'Pending Confirmation', label: 'Order received' },
  { key: 'Processing', label: 'Processing' },
  { key: 'Shipped', label: 'Shipped' },
  { key: 'Out for Delivery', label: 'Out for delivery' },
  { key: 'Delivered', label: 'Delivered' },
] as const;

export const ADMIN_EMAIL = 'hungrypig3175@gmail.com';
