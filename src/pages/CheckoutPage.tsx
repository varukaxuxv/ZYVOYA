import { useMemo, useRef, useState, type FormEvent } from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { useStore } from '../context/StoreContext';
import { INDIAN_STATES } from '../data/catalog';
import { calculateCartTotals, formatInr } from '../lib/commerce';
import { submitOrderBatch } from '../lib/storeService';
import { checkoutSchema } from '../lib/validation';
import type { PaymentMethod } from '../types/store';

function createIdempotencyKey(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return `idem_${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
}

export function CheckoutPage() {
  const { cart, publicSettings, clearCart, setLastOrder, navigate } = useStore();
  const totals = calculateCartTotals(cart, publicSettings);

  const defaultPaymentMethod: PaymentMethod = publicSettings.codEnabled
    ? 'cod'
    : 'manual_confirmation';

  const [customerName, setCustomerName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [locality, setLocality] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [deliveryInstructions, setDeliveryInstructions] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(defaultPaymentMethod);
  const [termsAccepted, setTermsAccepted] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const idempotencyKeyRef = useRef(createIdempotencyKey());
  const submittedOnceRef = useRef(false);

  const activePaymentMethod = useMemo<PaymentMethod>(() => {
    if (paymentMethod === 'cod' && !publicSettings.codEnabled) return 'manual_confirmation';
    if (paymentMethod === 'online' && !publicSettings.onlinePaymentEnabled) {
      return 'manual_confirmation';
    }
    return paymentMethod;
  }, [paymentMethod, publicSettings.codEnabled, publicSettings.onlinePaymentEnabled]);

  if (cart.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-20 text-center">
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C112B]">
          Your bag is empty
        </h1>
        <p className="mt-3 text-sm text-[#5C4F6E]">
          Add a product to your bag before proceeding to checkout.
        </p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="mt-6 px-6 py-3 rounded-xl bg-[#2E1A47] text-white text-sm font-semibold hover:bg-[#412668]"
        >
          Explore Collection
        </button>
      </div>
    );
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting || submittedOnceRef.current) return;

    setSubmitError('');
    setFieldErrors({});

    const parsed = checkoutSchema.safeParse({
      customerName,
      mobile: mobile.replace(/\D/g, ''),
      email,
      addressLine,
      locality,
      city,
      state,
      pinCode: pinCode.replace(/\D/g, ''),
      deliveryInstructions,
      paymentMethod: activePaymentMethod,
      termsAccepted,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        const key = String(issue.path[0] ?? 'form');
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      });
      setFieldErrors(nextErrors);
      setSubmitError('Please review the highlighted fields before placing your order.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (activePaymentMethod === 'online') {
      setSubmitError(
        'Online payment gateway is not connected yet. Please choose an available payment option.',
      );
      return;
    }

    setSubmitting(true);
    submittedOnceRef.current = true;

    try {
      const snapshot = await submitOrderBatch({
        ...parsed.data,
        items: cart,
        settings: publicSettings,
        idempotencyKey: idempotencyKeyRef.current,
      });
      setLastOrder(snapshot);
      clearCart();
      navigate(`/order-confirmed/${snapshot.orderId}`);
    } catch {
      submittedOnceRef.current = false;
      setSubmitError(
        'We could not save your order right now. Please check your connection and try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="mb-8">
        <p className="text-xs font-medium tracking-[0.08em] text-[#553586] mb-1.5">
          Secure Order Form
        </p>
        <h1 className="font-display text-3xl font-bold text-[#1C112B]">Checkout</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Form Column */}
        <form onSubmit={handleSubmit} noValidate className="lg:col-span-7 space-y-8">
          {/* Customer Details */}
          <section className="bg-white rounded-2xl border border-[#E8E2F0] p-6 sm:p-8 space-y-5">
            <h2 className="font-display text-lg font-semibold text-[#1C112B]">
              Contact Information
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label
                  htmlFor="checkout-name"
                  className="block text-xs font-medium text-[#4D3F61] mb-1.5"
                >
                  Full Name *
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  autoComplete="name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  maxLength={100}
                  className={`w-full rounded-lg border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#553586] ${
                    fieldErrors.customerName ? 'border-red-500' : 'border-[#D9CEE9]'
                  }`}
                />
                {fieldErrors.customerName && (
                  <p className="mt-1 text-xs text-red-700">{fieldErrors.customerName}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="checkout-mobile"
                  className="block text-xs font-medium text-[#4D3F61] mb-1.5"
                >
                  Mobile Number (10 digits) *
                </label>
                <input
                  id="checkout-mobile"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  placeholder="98XXXXXXXX"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  maxLength={10}
                  className={`w-full rounded-lg border px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#553586] ${
                    fieldErrors.mobile ? 'border-red-500' : 'border-[#D9CEE9]'
                  }`}
                />
                {fieldErrors.mobile && (
                  <p className="mt-1 text-xs text-red-700">{fieldErrors.mobile}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="checkout-email"
                  className="block text-xs font-medium text-[#4D3F61] mb-1.5"
                >
                  Email Address (optional)
                </label>
                <input
                  id="checkout-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  maxLength={140}
                  className={`w-full rounded-lg border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#553586] ${
                    fieldErrors.email ? 'border-red-500' : 'border-[#D9CEE9]'
                  }`}
                />
                {fieldErrors.email && (
                  <p className="mt-1 text-xs text-red-700">{fieldErrors.email}</p>
                )}
              </div>
            </div>
          </section>

          {/* Shipping Address */}
          <section className="bg-white rounded-2xl border border-[#E8E2F0] p-6 sm:p-8 space-y-5">
            <h2 className="font-display text-lg font-semibold text-[#1C112B]">
              Delivery Address
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label
                  htmlFor="checkout-address"
                  className="block text-xs font-medium text-[#4D3F61] mb-1.5"
                >
                  House Number &amp; Street *
                </label>
                <input
                  id="checkout-address"
                  type="text"
                  autoComplete="street-address"
                  value={addressLine}
                  onChange={(e) => setAddressLine(e.target.value)}
                  maxLength={220}
                  className={`w-full rounded-lg border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#553586] ${
                    fieldErrors.addressLine ? 'border-red-500' : 'border-[#D9CEE9]'
                  }`}
                />
                {fieldErrors.addressLine && (
                  <p className="mt-1 text-xs text-red-700">{fieldErrors.addressLine}</p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="checkout-locality"
                  className="block text-xs font-medium text-[#4D3F61] mb-1.5"
                >
                  Locality or Area *
                </label>
                <input
                  id="checkout-locality"
                  type="text"
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  maxLength={120}
                  className={`w-full rounded-lg border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#553586] ${
                    fieldErrors.locality ? 'border-red-500' : 'border-[#D9CEE9]'
                  }`}
                />
                {fieldErrors.locality && (
                  <p className="mt-1 text-xs text-red-700">{fieldErrors.locality}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="checkout-city"
                  className="block text-xs font-medium text-[#4D3F61] mb-1.5"
                >
                  City *
                </label>
                <input
                  id="checkout-city"
                  type="text"
                  autoComplete="address-level2"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  maxLength={80}
                  className={`w-full rounded-lg border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#553586] ${
                    fieldErrors.city ? 'border-red-500' : 'border-[#D9CEE9]'
                  }`}
                />
                {fieldErrors.city && (
                  <p className="mt-1 text-xs text-red-700">{fieldErrors.city}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="checkout-state"
                  className="block text-xs font-medium text-[#4D3F61] mb-1.5"
                >
                  State *
                </label>
                <select
                  id="checkout-state"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#553586] ${
                    fieldErrors.state ? 'border-red-500' : 'border-[#D9CEE9]'
                  }`}
                >
                  <option value="">Select state</option>
                  {INDIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                {fieldErrors.state && (
                  <p className="mt-1 text-xs text-red-700">{fieldErrors.state}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="checkout-pin"
                  className="block text-xs font-medium text-[#4D3F61] mb-1.5"
                >
                  PIN Code (6 digits) *
                </label>
                <input
                  id="checkout-pin"
                  type="text"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  value={pinCode}
                  onChange={(e) => setPinCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  maxLength={6}
                  className={`w-full rounded-lg border px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#553586] ${
                    fieldErrors.pinCode ? 'border-red-500' : 'border-[#D9CEE9]'
                  }`}
                />
                {fieldErrors.pinCode && (
                  <p className="mt-1 text-xs text-red-700">{fieldErrors.pinCode}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="checkout-instructions"
                  className="block text-xs font-medium text-[#4D3F61] mb-1.5"
                >
                  Delivery Instructions (optional)
                </label>
                <input
                  id="checkout-instructions"
                  type="text"
                  value={deliveryInstructions}
                  onChange={(e) => setDeliveryInstructions(e.target.value)}
                  maxLength={300}
                  placeholder="Landmark or call preference"
                  className="w-full rounded-lg border border-[#D9CEE9] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#553586]"
                />
              </div>
            </div>
          </section>

          {/* Payment Options */}
          <section className="bg-white rounded-2xl border border-[#E8E2F0] p-6 sm:p-8 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#1C112B]">Payment Method</h2>

            {/* Manual Order Request — Honest Active Default */}
            {publicSettings.manualConfirmationEnabled && (
              <label
                className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-colors ${
                  activePaymentMethod === 'manual_confirmation'
                    ? 'border-[#2E1A47] bg-[#FAF8FD]'
                    : 'border-[#E8E2F0] hover:border-[#C8B6E8]'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={activePaymentMethod === 'manual_confirmation'}
                  onChange={() => setPaymentMethod('manual_confirmation')}
                  className="mt-1 accent-[#2E1A47]"
                />
                <div>
                  <span className="text-sm font-semibold text-[#1C112B]">
                    Order Request — Confirm Payment Before Dispatch
                  </span>
                  <p className="mt-1 text-xs text-[#5C4F6E] leading-relaxed">
                    Submit your order now with Pending Confirmation status. Our team verifies your
                    delivery PIN code and confirms payment arrangement before shipping.
                  </p>
                </div>
              </label>
            )}

            {/* COD Option */}
            <label
              className={`flex items-start gap-3 p-4 rounded-xl border transition-colors ${
                publicSettings.codEnabled
                  ? activePaymentMethod === 'cod'
                    ? 'border-[#2E1A47] bg-[#FAF8FD] cursor-pointer'
                    : 'border-[#E8E2F0] hover:border-[#C8B6E8] cursor-pointer'
                  : 'border-[#EFEAF5] bg-[#FAF8FD]/60 opacity-75 cursor-not-allowed'
              }`}
            >
              <input
                type="radio"
                name="paymentMethod"
                disabled={!publicSettings.codEnabled}
                checked={activePaymentMethod === 'cod'}
                onChange={() => setPaymentMethod('cod')}
                className="mt-1 accent-[#2E1A47]"
              />
              <div>
                <span className="text-sm font-semibold text-[#1C112B]">
                  Cash on Delivery (COD)
                  {!publicSettings.codEnabled && (
                    <span className="ml-2 text-xs font-normal text-[#6F6282]">
                      — Unavailable until configured
                    </span>
                  )}
                </span>
                <p className="mt-1 text-xs text-[#5C4F6E] leading-relaxed">
                  {publicSettings.codEnabled
                    ? 'Pay in cash when your order is delivered.'
                    : publicSettings.codNotice}
                </p>
              </div>
            </label>

            {/* Online Payment Option */}
            <div className="flex items-start gap-3 p-4 rounded-xl border border-[#EFEAF5] bg-[#FAF8FD]/60 opacity-75">
              <input
                type="radio"
                name="paymentMethod"
                disabled
                checked={false}
                readOnly
                className="mt-1"
              />
              <div>
                <span className="text-sm font-semibold text-[#1C112B]">
                  Online Payment (UPI / Cards / NetBanking)
                  <span className="ml-2 text-xs font-normal text-[#6F6282]">
                    — Gateway not connected
                  </span>
                </span>
                <p className="mt-1 text-xs text-[#5C4F6E] leading-relaxed">
                  Requires connecting a server-side payment gateway (such as Razorpay) before
                  online checkout can be activated.
                </p>
              </div>
            </div>

            {/* Terms Checkbox */}
            <div className="pt-3 border-t border-[#EFEAF5]">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  className="mt-1 accent-[#2E1A47] w-4 h-4 rounded"
                />
                <span className="text-xs text-[#5C4F6E] leading-relaxed">
                  I agree to the ZYVORA{' '}
                  <a
                    href="/terms"
                    onClick={(e) => {
                      e.preventDefault();
                      navigate('/terms');
                    }}
                    className="text-[#2E1A47] font-medium underline"
                  >
                    Terms and Conditions
                  </a>{' '}
                  and{' '}
                  <a
                    href="/privacy-policy"
                    onClick={(e) => {
                      e.preventDefault();
                      navigate('/privacy-policy');
                    }}
                    className="text-[#2E1A47] font-medium underline"
                  >
                    Privacy Policy
                  </a>
                  .
                </span>
              </label>
              {fieldErrors.termsAccepted && (
                <p className="mt-1.5 text-xs text-red-700">{fieldErrors.termsAccepted}</p>
              )}
            </div>
          </section>

          {submitError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {submitError}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-4 px-6 rounded-xl bg-[#2E1A47] text-white text-sm font-semibold hover:bg-[#412668] transition-colors disabled:opacity-60 flex items-center justify-center gap-2 tabular-nums"
          >
            <Lock className="w-4 h-4" aria-hidden="true" />
            {submitting
              ? 'Submitting Order...'
              : `Place Order — ${formatInr(totals.totalInr)}`}
          </button>
        </form>

        {/* Order Summary Column */}
        <aside className="lg:col-span-5 lg:sticky lg:top-28 bg-[#FAF8FD] rounded-2xl border border-[#E8E2F0] p-6 sm:p-8">
          <h2 className="font-display text-lg font-semibold text-[#1C112B] mb-5">
            Order Summary
          </h2>

          <ul className="divide-y divide-[#E3DAF4]">
            {cart.map((item) => (
              <li key={item.productId} className="py-3.5 first:pt-0 flex items-center gap-3.5">
                <div className="w-16 h-16 rounded-xl overflow-hidden bg-white border border-[#E8E2F0] shrink-0">
                  <SafeImage
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[#1C112B] truncate">{item.name}</p>
                  <p className="text-xs text-[#6F6282] tabular-nums">
                    Qty {item.quantity} × {formatInr(item.priceInr)}
                  </p>
                </div>
                <span className="text-sm font-semibold text-[#2E1A47] tabular-nums">
                  {formatInr(item.priceInr * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <dl className="mt-5 pt-5 border-t border-[#E3DAF4] space-y-2.5 text-sm">
            <div className="flex justify-between text-[#5C4F6E]">
              <dt>Subtotal</dt>
              <dd className="tabular-nums font-medium text-[#231932]">
                {formatInr(totals.subtotalInr)}
              </dd>
            </div>
            <div className="flex justify-between text-[#5C4F6E]">
              <dt>Shipping</dt>
              <dd className="tabular-nums font-medium text-[#231932]">
                {totals.shippingInr === 0 ? 'Free' : formatInr(totals.shippingInr)}
              </dd>
            </div>
            <div className="pt-3 border-t border-[#D9CEE9] flex justify-between text-base font-bold text-[#2E1A47]">
              <dt>Total Payable</dt>
              <dd className="tabular-nums">{formatInr(totals.totalInr)}</dd>
            </div>
          </dl>

          <div className="mt-6 flex items-start gap-2.5 text-xs text-[#5C4F6E] leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-[#553586] mt-0.5 shrink-0" aria-hidden="true" />
            <p>
              Your delivery details are saved securely and are never shown publicly. You will
              receive a unique Order ID to track updates anytime.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
