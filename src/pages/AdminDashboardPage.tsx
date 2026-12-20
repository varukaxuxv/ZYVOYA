import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Bell, Lock, LogOut, Plus, RefreshCw, X } from 'lucide-react';
import { AdminOrdersTab } from '../components/admin/AdminOrdersTab';
import { AdminProductsTab } from '../components/admin/AdminProductsTab';
import { AdminProfitTab } from '../components/admin/AdminProfitTab';
import { AdminSettingsTab } from '../components/admin/AdminSettingsTab';
import { AdminStoreTab } from '../components/admin/AdminStoreTab';
import { useStore } from '../context/StoreContext';
import {
  DEFAULT_PRIVATE_SETTINGS,
  DEFAULT_PUBLIC_SETTINGS,
} from '../data/catalog';
import {
  calculateEstimatedProfit,
  detectNewOrderIds,
  evaluateLoginAttemptLimit,
  formatDateShort,
  formatInr,
  recordFailedLoginAttempt,
  type LoginAttemptState,
} from '../lib/commerce';
import {
  fetchAllProductCostsAdmin,
  fetchAllProductsAdmin,
  fetchAllReviewsAdmin,
  fetchContactMessagesAdmin,
  fetchPrivateSettingsAdmin,
  fetchPublicSettings,
  subscribeToOrdersAdmin,
} from '../lib/storeService';
import type {
  ContactMessage,
  Order,
  PrivateStoreSettings,
  Product,
  ProductCost,
  PublicStoreSettings,
  Review,
} from '../types/store';

type AdminTab = 'overview' | 'orders' | 'products' | 'store' | 'profit' | 'settings';

const LOGIN_ATTEMPT_KEY = 'zyvora_owner_login_attempts_v1';

function readLoginAttempts(): LoginAttemptState {
  try {
    const raw = sessionStorage.getItem(LOGIN_ATTEMPT_KEY);
    if (!raw) return { failedCount: 0, lockedUntilMs: 0 };
    const parsed = JSON.parse(raw) as Partial<LoginAttemptState>;
    return {
      failedCount: typeof parsed.failedCount === 'number' ? parsed.failedCount : 0,
      lockedUntilMs: typeof parsed.lockedUntilMs === 'number' ? parsed.lockedUntilMs : 0,
    };
  } catch {
    return { failedCount: 0, lockedUntilMs: 0 };
  }
}

function writeLoginAttempts(next: LoginAttemptState): void {
  try {
    sessionStorage.setItem(LOGIN_ATTEMPT_KEY, JSON.stringify(next));
  } catch {
    // Session storage unavailable
  }
}

