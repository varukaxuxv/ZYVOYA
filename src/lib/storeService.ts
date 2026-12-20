import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref as storageRef, uploadBytes } from 'firebase/storage';
import {
  ADMIN_EMAIL,
  DEFAULT_PRIVATE_SETTINGS,
  DEFAULT_PUBLIC_SETTINGS,
} from '../data/catalog';
import type {
  CartItem,
  ContactMessage,
  Order,
  OrderConfirmationSnapshot,
  OrderStatus,
  OrderTracking,
  PaymentMethod,
  PaymentStatus,
  PrivateStoreSettings,
  Product,
  ProductCost,
  ProductVariant,
  PublicStoreSettings,
  Review,
} from '../types/store';
import {
  buildItemSummary,
  buildTrackingLookupKey,
  calculateCartTotals,
  generateOrderId,
  validateImageUploadFile,
} from './commerce';
import { db, handleFirestoreError, OperationType, storage } from './firebase';

function makeRandomId(prefix: string): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}_${hex}`;
}

export async function checkIsUserAdmin(
  uid: string,
  email: string | null | undefined,
  emailVerified: boolean,
): Promise<boolean> {
  if (emailVerified && email === ADMIN_EMAIL) return true;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function fetchActiveProducts(): Promise<Product[]> {
  const path = 'products';
  try {
    const q = query(collection(db, path), where('active', '==', true), limit(50));
    const snap = await getDocs(q);
    if (snap.empty) return [];
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) }));
  } catch {
    return [];
  }
}

export async function fetchAllProductsAdmin(): Promise<Product[]> {
  const path = 'products';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPublicSettings(): Promise<PublicStoreSettings> {
  const path = 'store_settings/public';
  try {
    const snap = await getDoc(doc(db, 'store_settings', 'public'));
    if (!snap.exists()) return DEFAULT_PUBLIC_SETTINGS;
    return {
      ...DEFAULT_PUBLIC_SETTINGS,
      ...(snap.data() as Partial<PublicStoreSettings>),
      shippingChargeInr: 0,
      freeShippingThresholdInr: 0,
    };
  } catch {
    return DEFAULT_PUBLIC_SETTINGS;
  }
}

export async function fetchPrivateSettingsAdmin(): Promise<PrivateStoreSettings> {
  const path = 'store_settings/private';
  try {
    const snap = await getDoc(doc(db, 'store_settings', 'private'));
    if (!snap.exists()) return DEFAULT_PRIVATE_SETTINGS;
    return { ...DEFAULT_PRIVATE_SETTINGS, ...(snap.data() as Partial<PrivateStoreSettings>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function savePublicSettingsAdmin(settings: PublicStoreSettings): Promise<void> {
  const path = 'store_settings/public';
  const cleanCategories = (settings.categories || [])
    .map((c) => c.trim().slice(0, 60))
    .filter(Boolean)
    .slice(0, 20);
  try {
    await setDoc(doc(db, 'store_settings', 'public'), {
      codEnabled: Boolean(settings.codEnabled),
      codNotice: settings.codNotice.slice(0, 240),
      onlinePaymentEnabled: Boolean(settings.onlinePaymentEnabled),
      onlinePaymentProvider: settings.onlinePaymentProvider.slice(0, 60),
      manualConfirmationEnabled: Boolean(settings.manualConfirmationEnabled),
      shippingChargeInr: 0,
      freeShippingThresholdInr: 0,
      whatsappNumber: settings.whatsappNumber.slice(0, 20),
      supportEmail: settings.supportEmail.slice(0, 120),
      instagramHandle: settings.instagramHandle.slice(0, 80),
      analyticsGaId: settings.analyticsGaId.slice(0, 40),
      metaPixelId: settings.metaPixelId.slice(0, 40),
      announcementText: (settings.announcementText ?? '').slice(0, 160),
      heroEyebrow: (settings.heroEyebrow ?? '').slice(0, 80),
      heroHeading: (settings.heroHeading ?? '').slice(0, 120),
      heroSubheading: (settings.heroSubheading ?? '').slice(0, 280),
      heroCtaLabel: (settings.heroCtaLabel ?? '').slice(0, 40),
      heroImageUrl: (settings.heroImageUrl ?? '').slice(0, 500),
      categories: cleanCategories,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function savePrivateSettingsAdmin(settings: PrivateStoreSettings): Promise<void> {
  const path = 'store_settings/private';
  try {
    await setDoc(doc(db, 'store_settings', 'private'), {
      primarySupplier: settings.primarySupplier.slice(0, 80),
      manualFulfilmentChecklist: settings.manualFulfilmentChecklist.slice(0, 1000),
      shippingPartnerName: settings.shippingPartnerName.slice(0, 100),
      codArrangementConfirmed: Boolean(settings.codArrangementConfirmed),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function initializeDefaultCatalogAdmin(): Promise<void> {
  const batch = writeBatch(db);
  batch.set(doc(db, 'store_settings', 'public'), {
    ...DEFAULT_PUBLIC_SETTINGS,
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'store_settings', 'private'), {
    ...DEFAULT_PRIVATE_SETTINGS,
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'store_settings');
  }
}

function sanitizeVariants(variants: ProductVariant[] | undefined): ProductVariant[] {
  if (!Array.isArray(variants)) return [];
  return variants
    .filter((v) => v && v.name.trim() && v.value.trim())
    .slice(0, 12)
    .map((v, idx) => ({
      id: (v.id || `var_${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || `var_${idx + 1}`,
      name: v.name.trim().slice(0, 40),
      value: v.value.trim().slice(0, 60),
      priceInr: Math.max(0, Math.min(500000, Number(v.priceInr) || 0)),
      stockQuantity: Math.max(0, Math.min(100000, Math.round(Number(v.stockQuantity) || 0))),
      inStock: Boolean(v.inStock),
    }));
}

