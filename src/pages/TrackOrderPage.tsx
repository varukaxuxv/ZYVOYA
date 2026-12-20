import { useState, type FormEvent } from 'react';
import { Check, PackageSearch, XCircle } from 'lucide-react';
import { TRACKING_STAGES } from '../data/catalog';
import { formatDateShort, formatInr, getTrackingStageIndex } from '../lib/commerce';
import { lookupOrderTracking } from '../lib/storeService';
import { trackingLookupSchema } from '../lib/validation';
import type { OrderTracking } from '../types/store';

export function TrackOrderPage() {
  const [orderId, setOrderId] = useState('');
  const [mobile, setMobile] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<OrderTracking | null>(null);
  const [notFound, setNotFound] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setNotFound(false);
    setResult(null);

    const parsed = trackingLookupSchema.safeParse({
      orderId,
      mobile: mobile.replace(/\D/g, ''),
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Enter a valid Order ID and mobile number.');
      return;
    }

    setLoading(true);
    try {
      const tracking = await lookupOrderTracking(parsed.data.orderId, parsed.data.mobile);
      if (!tracking) {
        setNotFound(true);
      } else {
        setResult(tracking);
      }
    } catch {
      setError('Unable to check order status right now. Please try again shortly.');
    } finally {
      setLoading(false);
    }
  };

  const activeStage = result ? getTrackingStageIndex(result.status) : 0;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="text-center max-w-xl mx-auto">
        <p className="text-xs font-medium tracking-[0.08em] text-[#553586] mb-2">
          Order Status
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#1C112B]">
          Track My Order
        </h1>
        <p className="mt-3 text-sm sm:text-base text-[#5C4F6E] leading-relaxed">
          Enter your unique Order ID and the 10-digit mobile number used at checkout to check
          status updates published by our store team.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-10 bg-white rounded-2xl border border-[#E8E2F0] p-6 sm:p-8 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="track-order-id"
              className="block text-xs font-medium text-[#4D3F61] mb-1.5"
            >
              Order ID
            </label>
            <input
              id="track-order-id"
              type="text"
              value={orderId}
              onChange={(e) => setOrderId(e.target.value.toUpperCase())}
              placeholder="ZYV-2612-AB34CD"
              required
              className="w-full rounded-lg border border-[#D9CEE9] px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#553586]"
            />
          </div>
          <div>
            <label
              htmlFor="track-mobile"
              className="block text-xs font-medium text-[#4D3F61] mb-1.5"
            >
              Registered Mobile Number
            </label>
            <input
              id="track-mobile"
              type="tel"
              inputMode="numeric"
              value={mobile}
              onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
              placeholder="98XXXXXXXX"
              maxLength={10}
              required
              className="w-full rounded-lg border border-[#D9CEE9] px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#553586]"
            />
          </div>
        </div>

        {error && <p className="text-xs text-red-700 font-medium">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full sm:w-auto px-7 py-3 rounded-xl bg-[#2E1A47] text-white text-sm font-semibold hover:bg-[#412668] transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60"
        >
          <PackageSearch className="w-4 h-4" aria-hidden="true" />
          {loading ? 'Checking Status...' : 'Check Order Status'}
        </button>
      </form>

      {notFound && (
        <div className="mt-6 rounded-2xl border border-[#E8E2F0] bg-[#FAF8FD] p-6 text-center">
          <p className="font-display text-base font-semibold text-[#1C112B]">
            No matching order found
          </p>
          <p className="mt-1.5 text-sm text-[#5C4F6E]">
            Please double-check both the Order ID and the 10-digit mobile number entered during
            checkout.
          </p>
        </div>
      )}

      {result && (
        <div className="mt-8 bg-white rounded-2xl border border-[#E8E2F0] p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-5 border-b border-[#E8E2F0]">
            <div>
              <p className="text-xs text-[#6F6282]">Order ID</p>
              <p className="font-mono text-lg font-semibold text-[#2E1A47]">{result.orderId}</p>
            </div>
            <div className="sm:text-right">
              <p className="text-xs text-[#6F6282]">Current Status</p>
              <p className="text-sm font-semibold text-[#1C112B]">{result.status}</p>
            </div>
          </div>

          {result.status === 'Cancelled' ? (
            <div className="mt-6 flex items-center gap-3 rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-800">
              <XCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>This order has been cancelled. Contact support if you need help.</span>
            </div>
          ) : (
            <ol className="mt-8 grid grid-cols-1 sm:grid-cols-5 gap-4 sm:gap-2">
              {TRACKING_STAGES.map((stage, idx) => {
                const completed = idx <= activeStage;
                return (
                  <li key={stage.key} className="flex sm:flex-col items-center gap-3 sm:gap-2 sm:text-center">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center border text-xs font-semibold shrink-0 ${
                        completed
                          ? 'bg-[#2E1A47] border-[#2E1A47] text-white'
                          : 'bg-[#FAF8FD] border-[#D9CEE9] text-[#86789A]'
                      }`}
                    >
                      {completed ? <Check className="w-4 h-4" aria-hidden="true" /> : idx + 1}
                    </div>
                    <span
                      className={`text-xs font-medium leading-tight ${
                        completed ? 'text-[#2E1A47]' : 'text-[#86789A]'
                      }`}
                    >
                      {stage.label}
                    </span>
                  </li>
                );
              })}
            </ol>
          )}

          <dl className="mt-8 pt-6 border-t border-[#E8E2F0] grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs text-[#6F6282]">Items</dt>
              <dd className="mt-0.5 font-medium text-[#231932]">{result.itemSummary}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#6F6282]">Total Amount</dt>
              <dd className="mt-0.5 font-semibold text-[#2E1A47] tabular-nums">
                {formatInr(result.totalInr)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#6F6282]">Destination</dt>
              <dd className="mt-0.5 text-[#231932]">
                {result.city}, {result.state}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#6F6282]">Last Updated</dt>
              <dd className="mt-0.5 text-[#231932] tabular-nums">
                {formatDateShort(result.updatedAt)}
              </dd>
            </div>
            {result.courierName && (
              <div>
                <dt className="text-xs text-[#6F6282]">Courier Partner</dt>
                <dd className="mt-0.5 font-medium text-[#231932]">{result.courierName}</dd>
              </div>
            )}
            {result.trackingId && (
              <div>
                <dt className="text-xs text-[#6F6282]">Courier Tracking ID</dt>
                <dd className="mt-0.5 font-mono font-medium text-[#2E1A47]">{result.trackingId}</dd>
              </div>
            )}
          </dl>
        </div>
      )}
    </div>
  );
}
