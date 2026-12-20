import { z } from 'zod';

export const checkoutSchema = z.object({
  customerName: z
    .string()
    .trim()
    .min(2, 'Please enter your full name.')
    .max(100, 'Name must be 100 characters or fewer.'),
  mobile: z
    .string()
    .trim()
    .regex(/^[6-9][0-9]{9}$/, 'Enter a valid 10-digit Indian mobile number.'),
  email: z
    .string()
    .trim()
    .max(140, 'Email must be 140 characters or fewer.')
    .refine(
      (val) => val === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
      'Please enter a valid email address or leave it blank.',
    ),
  addressLine: z
    .string()
    .trim()
    .min(5, 'Please enter house/flat number and street address.')
    .max(220, 'Address must be 220 characters or fewer.'),
  locality: z
    .string()
    .trim()
    .min(2, 'Please enter your locality or area.')
    .max(120, 'Locality must be 120 characters or fewer.'),
  city: z
    .string()
    .trim()
    .min(2, 'Please enter your city.')
    .max(80, 'City must be 80 characters or fewer.'),
  state: z
    .string()
    .trim()
    .min(2, 'Please select your state.')
    .max(80, 'State must be 80 characters or fewer.'),
  pinCode: z
    .string()
    .trim()
    .regex(/^[1-9][0-9]{5}$/, 'Enter a valid 6-digit Indian PIN code.'),
  deliveryInstructions: z
    .string()
    .trim()
    .max(300, 'Instructions must be 300 characters or fewer.'),
  paymentMethod: z.enum(['cod', 'manual_confirmation', 'online']),
  termsAccepted: z
    .boolean()
    .refine((v) => v === true, 'Please accept the Terms and Privacy Policy to continue.'),
});

export type CheckoutFormValues = z.infer<typeof checkoutSchema>;

export const trackingLookupSchema = z.object({
  orderId: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .refine(
      (v) => /^ZYV-[0-9]{4}-[A-Z0-9]{6}$/.test(v),
      'Enter a valid Order ID (example: ZYV-2612-AB34CD).',
    ),
  mobile: z
    .string()
    .trim()
    .regex(/^[6-9][0-9]{9}$/, 'Enter the 10-digit mobile number used during checkout.'),
});

export const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Please enter your name.')
    .max(100, 'Name must be 100 characters or fewer.'),
  contact: z
    .string()
    .trim()
    .min(5, 'Enter your email address or mobile number.')
    .max(140, 'Contact must be 140 characters or fewer.'),
  orderId: z.string().trim().max(30, 'Order ID is too long.'),
  message: z
    .string()
    .trim()
    .min(10, 'Please share a brief message (at least 10 characters).')
    .max(1000, 'Message must be 1,000 characters or fewer.'),
});

export const reviewSchema = z.object({
  authorName: z
    .string()
    .trim()
    .min(2, 'Please enter your name.')
    .max(80, 'Name must be 80 characters or fewer.'),
  rating: z.number().min(1).max(5),
  comment: z
    .string()
    .trim()
    .min(5, 'Please write a short review (at least 5 characters).')
    .max(600, 'Review must be 600 characters or fewer.'),
});

export const productFormSchema = z.object({
  name: z.string().trim().min(2).max(140),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens.')
    .min(2)
    .max(80),
  category: z.string().trim().min(2).max(60),
  shortDescription: z.string().trim().min(4).max(280),
  description: z.string().trim().min(10).max(2400),
  priceInr: z.number().min(0).max(500000),
  compareAtPriceInr: z.number().min(0).max(500000),
  stockQuantity: z.number().min(0).max(100000),
  inStock: z.boolean(),
  active: z.boolean(),
  isNewArrival: z.boolean(),
  isBestSeller: z.boolean(),
});

export const productCostSchema = z.object({
  supplierName: z.string().trim().max(100),
  supplierUrl: z
    .string()
    .trim()
    .max(500)
    .refine(
      (v) => v === '' || /^https?:\/\/.+/.test(v),
      'Supplier URL must start with http:// or https://',
    ),
  supplierCostInr: z.number().min(0).max(500000),
  shippingCostInr: z.number().min(0).max(50000),
  otherCostInr: z.number().min(0).max(50000),
  notes: z.string().trim().max(500),
});
