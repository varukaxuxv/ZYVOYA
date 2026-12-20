import { useEffect, useMemo, useState } from 'react';
import { Copy, Download, Search, X } from 'lucide-react';
import { ORDER_STATUS_OPTIONS, PAYMENT_STATUS_OPTIONS } from '../../data/catalog';
import {
  formatDateShort,
  formatFullOrderDetails,
  formatInr,
  ordersToCsv,
} from '../../lib/commerce';
import { updateOrderFulfilmentAdmin } from '../../lib/storeService';
import type { Order, OrderStatus, PaymentStatus } from '../../types/store';

interface AdminOrdersTabProps {
  orders: Order[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
  initialOrderId?: string | null;
  onClearInitialOrder?: () => void;
}

export function AdminOrdersTab({
  orders,
  onRefresh,
  onNotify,
  initialOrderId,
  onClearInitialOrder,
}: AdminOrdersTabProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [selected, setSelected] = useState<Order | null>(null);

  const [editStatus, setEditStatus] = useState<OrderStatus>('Pending Confirmation');
  const [editPaymentStatus, setEditPaymentStatus] = useState<PaymentStatus>('Pending');
  const [editCourier, setEditCourier] = useState('');
  const [editTrackingId, setEditTrackingId] = useState('');
  const [editSupplierRef, setEditSupplierRef] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'All' && o.status !== statusFilter) return false;
      if (q) {
        const hay = `${o.orderId} ${o.customerName} ${o.mobile} ${o.city} ${o.itemSummary}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [orders, search, statusFilter]);

  const openOrder = (order: Order) => {
    setSelected(order);
    setEditStatus(order.status);
    setEditPaymentStatus(order.paymentStatus);
    setEditCourier(order.courierName);
    setEditTrackingId(order.trackingId);
    setEditSupplierRef(order.supplierOrderRef);
    setEditNotes(order.adminNotes);
  };

  useEffect(() => {
    if (!initialOrderId) return;
    const match = orders.find((o) => o.orderId === initialOrderId);
    if (match) {
      openOrder(match);
      onClearInitialOrder?.();
    }
  }, [initialOrderId, orders, onClearInitialOrder]);

  const handleSave = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      await updateOrderFulfilmentAdmin(selected, {
        status: editStatus,
        paymentStatus: editPaymentStatus,
        courierName: editCourier,
        trackingId: editTrackingId,
        supplierOrderRef: editSupplierRef,
        adminNotes: editNotes,
      });
      onNotify(`Order ${selected.orderId} updated`);
      await onRefresh();
      setSelected(null);
    } catch {
      onNotify('Failed to update order. Check permissions and try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      await updateOrderFulfilmentAdmin(selected, {
        status: 'Cancelled',
        paymentStatus: editPaymentStatus,
        courierName: editCourier,
        trackingId: editTrackingId,
        supplierOrderRef: editSupplierRef,
        adminNotes: editNotes,
      });
      onNotify(`Order ${selected.orderId} marked Cancelled`);
      await onRefresh();
      setSelected(null);
    } catch {
      onNotify('Could not cancel order.');
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = () => {
    const csv = ordersToCsv(filtered);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zyvora-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(`Exported ${filtered.length} order${filtered.length === 1 ? '' : 's'} to CSV`);
  };

  const copyAddressForSupplier = async (order: Order) => {
    const text = [
      `Name: ${order.customerName}`,
      `Mobile: ${order.mobile}`,
      `Address: ${order.addressLine}, ${order.locality}`,
      `City: ${order.city}`,
      `State: ${order.state}`,
      `PIN Code: ${order.pinCode}`,
      order.deliveryInstructions ? `Note: ${order.deliveryInstructions}` : '',
      `Item: ${order.itemSummary}`,
    ]
      .filter(Boolean)
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      onNotify('Shipping address copied for manual supplier order');
    } catch {
      onNotify('Select and copy address details manually');
    }
  };

  const copyFullSummary = async (order: Order) => {
    try {
      await navigator.clipboard.writeText(formatFullOrderDetails(order));
      onNotify('Full order summary copied to clipboard');
    } catch {
      onNotify('Could not copy order summary automatically');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#7D6E92] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label="Search orders"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID, name, mobile, city..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#D9CEE9] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#553586]"
            />
          </div>
          <select
            aria-label="Filter orders by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-[#D9CEE9] bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#553586]"
          >
            <option value="All">All Statuses</option>
            {ORDER_STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={filtered.length === 0}
          className="px-4 py-2 rounded-lg border border-[#2E1A47] text-[#2E1A47] text-sm font-medium hover:bg-[#F2EDF9] inline-flex items-center justify-center gap-2 disabled:opacity-40 whitespace-nowrap"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          Export CSV
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E8E2F0] p-12 text-center text-sm text-[#5C4F6E]">
          No orders match your current filter. Real customer orders submitted through checkout
          appear here immediately.
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#E8E2F0] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E8E2F0] bg-[#FAF8FD] text-xs font-medium text-[#5C4F6E]">
                  <th className="py-3 px-4 whitespace-nowrap">Order ID</th>
                  <th className="py-3 px-4 whitespace-nowrap">Date</th>
                  <th className="py-3 px-4 whitespace-nowrap">Customer</th>
                  <th className="py-3 px-4 whitespace-nowrap">Item</th>
                  <th className="py-3 px-4 whitespace-nowrap text-right">Total</th>
                  <th className="py-3 px-4 whitespace-nowrap">Payment</th>
                  <th className="py-3 px-4 whitespace-nowrap">Status</th>
                  <th className="py-3 px-4 whitespace-nowrap text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAF5]">
                {filtered.map((order) => (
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
                    <td className="py-3 px-4 max-w-[220px] truncate text-[#4D3F61]">
                      {order.itemSummary}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-[#2E1A47] tabular-nums whitespace-nowrap">
                      {formatInr(order.totalInr)}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#5C4F6E] whitespace-nowrap">
                      {order.paymentStatus}
                    </td>
                    <td className="py-3 px-4 text-xs font-medium text-[#1C112B] whitespace-nowrap">
                      {order.status}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openOrder(order)}
                        className="text-xs font-semibold text-[#412668] hover:underline"
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Order Detail Modal / Drawer */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={`Manage order ${selected.orderId}`}
        >
          <button
            type="button"
            aria-label="Close order details"
            onClick={() => setSelected(null)}
            className="absolute inset-0 bg-[#1C112B]/40 cursor-default"
          />
          <div className="relative z-10 w-full max-w-lg bg-white h-full overflow-y-auto shadow-2xl border-l border-[#E8E2F0] p-6 space-y-6">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E8E2F0]">
              <div>
                <p className="text-xs text-[#6F6282]">Order Details</p>
                <h3 className="font-mono text-lg font-bold text-[#2E1A47]">{selected.orderId}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close drawer"
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[#F2EDF9]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Customer Info + Copy Actions */}
            <div className="bg-[#FAF8FD] rounded-xl border border-[#E3DAF4] p-4 space-y-2.5 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-[#1C112B]">{selected.customerName}</span>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => copyFullSummary(selected)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#2E1A47] hover:underline"
                  >
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    Copy Full Order Summary
                  </button>
                  <button
                    type="button"
                    onClick={() => copyAddressForSupplier(selected)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#412668] hover:underline"
                  >
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    Copy for Meesho
                  </button>
                </div>
              </div>
              <p className="text-[#4D3F61] tabular-nums">Mobile: {selected.mobile}</p>
              {selected.email && <p className="text-[#4D3F61]">Email: {selected.email}</p>}
              <p className="text-[#4D3F61] leading-relaxed">
                {selected.addressLine}, {selected.locality}, {selected.city}, {selected.state} –{' '}
                {selected.pinCode}
              </p>
              {selected.deliveryInstructions && (
                <p className="text-xs text-[#6F6282]">Note: {selected.deliveryInstructions}</p>
              )}
            </div>

            {/* Ordered Items */}
            <div className="text-sm space-y-2">
              <p className="font-semibold text-[#1C112B]">Items</p>
              <p className="text-[#4D3F61]">{selected.itemSummary}</p>
              <p className="text-xs text-[#6F6282] tabular-nums">
                Subtotal: {formatInr(selected.subtotalInr)} · Shipping:{' '}
                {formatInr(selected.shippingInr)} · Total: {formatInr(selected.totalInr)}
              </p>
              <p className="text-xs text-[#6F6282]">Method: {selected.paymentMethodLabel}</p>
            </div>

            {/* Editable Fulfilment Fields */}
            <div className="space-y-4 pt-4 border-t border-[#E8E2F0]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#4D3F61] mb-1">
                    Order Status
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as OrderStatus)}
                    className="w-full rounded-lg border border-[#D9CEE9] bg-white px-3 py-2 text-sm"
                  >
                    {ORDER_STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4D3F61] mb-1">
                    Payment Status
                  </label>
                  <select
                    value={editPaymentStatus}
                    onChange={(e) => setEditPaymentStatus(e.target.value as PaymentStatus)}
                    className="w-full rounded-lg border border-[#D9CEE9] bg-white px-3 py-2 text-sm"
                  >
                    {PAYMENT_STATUS_OPTIONS.map((ps) => (
                      <option key={ps} value={ps}>
                        {ps}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#4D3F61] mb-1">
                    Courier Partner
                  </label>
                  <input
                    type="text"
                    value={editCourier}
                    onChange={(e) => setEditCourier(e.target.value)}
                    placeholder="Delhivery / BlueDart / etc."
                    className="w-full rounded-lg border border-[#D9CEE9] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4D3F61] mb-1">
                    Tracking ID
                  </label>
                  <input
                    type="text"
                    value={editTrackingId}
                    onChange={(e) => setEditTrackingId(e.target.value)}
                    placeholder="AWB / Tracking number"
                    className="w-full rounded-lg border border-[#D9CEE9] px-3 py-2 text-sm font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4D3F61] mb-1">
                  Manual Supplier Order Ref (e.g. Meesho Order ID)
                </label>
                <input
                  type="text"
                  value={editSupplierRef}
                  onChange={(e) => setEditSupplierRef(e.target.value)}
                  className="w-full rounded-lg border border-[#D9CEE9] px-3 py-2 text-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4D3F61] mb-1">
                  Private Admin Notes
                </label>
                <textarea
                  rows={3}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full rounded-lg border border-[#D9CEE9] px-3 py-2 text-sm"
                />
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSave}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-[#2E1A47] text-white text-sm font-semibold hover:bg-[#412668] disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Updates'}
                </button>
                {selected.status !== 'Cancelled' && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleCancelOrder}
                    className="py-2.5 px-4 rounded-xl border border-red-200 text-red-700 text-sm font-medium hover:bg-red-50 disabled:opacity-60"
                  >
                    Cancel Order
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
