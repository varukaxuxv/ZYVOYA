import { useState } from 'react';
import { calculateEstimatedProfit, formatInr } from '../../lib/commerce';
import { saveProductCostAdmin } from '../../lib/storeService';
import { productCostSchema } from '../../lib/validation';
import type { Product, ProductCost } from '../../types/store';

interface AdminProfitTabProps {
  products: Product[];
  costs: Record<string, ProductCost>;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export function AdminProfitTab({ products, costs, onRefresh, onNotify }: AdminProfitTabProps) {
  const [drafts, setDrafts] = useState<Record<string, ProductCost>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const getCost = (productId: string): ProductCost =>
    drafts[productId] ||
    costs[productId] || {
      productId,
      supplierName: 'Meesho (Manual)',
      supplierUrl: '',
      supplierCostInr: 0,
      shippingCostInr: 0,
      otherCostInr: 0,
      notes: '',
    };

  const updateDraft = (productId: string, patch: Partial<ProductCost>) => {
    const current = getCost(productId);
    setDrafts((prev) => ({
      ...prev,
      [productId]: { ...current, ...patch },
    }));
  };

  const handleSave = async (productId: string) => {
    const data = getCost(productId);
    const parsed = productCostSchema.safeParse({
      supplierName: data.supplierName,
      supplierUrl: data.supplierUrl,
      supplierCostInr: Number(data.supplierCostInr) || 0,
      shippingCostInr: Number(data.shippingCostInr) || 0,
      otherCostInr: Number(data.otherCostInr) || 0,
      notes: data.notes,
    });
    if (!parsed.success) {
      onNotify(parsed.error.issues[0]?.message || 'Check supplier cost fields.');
      return;
    }
    setSavingId(productId);
    try {
      await saveProductCostAdmin({ productId, ...parsed.data });
      onNotify('Private cost & profit profile saved');
      await onRefresh();
    } catch {
      onNotify('Failed to save supplier cost.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-semibold text-[#1C112B]">
          Private Profit Calculator
        </h2>
        <p className="mt-1 text-xs text-[#6F6282]">
          Formula: Selling price − Supplier cost − Shipping expenses − Other expenses = Estimated
          profit. Stored privately inside admin-only records.
        </p>
      </div>

      {products.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E8E2F0] p-10 text-center text-sm text-[#5C4F6E]">
          Initialize or add products first in the Products tab to configure supplier costs.
        </div>
      ) : (
        <div className="space-y-5">
          {products.map((product) => {
            const cost = getCost(product.id);
            const profitPerUnit = calculateEstimatedProfit({
              sellingPriceInr: product.priceInr,
              supplierCostInr: Number(cost.supplierCostInr) || 0,
              shippingCostInr: Number(cost.shippingCostInr) || 0,
              otherCostInr: Number(cost.otherCostInr) || 0,
              quantity: 1,
            });
            return (
              <div
                key={product.id}
                className="bg-white rounded-2xl border border-[#E8E2F0] p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#EFEAF5]">
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#1C112B]">
                      {product.name}
                    </h3>
                    <p className="text-xs text-[#6F6282] tabular-nums">
                      Selling price: {formatInr(product.priceInr)}
                    </p>
                  </div>
                  <div className="sm:text-right">
                    <p className="text-xs text-[#6F6282]">Estimated Profit / Unit</p>
                    <p
                      className={`font-display text-xl font-bold tabular-nums ${
                        profitPerUnit >= 0 ? 'text-[#2E1A47]' : 'text-red-700'
                      }`}
                    >
                      {formatInr(profitPerUnit)}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#4D3F61] mb-1">
                      Supplier
                    </label>
                    <input
                      type="text"
                      value={cost.supplierName}
                      onChange={(e) =>
                        updateDraft(product.id, { supplierName: e.target.value })
                      }
                      className="w-full rounded-lg border border-[#D9CEE9] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#4D3F61] mb-1">
                      Supplier Cost (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={cost.supplierCostInr}
                      onChange={(e) =>
                        updateDraft(product.id, { supplierCostInr: Number(e.target.value) })
                      }
                      className="w-full rounded-lg border border-[#D9CEE9] px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#4D3F61] mb-1">
                      Shipping Exp (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={cost.shippingCostInr}
                      onChange={(e) =>
                        updateDraft(product.id, { shippingCostInr: Number(e.target.value) })
                      }
                      className="w-full rounded-lg border border-[#D9CEE9] px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#4D3F61] mb-1">
                      Other Exp (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={cost.otherCostInr}
                      onChange={(e) =>
                        updateDraft(product.id, { otherCostInr: Number(e.target.value) })
                      }
                      className="w-full rounded-lg border border-[#D9CEE9] px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#4D3F61] mb-1">
                      Supplier URL
                    </label>
                    <input
                      type="url"
                      placeholder="https://..."
                      value={cost.supplierUrl}
                      onChange={(e) =>
                        updateDraft(product.id, { supplierUrl: e.target.value })
                      }
                      className="w-full rounded-lg border border-[#D9CEE9] px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <input
                    type="text"
                    placeholder="Private notes (e.g. packaging cost, ad spend estimate)"
                    value={cost.notes}
                    onChange={(e) => updateDraft(product.id, { notes: e.target.value })}
                    className="flex-1 rounded-lg border border-[#D9CEE9] px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    disabled={savingId === product.id}
                    onClick={() => handleSave(product.id)}
                    className="px-5 py-2 rounded-lg bg-[#2E1A47] text-white text-sm font-medium hover:bg-[#412668] disabled:opacity-60 whitespace-nowrap"
                  >
                    {savingId === product.id ? 'Saving...' : 'Save Costs'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
