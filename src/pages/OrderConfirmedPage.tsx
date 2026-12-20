import { CheckCircle2, Copy, MessageCircle, PackageSearch } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatInr, sanitizeWhatsAppLink } from '../lib/commerce';

interface OrderConfirmedPageProps {
  orderId: string;
}

export function OrderConfirmedPage({ orderId }: OrderConfirmedPageProps) {
  const { lastOrder, publicSettings, navigate, showToast } = useStore();
  const snapshot = lastOrder && lastOrder.orderId === orderId ? lastOrder : null;

  const waHref =
    snapshot && publicSettings.whatsappNumber
      ? sanitizeWhatsAppLink(
          publicSettings.whatsappNumber,
          `Hi ZYVORA, I just placed order ${snapshot.orderId} for ${formatInr(snapshot.totalInr)}. Please confirm fulfilment.`,
        )
      : null;

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(orderId);
      showToast('Order ID copied');
    } catch {
      showToast('Copy your Order ID from above');
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
      <div className="bg-white rounded-2xl border border-[#E8E2F0] p-6 sm:p-10">
        <div className="flex items-center gap-3 text-[#2E1A47]">
          <CheckCircle2 className="w-8 h-8 shrink-0" aria-hidden="true" />
          <div>
            <p className="text-xs font-medium tracking-[0.06em] text-[#553586]">
              {snapshot?.status || 'Order Submitted'}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1C112B]">
              Thank you for your order
            </h1>
          </div>
        </div>

        <p className="mt-4 text-sm text-[#5C4F6E] leading-relaxed">
          All of your order and delivery details have been sent directly to the ZYVORA store
          website dashboard. Save your Order ID below to check status updates anytime with your
          registered mobile number.
        </p>

        <div className="mt-6 rounded-xl bg-[#FAF8FD] border border-[#E3DAF4] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs text-[#6F6282]">Unique Order ID</p>
            <p
              className="mt-0.5 font-mono text-lg font-semibold text-[#2E1A47] tabular-nums"
              data-testid="confirmed-order-id"
            >
              {orderId}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyId}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D9CEE9] bg-white text-xs font-medium text-[#2E1A47] hover:bg-[#F2EDF9] self-start sm:self-auto"
          >
            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
            Copy ID
          </button>
        </div>

        {snapshot && (
          <>
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6 border-t border-[#E8E2F0] text-sm">
              <div>
                <h2 className="font-display text-sm font-semibold text-[#1C112B] mb-2">
                  Delivery Information
                </h2>
                <p className="text-[#231932] font-medium">{snapshot.customerName}</p>
                <p className="text-[#5C4F6E] mt-1 leading-relaxed">
                  {snapshot.addressLine}, {snapshot.locality}
                  <br />
                  {snapshot.city}, {snapshot.state} – {snapshot.pinCode}
                </p>
                <p className="text-[#5C4F6E] mt-1 tabular-nums">Mobile: {snapshot.mobile}</p>
                {snapshot.email && <p className="text-[#5C4F6E]">{snapshot.email}</p>}
              </div>

              <div>
                <h2 className="font-display text-sm font-semibold text-[#1C112B] mb-2">
                  Order Status &amp; Payment
                </h2>
                <p className="text-[#231932]">
                  Status: <span className="font-semibold text-[#2E1A47]">{snapshot.status}</span>
                </p>
                <p className="text-[#5C4F6E] mt-1">Method: {snapshot.paymentMethodLabel}</p>
                <p className="text-[#5C4F6E] mt-1">Payment: {snapshot.paymentStatus}</p>
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-[#E8E2F0]">
              <h2 className="font-display text-sm font-semibold text-[#1C112B] mb-3">
                Order Summary
              </h2>
              <ul className="space-y-2 text-sm">
                {snapshot.items.map((item) => (
                  <li key={item.productId} className="flex justify-between gap-4">
                    <span className="text-[#4D3F61]">
                      {item.name} × {item.quantity}
                    </span>
                    <span className="tabular-nums font-medium text-[#231932]">
                      {formatInr(item.priceInr * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>
              <dl className="mt-4 pt-4 border-t border-[#EFEAF5] space-y-1.5 text-sm">
                <div className="flex justify-between text-[#5C4F6E]">
                  <dt>Subtotal</dt>
                  <dd className="tabular-nums">{formatInr(snapshot.subtotalInr)}</dd>
                </div>
                <div className="flex justify-between text-[#5C4F6E]">
                  <dt>Shipping</dt>
                  <dd className="tabular-nums">
                    {snapshot.shippingInr === 0 ? 'Free' : formatInr(snapshot.shippingInr)}
                  </dd>
                </div>
                <div className="flex justify-between text-base font-bold text-[#2E1A47] pt-2">
                  <dt>Total</dt>
                  <dd className="tabular-nums">{formatInr(snapshot.totalInr)}</dd>
                </div>
              </dl>
            </div>
          </>
        )}

        <div className="mt-8 pt-6 border-t border-[#E8E2F0] flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={() => navigate('/track-order')}
            className="px-6 py-3 rounded-xl bg-[#2E1A47] text-white text-sm font-semibold hover:bg-[#412668] inline-flex items-center justify-center gap-2"
          >
            <PackageSearch className="w-4 h-4" aria-hidden="true" />
            Track My Order
          </button>
          {waHref && (
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="px-6 py-3 rounded-xl border border-[#2E1A47] text-[#2E1A47] text-sm font-semibold hover:bg-[#F2EDF9] inline-flex items-center justify-center gap-2"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              Confirm on WhatsApp
            </a>
          )}
          <button
            type="button"
            onClick={() => navigate('/')}
            className="px-6 py-3 rounded-xl border border-[#D9CEE9] text-[#2E1A47] text-sm font-medium hover:bg-[#FAF8FD]"
          >
            Continue Shopping
          </button>
        </div>
      </div>
    </div>
  );
}