export function AdminDashboardPage() {
  const {
    authReady,
    user,
    isAdmin,
    adminChecking,
    signInOwner,
    signInOwnerEmailPassword,
    sendOwnerPasswordReset,
    signOutOwner,
    refreshStorefront,
    showToast,
    navigate,
  } = useStore();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authMessage, setAuthMessage] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [attemptState, setAttemptState] = useState<LoginAttemptState>(readLoginAttempts);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [costs, setCosts] = useState<Record<string, ProductCost>>({});
  const [pubSettings, setPubSettings] = useState<PublicStoreSettings>(DEFAULT_PUBLIC_SETTINGS);
  const [privSettings, setPrivSettings] = useState<PrivateStoreSettings>(DEFAULT_PRIVATE_SETTINGS);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);

  const [newOrderAlert, setNewOrderAlert] = useState<Order | null>(null);
  const [focusOrderId, setFocusOrderId] = useState<string | null>(null);
  const [openNewProductForm, setOpenNewProductForm] = useState(false);
  const seenOrderIdsRef = useRef<Set<string> | null>(null);

  const loadAll = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [p, c, pub, priv, msg, rev] = await Promise.all([
        fetchAllProductsAdmin(),
        fetchAllProductCostsAdmin(),
        fetchPublicSettings(),
        fetchPrivateSettingsAdmin(),
        fetchContactMessagesAdmin(),
        fetchAllReviewsAdmin(),
      ]);
      setProducts(p);
      setCosts(c);
      setPubSettings(pub);
      setPrivSettings(priv);
      setMessages(msg);
      setReviews(rev);
      await refreshStorefront();
    } catch {
      showToast('Some admin data could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [isAdmin, refreshStorefront, showToast]);

  useEffect(() => {
    if (isAdmin) {
      loadAll();
    }
  }, [isAdmin, loadAll]);

  useEffect(() => {
    if (!isAdmin) {
      seenOrderIdsRef.current = null;
      setOrders([]);
      setNewOrderAlert(null);
      return;
    }

    const unsubscribe = subscribeToOrdersAdmin(
      (incomingOrders) => {
        setOrders(incomingOrders);
        if (seenOrderIdsRef.current === null) {
          seenOrderIdsRef.current = new Set(incomingOrders.map((o) => o.orderId));
          return;
        }
        const newlyArrived = detectNewOrderIds(seenOrderIdsRef.current, incomingOrders);
        if (newlyArrived.length > 0) {
          const newestId = newlyArrived[0];
          const newestOrder = incomingOrders.find((o) => o.orderId === newestId) || null;
          if (newestOrder) {
            setNewOrderAlert(newestOrder);
            showToast(`New order received: ${newestOrder.orderId} (${newestOrder.customerName})`);
          }
          incomingOrders.forEach((o) => seenOrderIdsRef.current?.add(o.orderId));
        }
      },
      () => {
        showToast('Live order updates paused. Use Refresh or reload the page.');
      },
    );

    return () => {
      unsubscribe();
    };
  }, [isAdmin, showToast]);

  const openOrderDetails = useCallback((orderId: string) => {
    setFocusOrderId(orderId);
    setTab('orders');
    setNewOrderAlert((prev) => (prev?.orderId === orderId ? null : prev));
  }, []);

  const clearFocusOrder = useCallback(() => setFocusOrderId(null), []);
  const clearOpenNewProduct = useCallback(() => setOpenNewProductForm(false), []);

  const metrics = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== 'Cancelled');
    const totalSales = activeOrders.reduce((s, o) => s + o.totalInr, 0);
    const estProfit = activeOrders.reduce((s, o) => {
      const orderProfit = o.items.reduce((acc, item) => {
        const c = costs[item.productId];
        if (!c) return acc;
        return (
          acc +
          calculateEstimatedProfit({
            sellingPriceInr: item.priceInr,
            supplierCostInr: c.supplierCostInr,
            shippingCostInr: c.shippingCostInr,
            otherCostInr: c.otherCostInr,
            quantity: item.quantity,
          })
        );
      }, 0);
      return s + orderProfit;
    }, 0);

    return {
      total: orders.length,
      pending: orders.filter((o) => o.status === 'Pending Confirmation').length,
      confirmed: orders.filter((o) => o.status === 'Confirmed' || o.status === 'Processing').length,
      shipped: orders.filter((o) => o.status === 'Shipped' || o.status === 'Out for Delivery')
        .length,
      delivered: orders.filter((o) => o.status === 'Delivered').length,
      cancelled: orders.filter((o) => o.status === 'Cancelled').length,
      totalSales,
      estProfit,
    };
  }, [orders, costs]);

  const attemptStatus = useMemo(
    () => evaluateLoginAttemptLimit(attemptState, nowMs),
    [attemptState, nowMs],
  );

  useEffect(() => {
    if (!attemptStatus.isLocked) return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [attemptStatus.isLocked]);

  const handleEmailLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthMessage('');
    const currentNow = Date.now();
    setNowMs(currentNow);
    const check = evaluateLoginAttemptLimit(attemptState, currentNow);
    if (check.isLocked) {
      const mins = Math.ceil(check.remainingSeconds / 60);
      setAuthError(`Too many failed attempts. Try again in ${mins} minute${mins === 1 ? '' : 's'}.`);
      return;
    }
    if (!loginEmail.trim() || !loginPassword) {
      setAuthError('Enter both your owner email address and password.');
      return;
    }
    setAuthBusy(true);
    try {
      await signInOwnerEmailPassword(loginEmail, loginPassword);
      const reset: LoginAttemptState = { failedCount: 0, lockedUntilMs: 0 };
      setAttemptState(reset);
      writeLoginAttempts(reset);
      setLoginPassword('');
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/operation-not-allowed') {
        setAuthError(
          'Email/Password sign-in is not enabled yet in Firebase Console. Enable it under Authentication → Sign-in method, or use Google Sign-In below.',
        );
      } else if (code === 'auth/too-many-requests') {
        setAuthError(
          'Sign-in temporarily blocked due to repeated attempts. Please wait before trying again or reset your password.',
        );
      } else if (code === 'auth/invalid-email') {
        setAuthError('Please enter a valid email address.');
      } else {
        const nextAttempts = recordFailedLoginAttempt(attemptState, Date.now());
        setAttemptState(nextAttempts);
        writeLoginAttempts(nextAttempts);
        const afterCheck = evaluateLoginAttemptLimit(nextAttempts, Date.now());
        if (afterCheck.isLocked) {
          setAuthError(
            'Account login locked for 15 minutes after 5 failed attempts. Use Forgot Password or Google Sign-In.',
          );
        } else {
          setAuthError(
            `Invalid email or password. ${afterCheck.remainingAttempts} attempt${afterCheck.remainingAttempts === 1 ? '' : 's'} remaining.`,
          );
        }
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handlePasswordReset = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthMessage('');
    if (!loginEmail.trim()) {
      setAuthError('Enter your registered owner email address first.');
      return;
    }
    setAuthBusy(true);
    try {
      await sendOwnerPasswordReset(loginEmail);
      setAuthMessage(
        'If an Email/Password account exists for this address, a password reset link has been sent.',
      );
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/operation-not-allowed') {
        setAuthError(
          'Email/Password sign-in is not enabled yet in Firebase Console. Enable it under Authentication → Sign-in method.',
        );
      } else if (code === 'auth/invalid-email') {
        setAuthError('Please enter a valid email address.');
      } else if (code === 'auth/too-many-requests') {
        setAuthError('Too many reset requests. Please wait a few minutes and try again.');
      } else {
        setAuthMessage(
          'If an Email/Password account exists for this address, a password reset link has been sent.',
        );
      }
    } finally {
      setAuthBusy(false);
    }
  };

  if (!authReady || adminChecking) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-sm text-[#5C4F6E]">
        Checking authorization...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-14 sm:py-20">
        <div className="bg-white rounded-2xl border border-[#E8E2F0] p-7 sm:p-8 shadow-sm">
          <div className="w-12 h-12 rounded-full bg-[#F2EDF9] text-[#2E1A47] flex items-center justify-center mx-auto mb-4">
            <Lock className="w-5 h-5" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#1C112B] text-center">
            {resetMode ? 'Reset Owner Password' : 'ZYVORA Owner Login'}
          </h1>
          <p className="mt-2 text-sm text-[#5C4F6E] leading-relaxed text-center">
            {resetMode
              ? 'Enter your owner email address to receive a secure Firebase password reset link.'
              : 'Sign in with your authorized ZYVORA owner account to manage products, orders, and store banners.'}
          </p>

          {resetMode ? (
            <form onSubmit={handlePasswordReset} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="owner-reset-email"
                  className="block text-xs font-medium text-[#4D3F61] mb-1"
                >
                  Owner Email Address
                </label>
                <input
                  id="owner-reset-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-[#D9CEE9] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#553586]"
                />
              </div>
              {authError && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5 leading-relaxed">
                  {authError}
                </p>
              )}
              {authMessage && (
                <p className="text-xs text-[#2E1A47] bg-[#F2EDF9] border border-[#D9CEE9] rounded-lg p-2.5 leading-relaxed">
                  {authMessage}
                </p>
              )}
              <button
                type="submit"
                disabled={authBusy}
                className="w-full py-3 rounded-xl bg-[#2E1A47] text-white text-sm font-semibold hover:bg-[#412668] disabled:opacity-60"
              >
                {authBusy ? 'Sending Link...' : 'Send Reset Link'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setResetMode(false);
                  setAuthError('');
                  setAuthMessage('');
                }}
                className="w-full py-2 text-xs font-medium text-[#553586] hover:underline"
              >
                Back to Owner Login
              </button>
            </form>
          ) : (
            <>
              <form onSubmit={handleEmailLogin} className="mt-6 space-y-4">
                <div>
                  <label
                    htmlFor="owner-email"
                    className="block text-xs font-medium text-[#4D3F61] mb-1"
                  >
                    Owner Email Address
                  </label>
                  <input
                    id="owner-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="owner@example.com"
                    className="w-full rounded-xl border border-[#D9CEE9] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#553586]"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor="owner-password"
                      className="block text-xs font-medium text-[#4D3F61]"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setResetMode(true);
                        setAuthError('');
                        setAuthMessage('');
                      }}
                      className="text-xs font-medium text-[#553586] hover:underline"
                    >
                      Forgot Password?
                    </button>
                  </div>
                  <input
                    id="owner-password"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-[#D9CEE9] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#553586]"
                  />
                </div>
                {attemptStatus.isLocked && (
                  <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-2.5 leading-relaxed">
                    Too many failed attempts. Please wait{' '}
                    <span className="font-mono font-semibold tabular-nums">
                      {Math.floor(attemptStatus.remainingSeconds / 60)}:
                      {String(attemptStatus.remainingSeconds % 60).padStart(2, '0')}
                    </span>{' '}
                    before retrying with a password.
                  </p>
                )}
                {authError && (
                  <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5 leading-relaxed">
                    {authError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={authBusy || attemptStatus.isLocked}
                  className="w-full py-3 rounded-xl bg-[#2E1A47] text-white text-sm font-semibold hover:bg-[#412668] disabled:opacity-60"
                >
                  {authBusy ? 'Signing In...' : 'Sign In'}
                </button>
              </form>

              <div className="my-5 flex items-center gap-3 text-xs text-[#86789A]">
                <div className="h-px flex-1 bg-[#E8E2F0]" />
                <span>or</span>
                <div className="h-px flex-1 bg-[#E8E2F0]" />
              </div>

              <button
                type="button"
                disabled={authBusy}
                onClick={async () => {
                  setAuthError('');
                  setAuthBusy(true);
                  try {
                    await signInOwner();
                  } catch {
                    setAuthError('Google sign-in was cancelled or failed. Please try again.');
                  } finally {
                    setAuthBusy(false);
                  }
                }}
                className="w-full py-2.5 rounded-xl border border-[#2E1A47] text-[#2E1A47] text-sm font-semibold hover:bg-[#F2EDF9] disabled:opacity-60"
              >
                Sign in with Google
              </button>

              <p className="mt-4 text-[11px] text-[#6F6282] leading-relaxed text-center">
                Protected by Firebase server-side authentication and Firestore security rules. No
                passwords are stored in this website&apos;s code.
              </p>
            </>
          )}

          <button
            type="button"
            onClick={() => navigate('/')}
            className="mt-4 w-full py-2 rounded-xl text-sm text-[#5C4F6E] hover:text-[#2E1A47]"
          >
            Return to Storefront
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <div className="bg-white rounded-2xl border border-[#E8E2F0] p-8">
          <h1 className="font-display text-2xl font-bold text-[#1C112B]">Access Restricted</h1>
          <p className="mt-2 text-sm text-[#5C4F6E] leading-relaxed">
            Signed in as <strong>{user.email}</strong>, which is not authorized for the ZYVORA
            owner dashboard.
          </p>
          <button
            type="button"
            onClick={signOutOwner}
            className="mt-6 px-6 py-2.5 rounded-xl bg-[#2E1A47] text-white text-sm font-medium hover:bg-[#412668]"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  const tabs: { id: AdminTab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'orders', label: `Orders (${orders.length})` },
    { id: 'products', label: `Products (${products.length})` },
    { id: 'store', label: 'Store Management' },
    { id: 'profit', label: 'Profit' },
    { id: 'settings', label: 'Supplier & Settings' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E8E2F0]">
        <div>
          <p className="text-xs font-medium tracking-[0.06em] text-[#553586]">
            Private Store Owner Console
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1C112B]">
            ZYVORA Admin Dashboard
          </h1>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={loading}
            onClick={loadAll}
            className="px-3.5 py-2 rounded-lg border border-[#D9CEE9] text-sm font-medium text-[#2E1A47] hover:bg-[#F2EDF9] inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            Refresh
          </button>
          <button
            type="button"
            onClick={signOutOwner}
            className="px-3.5 py-2 rounded-lg border border-[#D9CEE9] text-sm font-medium text-[#5C4F6E] hover:text-[#2E1A47] inline-flex items-center gap-1.5"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Live New Order Banner */}
      {newOrderAlert && (
        <div
          role="status"
          aria-live="polite"
          className="mt-6 bg-[#2E1A47] text-white rounded-2xl p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md"
        >
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center shrink-0 mt-0.5">
              <Bell className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="text-sm">
              <p className="font-semibold">
                New Order Received ·{' '}
                <span className="font-mono">{newOrderAlert.orderId}</span>
              </p>
              <p className="text-[#E3DAF4] mt-0.5">
                {newOrderAlert.customerName} ({newOrderAlert.city}) — {newOrderAlert.itemSummary} ·{' '}
                <strong className="text-white tabular-nums">
                  {formatInr(newOrderAlert.totalInr)}
                </strong>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openOrderDetails(newOrderAlert.orderId)}
              className="px-4 py-2 rounded-lg bg-white text-[#2E1A47] text-xs font-semibold hover:bg-[#F2EDF9] whitespace-nowrap"
            >
              View Full Details
            </button>
            <button
              type="button"
              aria-label="Dismiss new order alert"
              onClick={() => setNewOrderAlert(null)}
              className="w-8 h-8 rounded-lg hover:bg-white/15 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="mt-6 flex flex-wrap gap-1.5" role="tablist" aria-label="Admin sections">
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#2E1A47] text-white'
                  : 'bg-[#F2EDF9] text-[#4D3F61] hover:bg-[#E3DAF4]'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="mt-8">
        {tab === 'overview' && (
          <div className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-[#E8E2F0] p-4 sm:p-5">
              <div>
                <p className="font-display font-semibold text-[#1C112B]">Quick Actions</p>
                <p className="text-xs text-[#6F6282] mt-0.5">
                  Customer orders arrive here live while this dashboard is open.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setOpenNewProductForm(true);
                    setTab('products');
                  }}
                  className="px-4 py-2 rounded-lg bg-[#2E1A47] text-white text-sm font-medium hover:bg-[#412668] inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  Add New Product
                </button>
                <button
                  type="button"
                  onClick={() => setTab('orders')}
                  className="px-4 py-2 rounded-lg border border-[#2E1A47] text-[#2E1A47] text-sm font-medium hover:bg-[#F2EDF9]"
                >
                  View All Orders
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Total Orders', value: metrics.total },
                { label: 'Pending Orders', value: metrics.pending },
                { label: 'Confirmed / Processing', value: metrics.confirmed },
                { label: 'Shipped / Out for Delivery', value: metrics.shipped },
                { label: 'Delivered Orders', value: metrics.delivered },
                { label: 'Cancelled Orders', value: metrics.cancelled },
                { label: 'Total Sales (Active)', value: formatInr(metrics.totalSales) },
                { label: 'Estimated Profit', value: formatInr(metrics.estProfit) },
              ].map((card) => (
                <div
                  key={card.label}
                  className="bg-white rounded-2xl border border-[#E8E2F0] p-5"
                >
                  <p className="text-xs text-[#6F6282]">{card.label}</p>
                  <p className="mt-2 font-display text-2xl font-bold text-[#2E1A47] tabular-nums">
                    {card.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Recent Orders Inbox */}
            <div className="bg-white rounded-2xl border border-[#E8E2F0] overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E8E2F0] flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#1C112B]">
                    Recent Orders Inbox
                  </h2>
                  <p className="text-xs text-[#6F6282]">
                    Newest 5 customer orders submitted on your website
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('orders')}
                  className="text-xs font-semibold text-[#412668] hover:underline whitespace-nowrap"
                >
                  Open full order list
                </button>
              </div>

              {orders.length === 0 ? (
                <div className="p-8 text-center text-sm text-[#5C4F6E]">
                  No orders yet. As soon as a customer confirms an order at checkout, their full
                  details appear here automatically.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-[#E8E2F0] bg-[#FAF8FD] text-xs font-medium text-[#5C4F6E]">
                        <th className="py-3 px-4 whitespace-nowrap">Order ID</th>
                        <th className="py-3 px-4 whitespace-nowrap">Date</th>
                        <th className="py-3 px-4 whitespace-nowrap">Customer</th>
                        <th className="py-3 px-4 whitespace-nowrap">Item</th>
                        <th className="py-3 px-4 whitespace-nowrap text-right">Total</th>
                        <th className="py-3 px-4 whitespace-nowrap">Status</th>
                        <th className="py-3 px-4 whitespace-nowrap text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFEAF5]">
                      {orders.slice(0, 5).map((order) => (
                        <tr key={order.orderId} className="hover:bg-[#FAF8FD]/60">
                          <td className="py-3 px-4 font-mono text-xs font-semibold text-[#2E1A47] whitespace-nowrap">
                            {order.orderId}
                          </td>
                          <td className="py-3 px-4 text-xs text-[#5C4F6E] whitespace-nowrap tabular-nums">
                            {formatDateShort(order.createdAt)}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="font-medium text-[#1C112B]">{order.customerName}</div>
                            <div className="text-xs text-[#6F6282] tabular-nums">
                              {order.mobile} · {order.city}
                            </div>
                          </td>
                          <td className="py-3 px-4 max-w-[200px] truncate text-[#4D3F61]">
                            {order.itemSummary}
                          </td>
                          <td className="py-3 px-4 text-right font-semibold text-[#2E1A47] tabular-nums whitespace-nowrap">
                            {formatInr(order.totalInr)}
                          </td>
                          <td className="py-3 px-4 text-xs font-medium text-[#1C112B] whitespace-nowrap">
                            {order.status}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => openOrderDetails(order.orderId)}
                              className="text-xs font-semibold text-[#412668] hover:underline"
                            >
                              View Details
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="bg-[#FAF8FD] rounded-2xl border border-[#E3DAF4] p-6 text-sm text-[#4D3F61] leading-relaxed">
              <p className="font-semibold text-[#1C112B] mb-1">Integration &amp; Fulfilment Notes</p>
              <p>
                Orders save directly to Firestore and appear here live. Estimated profit uses the
                private supplier, shipping, and other cost entries you enter under the{' '}
                <strong>Profit</strong> tab. No automated Meesho API or payment gateway is falsely
                connected — manage manual fulfilment safely from <strong>Orders</strong> and
                configure COD/gateway status under <strong>Supplier &amp; Settings</strong>.
              </p>
            </div>
          </div>
        )}

        {tab === 'orders' && (
          <AdminOrdersTab
            orders={orders}
            onRefresh={loadAll}
            onNotify={showToast}
            initialOrderId={focusOrderId}
            onClearInitialOrder={clearFocusOrder}
          />
        )}

        {tab === 'products' && (
          <AdminProductsTab
            products={products}
            categories={pubSettings.categories}
            onRefresh={loadAll}
            onNotify={showToast}
            autoOpenNew={openNewProductForm}
            onAutoOpenHandled={clearOpenNewProduct}
          />
        )}

        {tab === 'store' && (
          <AdminStoreTab
            publicSettings={pubSettings}
            products={products}
            orders={orders}
            onRefresh={loadAll}
            onNotify={showToast}
          />
        )}

        {tab === 'profit' && (
          <AdminProfitTab
            products={products}
            costs={costs}
            onRefresh={loadAll}
            onNotify={showToast}
          />
        )}

        {tab === 'settings' && (
          <AdminSettingsTab
            publicSettings={pubSettings}
            privateSettings={privSettings}
            messages={messages}
            reviews={reviews}
            onRefresh={loadAll}
            onNotify={showToast}
          />
        )}
      </div>
    </div>
  );
}