export async function uploadStoreImageAdmin(
  file: File,
  folder: 'products' | 'banners',
  entitySlug = 'general',
): Promise<string> {
  const check = validateImageUploadFile(file);
  if (!check.ok) {
    throw new Error(check.reason);
  }
  const safeSlug = entitySlug.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 50) || 'item';
  const extMatch = file.name.toLowerCase().match(/\.(jpg|jpeg|png|webp)$/);
  const ext = extMatch ? extMatch[1] : 'jpg';
  const uniqueId = makeRandomId('img');
  const objectPath =
    folder === 'banners'
      ? `banners/${uniqueId}.${ext}`
      : `products/${safeSlug}/${uniqueId}.${ext}`;
  const targetRef = storageRef(storage, objectPath);
  try {
    const snap = await uploadBytes(targetRef, file, {
      contentType: file.type,
      cacheControl: 'public,max-age=31536000',
    });
    return await getDownloadURL(snap.ref);
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    if (
      code.includes('unauthorized') ||
      code.includes('bucket-not-found') ||
      code.includes('unknown') ||
      code.includes('retry-limit-exceeded')
    ) {
      throw new Error(
        'Cloud Storage is not enabled or rules are not configured yet. Enable Firebase Storage in your Firebase Console (apply storage.rules), or paste a hosted https:// image URL below.',
      );
    }
    throw new Error('Image upload failed. Check your connection or paste an https:// image URL.');
  }
}

