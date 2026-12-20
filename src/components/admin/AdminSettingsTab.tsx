import { useState, type FormEvent } from 'react';
import {
  deleteReviewAdmin,
  savePrivateSettingsAdmin,
  savePublicSettingsAdmin,
  setReviewApprovedAdmin,
  updateContactMessageStatusAdmin,
} from '../../lib/storeService';
import type {
  ContactMessage,
  PrivateStoreSettings,
  PublicStoreSettings,
  Review,
} from '../../types/store';

interface AdminSettingsTabProps {
  publicSettings: PublicStoreSettings;
  privateSettings: PrivateStoreSettings;
  messages: ContactMessage[];
  reviews: Review[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export function AdminSettingsTab({
  publicSettings,
  privateSettings,
  messages,
  reviews,
  onRefresh,
  onNotify,
}: AdminSettingsTabProps) {
  const [pub, setPub] = useState<PublicStoreSettings>(publicSettings);
  const [priv, setPriv] = useState<PrivateStoreSettings>(privateSettings);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const nextCodEnabled = pub.codEnabled && priv.codArrangementConfirmed;
      await Promise.all([
        savePublicSettingsAdmin({ ...pub, codEnabled: nextCodEnabled }),
        savePrivateSettingsAdmin(priv),
      ]);
      onNotify(
        pub.codEnabled && !priv.codArrangementConfirmed
          ? 'Settings saved. Confirm COD arrangement checkbox to enable COD at checkout.'
          : 'Storefront and fulfilment settings saved',
      );
      await onRefresh();
    } catch {
      onNotify('Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-10">
      <form onSubmit={handleSave} className="space-y-8">
        {/* Supplier & Shipping Honesty Block */}
        <section className="bg-white rounded-2xl border border-[#E8E2F0] p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#1C112B]">
              Supplier &amp; Manual Fulfilment (Meesho)
            </h2>
            <p className="mt-1 text-xs text-[#5C4F6E] leading-relaxed">
              No direct automated Meesho API is connected. Orders are fulfilled manually by
              copying customer shipping details from the Orders tab or exporting CSV. No customer
              details are transmitted externally automatically.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4D3F61] mb-1">
                Primary Supplier Workflow
              </label>
              <input
                type="text"
                value={priv.primarySupplier}
                onChange={(e) => setPriv((p) => ({ ...p, primarySupplier: e.target.value }))}
                className="w-full rounded-lg border border-[#D9CEE9] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4D3F61] mb-1">
                Shipping Partner
              </label>
              <input
                type="text"
                value={priv.shippingPartnerName}
                onChange={(e) => setPriv((p) => ({ ...p, shippingPartnerName: e.target.value }))}
                className="w-full rounded-lg border border-[#D9CEE9] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4D3F61] mb-1">
              Internal Fulfilment Checklist
            </label>
            <textarea
              rows={4}
              value={priv.manualFulfilmentChecklist}
              onChange={(e) =>
                setPriv((p) => ({ ...p, manualFulfilmentChecklist: e.target.value }))
              }
              className="w-full rounded-lg border border-[#D9CEE9] px-3 py-2 text-sm"
            />
          </div>
        </section>

        {/* Payment & Shipping Charges */}
        <section className="bg-white rounded-2xl border border-[#E8E2F0] p-6 space-y-5">
          <h2 className="font-display text-lg font-semibold text-[#1C112B]">
            Payments &amp; Shipping Rules
          </h2>

          <div className="space-y-3 text-sm">
            <label className="flex items-start gap-2.5">
              <input
                type="checkbox"
                checked={priv.codArrangementConfirmed}
                onChange={(e) =>
                  setPriv((p) => ({ ...p, codArrangementConfirmed: e.target.checked }))
                }
                className="mt-1 accent-[#2E1A47]"
              />
              <span className="text-[#231932]">
                I confirm a compatible Cash on Delivery (COD) shipping &amp; collection partner is
                configured.
              </span>
            </label>

            <label className="flex items-start gap-2.5">
              <input
                type="checkbox"
                checked={pub.codEnabled}
                disabled={!priv.codArrangementConfirmed}
                onChange={(e) => setPub((p) => ({ ...p, codEnabled: e.target.checked }))}
                className="mt-1 accent-[#2E1A47]"
              />
              <span className={!priv.codArrangementConfirmed ? 'text-[#86789A]' : 'text-[#231932]'}>
                Enable Cash on Delivery (COD) option at customer checkout
              </span>
            </label>

            <label className="flex items-start gap-2.5">
              <input
                type="checkbox"
                checked={pub.manualConfirmationEnabled}
                onChange={(e) =>
                  setPub((p) => ({ ...p, manualConfirmationEnabled: e.target.checked }))
                }
                className="mt-1 accent-[#2E1A47]"
              />
              <span className="text-[#231932]">
                Allow Manual Confirmation order requests (recommended until online gateway is
                connected)
              </span>
            </label>
          </div>

          <div className="rounded-xl bg-[#FAF8FD] border border-[#E3DAF4] p-4 text-xs text-[#5C4F6E] leading-relaxed">
            <strong className="text-[#2E1A47]">Online Payment Gateway Status:</strong> Not
            connected. To enable real UPI/card payments later, configure server-side credentials
            (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`) as backend
            environment variables and verify signatures on the server.
          </div>

          <div className="rounded-xl bg-[#F2EDF9] border border-[#D9CEE9] p-4 text-xs text-[#2E1A47] leading-relaxed">
            <strong>Shipping Charges:</strong> Free shipping (₹0) is active on all products and
            orders at checkout.
          </div>
        </section>

        {/* Marketing, WhatsApp & Analytics Readiness */}
        <section className="bg-white rounded-2xl border border-[#E8E2F0] p-6 space-y-5">
          <h2 className="font-display text-lg font-semibold text-[#1C112B]">
            Instagram, WhatsApp &amp; Analytics Readiness
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4D3F61] mb-1">
                WhatsApp Support Number (enables button)
              </label>
              <input
                type="tel"
                placeholder="91XXXXXXXXXX"
                value={pub.whatsappNumber}
                onChange={(e) => setPub((p) => ({ ...p, whatsappNumber: e.target.value }))}
                className="w-full rounded-lg border border-[#D9CEE9] px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4D3F61] mb-1">
                Support Email
              </label>
              <input
                type="email"
                value={pub.supportEmail}
                onChange={(e) => setPub((p) => ({ ...p, supportEmail: e.target.value }))}
                className="w-full rounded-lg border border-[#D9CEE9] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4D3F61] mb-1">
                Instagram Handle
              </label>
              <input
                type="text"
                value={pub.instagramHandle}
                onChange={(e) => setPub((p) => ({ ...p, instagramHandle: e.target.value }))}
                className="w-full rounded-lg border border-[#D9CEE9] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4D3F61] mb-1">
                GA4 Measurement ID (placeholder)
              </label>
              <input
                type="text"
                placeholder="G-XXXXXXXXXX"
                value={pub.analyticsGaId}
                onChange={(e) => setPub((p) => ({ ...p, analyticsGaId: e.target.value }))}
                className="w-full rounded-lg border border-[#D9CEE9] px-3 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4D3F61] mb-1">
                Meta Pixel ID (placeholder)
              </label>
              <input
                type="text"
                placeholder="Optional"
                value={pub.metaPixelId}
                onChange={(e) => setPub((p) => ({ ...p, metaPixelId: e.target.value }))}
                className="w-full rounded-lg border border-[#D9CEE9] px-3 py-2 text-sm font-mono"
              />
            </div>
          </div>
        </section>

        <button
          type="submit"
          disabled={saving}
          className="px-7 py-3 rounded-xl bg-[#2E1A47] text-white text-sm font-semibold hover:bg-[#412668] disabled:opacity-60"
        >
          {saving ? 'Saving Settings...' : 'Save All Settings'}
        </button>
      </form>

      {/* Customer Messages */}
      <section className="bg-white rounded-2xl border border-[#E8E2F0] p-6 space-y-4">
        <h2 className="font-display text-lg font-semibold text-[#1C112B]">
          Contact Messages ({messages.length})
        </h2>
        {messages.length === 0 ? (
          <p className="text-sm text-[#5C4F6E]">No support inquiries received yet.</p>
        ) : (
          <div className="divide-y divide-[#EFEAF5]">
            {messages.map((msg) => (
              <div key={msg.id} className="py-4 flex flex-col sm:flex-row justify-between gap-3">
                <div className="text-sm space-y-1">
                  <p className="font-semibold text-[#1C112B]">
                    {msg.name}{' '}
                    <span className="font-normal text-[#6F6282]">· {msg.contact}</span>
                    {msg.orderId && (
                      <span className="font-mono text-xs text-[#412668]"> · {msg.orderId}</span>
                    )}
                  </p>
                  <p className="text-[#4D3F61]">{msg.message}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const next = msg.status === 'Open' ? 'Resolved' : 'Open';
                    await updateContactMessageStatusAdmin(msg.id, next);
                    onNotify(`Message marked ${next}`);
                    await onRefresh();
                  }}
                  className="text-xs font-medium text-[#2E1A47] hover:underline self-start whitespace-nowrap"
                >
                  {msg.status === 'Open' ? 'Mark Resolved' : 'Reopen'}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Reviews Moderation */}
      <section className="bg-white rounded-2xl border border-[#E8E2F0] p-6 space-y-4">
        <h2 className="font-display text-lg font-semibold text-[#1C112B]">
          Review Moderation ({reviews.length})
        </h2>
        {reviews.length === 0 ? (
          <p className="text-sm text-[#5C4F6E]">No customer reviews submitted yet.</p>
        ) : (
          <div className="divide-y divide-[#EFEAF5]">
            {reviews.map((rev) => (
              <div key={rev.id} className="py-4 flex flex-col sm:flex-row justify-between gap-3">
                <div className="text-sm space-y-1">
                  <p className="font-semibold text-[#1C112B]">
                    {rev.authorName} · {rev.rating}/5{' '}
                    <span className="font-normal text-[#6F6282]">
                      · {rev.approved ? 'Published' : 'Pending'}
                    </span>
                  </p>
                  <p className="text-[#4D3F61]">{rev.comment}</p>
                </div>
                <div className="flex gap-3 text-xs font-medium self-start">
                  <button
                    type="button"
                    onClick={async () => {
                      await setReviewApprovedAdmin(rev.id, !rev.approved);
                      onNotify(rev.approved ? 'Review hidden' : 'Review approved & published');
                      await onRefresh();
                    }}
                    className="text-[#2E1A47] hover:underline"
                  >
                    {rev.approved ? 'Hide' : 'Approve'}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteReviewAdmin(rev.id);
                      onNotify('Review deleted');
                      await onRefresh();
                    }}
                    className="text-red-700 hover:underline"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
