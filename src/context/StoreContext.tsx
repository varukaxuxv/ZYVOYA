import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { DEFAULT_PRODUCTS, DEFAULT_PUBLIC_SETTINGS } from '../data/catalog';
import { getCartLineId } from '../lib/commerce';
import { auth, googleProvider, testConnection } from '../lib/firebase';
import {
  checkIsUserAdmin,
  fetchActiveProducts,
  fetchPublicSettings,
} from '../lib/storeService';
import type {
  CartItem,
  OrderConfirmationSnapshot,
  Product,
  PublicStoreSettings,
} from '../types/store';

const CART_STORAGE_KEY = 'zyvora_cart_v1';
const LAST_ORDER_KEY = 'zyvora_last_order_v1';

interface StoreContextValue {
  products: Product[];
  publicSettings: PublicStoreSettings;
  cart: CartItem[];
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (
    product: Product,
    quantity?: number,
    openDrawer?: boolean,
    variant?: { label: string; priceInr: number },
  ) => void;
  updateCartQuantity: (productId: string, quantity: number, variantLabel?: string) => void;
  removeFromCart: (productId: string, variantLabel?: string) => void;
  clearCart: () => void;
  cartCount: number;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  navigate: (path: string) => void;
  currentPath: string;
  lastOrder: OrderConfirmationSnapshot | null;
  setLastOrder: (snapshot: OrderConfirmationSnapshot | null) => void;
  refreshStorefront: () => Promise<void>;
  toast: string | null;
  showToast: (msg: string) => void;
  authReady: boolean;
  user: User | null;
  isAdmin: boolean;
  adminChecking: boolean;
  signInOwner: () => Promise<void>;
  signInOwnerEmailPassword: (email: string, password: string) => Promise<void>;
  sendOwnerPasswordReset: (email: string) => Promise<void>;
  signOutOwner: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function readPersistedCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CartItem =>
        item &&
        typeof item.productId === 'string' &&
        typeof item.name === 'string' &&
        typeof item.priceInr === 'number' &&
        typeof item.quantity === 'number' &&
        item.quantity > 0,
    );
  } catch {
    return [];
  }
}

function readPersistedLastOrder(): OrderConfirmationSnapshot | null {
  try {
    const raw = sessionStorage.getItem(LAST_ORDER_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as OrderConfirmationSnapshot;
  } catch {
    return null;
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>(DEFAULT_PRODUCTS);
  const [publicSettings, setPublicSettings] =
    useState<PublicStoreSettings>(DEFAULT_PUBLIC_SETTINGS);
  const [cart, setCart] = useState<CartItem[]>(readPersistedCart);
  const [cartOpen, setCartOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPath, setCurrentPath] = useState(() =>
    typeof window !== 'undefined' ? window.location.pathname || '/' : '/',
  );
  const [lastOrder, setLastOrderState] = useState<OrderConfirmationSnapshot | null>(
    readPersistedLastOrder,
  );
  const [toast, setToast] = useState<string | null>(null);

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminChecking, setAdminChecking] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Storage unavailable
    }
  }, [cart]);

  const setLastOrder = useCallback((snapshot: OrderConfirmationSnapshot | null) => {
    setLastOrderState(snapshot);
    try {
      if (snapshot) {
        sessionStorage.setItem(LAST_ORDER_KEY, JSON.stringify(snapshot));
      } else {
        sessionStorage.removeItem(LAST_ORDER_KEY);
      }
    } catch {
      // Session storage unavailable
    }
  }, []);

  const refreshStorefront = useCallback(async () => {
    const [loadedProducts, loadedSettings] = await Promise.all([
      fetchActiveProducts(),
      fetchPublicSettings(),
    ]);
    setProducts(loadedProducts);
    setPublicSettings(loadedSettings);
  }, []);

  useEffect(() => {
    testConnection();
    refreshStorefront();
  }, [refreshStorefront]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        setAdminChecking(true);
        const allowed = await checkIsUserAdmin(
          nextUser.uid,
          nextUser.email,
          nextUser.emailVerified,
        );
        setIsAdmin(allowed);
        setAdminChecking(false);
      } else {
        setIsAdmin(false);
        setAdminChecking(false);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(window.location.pathname || '/');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((path: string) => {
    if (typeof window !== 'undefined' && window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setCurrentPath(path);
    setCartOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const addToCart = useCallback(
    (
      product: Product,
      quantity = 1,
      openDrawer = true,
      variant?: { label: string; priceInr: number },
    ) => {
      const safeQty = Math.max(1, Math.min(20, Math.round(quantity)));
      const unitPrice = variant ? variant.priceInr : product.priceInr;
      const lineId = getCartLineId(product.id, variant?.label);
      setCart((prev) => {
        const idx = prev.findIndex((i) => getCartLineId(i.productId, i.variantLabel) === lineId);
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = {
            ...updated[idx],
            quantity: Math.min(20, updated[idx].quantity + safeQty),
            priceInr: unitPrice,
            image: product.images[0] || updated[idx].image,
          };
          return updated;
        }
        return [
          ...prev,
          {
            productId: product.id,
            slug: product.slug,
            name: product.name,
            priceInr: unitPrice,
            image: product.images[0] || '',
            quantity: safeQty,
            ...(variant?.label ? { variantLabel: variant.label } : {}),
          },
        ];
      });
      if (openDrawer) {
        setCartOpen(true);
      } else {
        showToast(
          variant?.label
            ? `Added ${product.name} (${variant.label}) to bag`
            : `Added ${product.name} to bag`,
        );
      }
    },
    [showToast],
  );

  const updateCartQuantity = useCallback(
    (productId: string, quantity: number, variantLabel?: string) => {
      const targetId = getCartLineId(productId, variantLabel);
      if (quantity <= 0) {
        setCart((prev) => prev.filter((i) => getCartLineId(i.productId, i.variantLabel) !== targetId));
        return;
      }
      setCart((prev) =>
        prev.map((i) =>
          getCartLineId(i.productId, i.variantLabel) === targetId
            ? { ...i, quantity: Math.min(20, Math.round(quantity)) }
            : i,
        ),
      );
    },
    [],
  );

  const removeFromCart = useCallback((productId: string, variantLabel?: string) => {
    const targetId = getCartLineId(productId, variantLabel);
    setCart((prev) => prev.filter((i) => getCartLineId(i.productId, i.variantLabel) !== targetId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const signInOwner = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const signInOwnerEmailPassword = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const sendOwnerPasswordReset = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const signOutOwner = useCallback(async () => {
    await signOut(auth);
    setIsAdmin(false);
  }, []);

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);

  const value = useMemo<StoreContextValue>(
    () => ({
      products,
      publicSettings,
      cart,
      cartOpen,
      setCartOpen,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      clearCart,
      cartCount,
      searchQuery,
      setSearchQuery,
      navigate,
      currentPath,
      lastOrder,
      setLastOrder,
      refreshStorefront,
      toast,
      showToast,
      authReady,
      user,
      isAdmin,
      adminChecking,
      signInOwner,
      signInOwnerEmailPassword,
      sendOwnerPasswordReset,
      signOutOwner,
    }),
    [
      products,
      publicSettings,
      cart,
      cartOpen,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      clearCart,
      cartCount,
      searchQuery,
      navigate,
      currentPath,
      lastOrder,
      setLastOrder,
      refreshStorefront,
      toast,
      showToast,
      authReady,
      user,
      isAdmin,
      adminChecking,
      signInOwner,
      signInOwnerEmailPassword,
      sendOwnerPasswordReset,
      signOutOwner,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