export async function saveProductAdmin(product: Product, isNew: boolean): Promise<void> {
  const path = `products/${product.id}`;
  const variants = sanitizeVariants(product.variants);
  try {
    if (isNew) {
      await setDoc(doc(db, 'products', product.id), {
        slug: product.slug.slice(0, 80),
        name: product.name.slice(0, 140),
        category: product.category.slice(0, 60),
        shortDescription: product.shortDescription.slice(0, 280),
        description: product.description.slice(0, 2400),
        priceInr: Math.max(0, Number(product.priceInr)),
        compareAtPriceInr: Math.max(0, Number(product.compareAtPriceInr)),
        isNewArrival: Boolean(product.isNewArrival),
        isBestSeller: Boolean(product.isBestSeller),
        active: Boolean(product.active),
        inStock: Boolean(product.inStock),
        stockQuantity: Math.max(0, Math.round(Number(product.stockQuantity))),
        images: product.images.slice(0, 6),
        features: product.features.slice(0, 12),
        variants,
        ratingAvg: Math.max(0, Math.min(5, Number(product.ratingAvg) || 0)),
        ratingCount: Math.max(0, Math.round(Number(product.ratingCount) || 0)),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'products', product.id), {
        slug: product.slug.slice(0, 80),
        name: product.name.slice(0, 140),
        category: product.category.slice(0, 60),
        shortDescription: product.shortDescription.slice(0, 280),
        description: product.description.slice(0, 2400),
        priceInr: Math.max(0, Number(product.priceInr)),
        compareAtPriceInr: Math.max(0, Number(product.compareAtPriceInr)),
        isNewArrival: Boolean(product.isNewArrival),
        isBestSeller: Boolean(product.isBestSeller),
        active: Boolean(product.active),
        inStock: Boolean(product.inStock),
        stockQuantity: Math.max(0, Math.round(Number(product.stockQuantity))),
        images: product.images.slice(0, 6),
        features: product.features.slice(0, 12),
        variants,
        ratingAvg: Math.max(0, Math.min(5, Number(product.ratingAvg) || 0)),
        ratingCount: Math.max(0, Math.round(Number(product.ratingCount) || 0)),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteProductAdmin(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchAllProductCostsAdmin(): Promise<Record<string, ProductCost>> {
  const path = 'product_costs';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    const map: Record<string, ProductCost> = {};
    snap.docs.forEach((d) => {
      map[d.id] = d.data() as ProductCost;
    });
    return map;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveProductCostAdmin(cost: ProductCost): Promise<void> {
  const path = `product_costs/${cost.productId}`;
  try {
    await setDoc(doc(db, 'product_costs', cost.productId), {
      productId: cost.productId,
      supplierName: cost.supplierName.slice(0, 100),
      supplierUrl: cost.supplierUrl.slice(0, 500),
      supplierCostInr: Math.max(0, Number(cost.supplierCostInr) || 0),
      shippingCostInr: Math.max(0, Number(cost.shippingCostInr) || 0),
      otherCostInr: Math.max(0, Number(cost.otherCostInr) || 0),
      notes: cost.notes.slice(0, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface SubmitOrderInput {
  customerName: string;
  mobile: string;
  email: string;
  addressLine: string;
  locality: string;
  city: string;
  state: string;
  pinCode: string;
  deliveryInstructions: string;
  paymentMethod: PaymentMethod;
  termsAccepted: boolean;
  items: CartItem[];
  settings: PublicStoreSettings;
  idempotencyKey: string;
}

export async function submitOrderBatch(
  input: SubmitOrderInput,
): Promise<OrderConfirmationSnapshot> {
  const orderId = generateOrderId();
  const trackingLookupKey = buildTrackingLookupKey(orderId, input.mobile);
  const totals = calculateCartTotals(input.items, input.settings);
  const itemSummary = buildItemSummary(
    input.items.map((it) => ({
      name: it.variantLabel ? `${it.name} (${it.variantLabel})` : it.name,
      quantity: it.quantity,
    })),
  );
  const paymentMethodLabel =
    input.paymentMethod === 'cod'
      ? 'Cash on Delivery (COD)'
      : input.paymentMethod === 'online'
        ? 'Online Payment'
        : 'Order Request (Confirm Before Dispatch)';

  const orderItems = input.items.slice(0, 10).map((it) => ({
    productId: it.productId,
    slug: it.slug,
    name: it.name,
    priceInr: it.priceInr,
    quantity: it.quantity,
    image: it.image,
    ...(it.variantLabel ? { variantLabel: it.variantLabel.slice(0, 100) } : {}),
  }));

  const batch = writeBatch(db);
  const orderRef = doc(db, 'orders', orderId);
  const trackingRef = doc(db, 'order_tracking', trackingLookupKey);

  batch.set(orderRef, {
    orderId,
    trackingLookupKey,
    idempotencyKey: input.idempotencyKey.slice(0, 80),
    primaryProductId: orderItems[0].productId.slice(0, 80),
    customerName: input.customerName.trim().slice(0, 100),
    mobile: input.mobile.trim(),
    email: input.email.trim().slice(0, 140),
    addressLine: input.addressLine.trim().slice(0, 220),
    locality: input.locality.trim().slice(0, 120),
    city: input.city.trim().slice(0, 80),
    state: input.state.trim().slice(0, 80),
    pinCode: input.pinCode.trim(),
    deliveryInstructions: input.deliveryInstructions.trim().slice(0, 300),
    items: orderItems,
    itemSummary,
    totalQuantity: totals.totalQuantity,
    subtotalInr: totals.subtotalInr,
    shippingInr: totals.shippingInr,
    totalInr: totals.totalInr,
    paymentMethod: input.paymentMethod,
    paymentMethodLabel,
    paymentStatus: 'Pending',
    status: 'Pending Confirmation',
    courierName: '',
    trackingId: '',
    supplierOrderRef: '',
    adminNotes: '',
    termsAccepted: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(trackingRef, {
    orderId,
    status: 'Pending Confirmation',
    paymentMethodLabel,
    paymentStatus: 'Pending',
    itemSummary,
    totalQuantity: totals.totalQuantity,
    totalInr: totals.totalInr,
    city: input.city.trim().slice(0, 80),
    state: input.state.trim().slice(0, 80),
    courierName: '',
    trackingId: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `orders/${orderId}`);
  }

  return {
    orderId,
    status: 'Pending Confirmation',
    paymentMethodLabel,
    paymentStatus: 'Pending',
    customerName: input.customerName.trim(),
    mobile: input.mobile.trim(),
    email: input.email.trim(),
    addressLine: input.addressLine.trim(),
    locality: input.locality.trim(),
    city: input.city.trim(),
    state: input.state.trim(),
    pinCode: input.pinCode.trim(),
    items: orderItems,
    subtotalInr: totals.subtotalInr,
    shippingInr: totals.shippingInr,
    totalInr: totals.totalInr,
    createdAtIso: new Date().toISOString(),
  };
}

export async function lookupOrderTracking(
  orderId: string,
  mobile: string,
): Promise<OrderTracking | null> {
  const key = buildTrackingLookupKey(orderId, mobile);
  const path = `order_tracking/${key}`;
  try {
    const snap = await getDoc(doc(db, 'order_tracking', key));
    if (!snap.exists()) return null;
    return snap.data() as OrderTracking;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchAllOrdersAdmin(): Promise<Order[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeToOrdersAdmin(
  onOrders: (orders: Order[]) => void,
  onError?: (error: unknown) => void,
): () => void {
  const path = 'orders';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const next = snapshot.docs.map((d) => d.data() as Order);
      onOrders(next);
    },
    (error) => {
      console.error(`Firestore snapshot error on ${path}:`, error);
      onError?.(error);
    },
  );
}


export async function updateOrderFulfilmentAdmin(
  order: Order,
  updates: {
    status: OrderStatus;
    paymentStatus: PaymentStatus;
    courierName: string;
    trackingId: string;
    supplierOrderRef: string;
    adminNotes: string;
  },
): Promise<void> {
  const batch = writeBatch(db);
  const orderRef = doc(db, 'orders', order.orderId);
  const trackingRef = doc(db, 'order_tracking', order.trackingLookupKey);

  batch.update(orderRef, {
    status: updates.status,
    paymentStatus: updates.paymentStatus,
    courierName: updates.courierName.trim().slice(0, 80),
    trackingId: updates.trackingId.trim().slice(0, 80),
    supplierOrderRef: updates.supplierOrderRef.trim().slice(0, 80),
    adminNotes: updates.adminNotes.trim().slice(0, 500),
    updatedAt: serverTimestamp(),
  });

  batch.update(trackingRef, {
    status: updates.status,
    paymentStatus: updates.paymentStatus,
    courierName: updates.courierName.trim().slice(0, 80),
    trackingId: updates.trackingId.trim().slice(0, 80),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${order.orderId}`);
  }
}

export async function fetchApprovedReviews(productId: string): Promise<Review[]> {
  try {
    const q = query(
      collection(db, 'reviews'),
      where('productId', '==', productId),
      where('approved', '==', true),
      limit(30),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Review, 'id'>) }));
  } catch {
    return [];
  }
}

export async function fetchAllReviewsAdmin(): Promise<Review[]> {
  const path = 'reviews';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Review, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitReview(params: {
  productId: string;
  authorName: string;
  rating: number;
  comment: string;
}): Promise<void> {
  const id = makeRandomId('rev');
  const path = `reviews/${id}`;
  try {
    await setDoc(doc(db, 'reviews', id), {
      productId: params.productId.slice(0, 80),
      authorName: params.authorName.trim().slice(0, 80),
      rating: Math.max(1, Math.min(5, Math.round(params.rating))),
      comment: params.comment.trim().slice(0, 600),
      approved: false,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function setReviewApprovedAdmin(reviewId: string, approved: boolean): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await updateDoc(doc(db, 'reviews', reviewId), { approved });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteReviewAdmin(reviewId: string): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function submitContactMessage(params: {
  name: string;
  contact: string;
  orderId: string;
  message: string;
}): Promise<void> {
  const id = makeRandomId('msg');
  const path = `contact_messages/${id}`;
  try {
    await setDoc(doc(db, 'contact_messages', id), {
      name: params.name.trim().slice(0, 100),
      contact: params.contact.trim().slice(0, 140),
      orderId: params.orderId.trim().slice(0, 30),
      message: params.message.trim().slice(0, 1000),
      status: 'Open',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchContactMessagesAdmin(): Promise<ContactMessage[]> {
  const path = 'contact_messages';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ContactMessage, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateContactMessageStatusAdmin(
  messageId: string,
  status: 'Open' | 'Resolved',
): Promise<void> {
  const path = `contact_messages/${messageId}`;
  try {
    await updateDoc(doc(db, 'contact_messages', messageId), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
