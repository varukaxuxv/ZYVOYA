import { useEffect } from 'react';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { calculateCartTotals, formatInr } from '../lib/commerce';
import { SafeImage } from './SafeImage';

export function CartDrawer() {
  const {
    cart,
    cartOpen,
    setCartOpen,
    updateCartQuantity,
    removeFromCart,
    publicSettings,
    navigate,
  } = useStore();

  const totals = calculateCartTotals(cart, publicSettings);

  useEffect(() => {
    if (!cartOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCartOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cartOpen, setCartOpen]);

  if (!cartOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping cart">
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close shopping cart"
        onClick={() => setCartOpen(false)}
        className="absolute inset-0 bg-[#1C112B]/40 backdrop-blur-[2px] cursor-default"
      />

      {/* Drawer Panel */}
      <div className="relative z-10 w-full max-w-md bg-white h-full flex flex-col shadow-2xl border-l border-[#E8E2F0]">
        <div className="px-6 py-4 border-b border-[#E8E2F0] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#2E1A47]" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-[#2E1A47]">
              Your Bag ({totals.totalQuantity})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close bag"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#5C4F6E] hover:bg-[#F2EDF9] hover:text-[#2E1A47] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-14 h-14 rounded-full bg-[#F2EDF9] flex items-center justify-center text-[#553586] mb-4">
                <ShoppingBag className="w-6 h-6" aria-hidden="true" />
              </div>
              <p className="font-display text-lg font-semibold text-[#2E1A47]">
                Your bag is empty
              </p>
              <p className="mt-1.5 text-sm text-[#5C4F6E] max-w-xs">
                Explore useful, innovative, and affordable everyday essentials from ZYVORA.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('/shop');
                }}
                className="mt-6 px-6 py-2.5 rounded-lg bg-[#2E1A47] text-white text-sm font-medium hover:bg-[#412668] transition-colors"
              >
                Explore Collection
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#EFEAF5]">
              {cart.map((item) => {
                const lineKey = item.variantLabel
                  ? `${item.productId}::${item.variantLabel}`
                  : item.productId;
                return (
                  <li key={lineKey} className="py-4 first:pt-0 flex gap-4">
                    <div className="w-20 h-20 rounded-xl overflow-hidden bg-[#F2EDF9] shrink-0 border border-[#E8E2F0]">
                      <SafeImage
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <a
                            href={`/product/${item.slug}`}
                            onClick={(e) => {
                              e.preventDefault();
                              navigate(`/product/${item.slug}`);
                            }}
                            className="text-sm font-semibold text-[#231932] hover:text-[#412668] leading-snug line-clamp-2"
                          >
                            {item.name}
                          </a>
                          {item.variantLabel && (
                            <p className="text-xs text-[#6F6282] mt-0.5">{item.variantLabel}</p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.productId, item.variantLabel)}
                          aria-label={`Remove ${item.name}`}
                          className="p-1 text-[#7D6E92] hover:text-red-700 transition-colors shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="mt-1 text-sm font-medium text-[#2E1A47] tabular-nums">
                        {formatInr(item.priceInr)}
                      </p>
                      <div className="mt-3 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-lg border border-[#D9CEE9] bg-[#FAF8FD]">
                          <button
                            type="button"
                            onClick={() =>
                              updateCartQuantity(item.productId, item.quantity - 1, item.variantLabel)
                            }
                            aria-label={`Decrease quantity of ${item.name}`}
                            className="w-8 h-8 flex items-center justify-center text-[#2E1A47] hover:bg-[#EFEAF5] rounded-l-lg transition-colors"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-8 text-center text-xs font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateCartQuantity(item.productId, item.quantity + 1, item.variantLabel)
                            }
                            aria-label={`Increase quantity of ${item.name}`}
                            className="w-8 h-8 flex items-center justify-center text-[#2E1A47] hover:bg-[#EFEAF5] rounded-r-lg transition-colors"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <span className="text-sm font-semibold text-[#231932] tabular-nums">
                          {formatInr(item.priceInr * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Summary & Actions */}
        {cart.length > 0 && (
          <div className="border-t border-[#E8E2F0] bg-[#FAF8FD] px-6 py-5 space-y-4">
            {totals.amountForFreeShipping > 0 && (
              <p className="text-xs text-[#412668] font-medium">
                Add {formatInr(totals.amountForFreeShipping)} more for free shipping.
              </p>
            )}
            {totals.qualifiesForFreeShipping && (
              <p className="text-xs text-[#2E1A47] font-medium">
                Your order qualifies for free shipping.
              </p>
            )}

            <dl className="space-y-2 text-sm">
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
              <div className="pt-2 border-t border-[#E3DAF4] flex justify-between text-base font-semibold text-[#2E1A47]">
                <dt>Total Payable</dt>
                <dd className="tabular-nums" data-testid="cart-total">
                  {formatInr(totals.totalInr)}
                </dd>
              </div>
            </dl>

            <div className="grid grid-cols-1 gap-2.5">
              <button
                type="button"
                onClick={() => navigate('/checkout')}
                className="w-full py-3 px-4 rounded-xl bg-[#2E1A47] text-white text-sm font-semibold hover:bg-[#412668] transition-colors"
              >
                Proceed to Checkout
              </button>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="w-full py-2.5 px-4 rounded-xl border border-[#D9CEE9] bg-white text-[#2E1A47] text-sm font-medium hover:bg-[#F2EDF9] transition-colors"
              >
                Continue Shopping
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
