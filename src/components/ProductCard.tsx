import { Star } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatInr } from '../lib/commerce';
import type { Product } from '../types/store';
import { SafeImage } from './SafeImage';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { navigate, addToCart } = useStore();
  const hasGenuineDiscount =
    product.compareAtPriceInr > 0 && product.compareAtPriceInr > product.priceInr;
  const discountPercent = hasGenuineDiscount
    ? Math.round(((product.compareAtPriceInr - product.priceInr) / product.compareAtPriceInr) * 100)
    : 0;
  const hasReviews = product.ratingCount > 0 && product.ratingAvg > 0;

  return (
    <article className="group flex flex-col bg-white rounded-2xl border border-[#E8E2F0] overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#C8B6E8]">
      <a
        href={`/product/${product.slug}`}
        onClick={(e) => {
          e.preventDefault();
          navigate(`/product/${product.slug}`);
        }}
        className="block aspect-[4/3] bg-[#F5F1FB] overflow-hidden"
      >
        <SafeImage
          src={product.images[0]}
          alt={product.name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </a>

      <div className="flex-1 flex flex-col p-5 sm:p-6">
        <div className="flex items-center gap-2 text-xs text-[#6F6282]">
          <span>{product.category}</span>
          {!product.inStock && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-red-700 font-medium">Out of Stock</span>
            </>
          )}
          {product.inStock && product.isBestSeller && (
            <>
              <span aria-hidden="true">·</span>
              <span>Best Seller</span>
            </>
          )}
        </div>

        <a
          href={`/product/${product.slug}`}
          onClick={(e) => {
            e.preventDefault();
            navigate(`/product/${product.slug}`);
          }}
          className="mt-2 font-display text-lg font-semibold text-[#231932] leading-snug group-hover:text-[#412668] transition-colors"
        >
          {product.name}
        </a>

        <p className="mt-2 text-sm text-[#5C4F6E] line-clamp-2 leading-relaxed">
          {product.shortDescription}
        </p>

        {hasReviews && (
          <div className="mt-3 flex items-center gap-1.5 text-xs text-[#2E1A47]">
            <Star className="w-3.5 h-3.5 fill-[#2E1A47] text-[#2E1A47]" aria-hidden="true" />
            <span className="font-semibold tabular-nums">{product.ratingAvg.toFixed(1)}</span>
            <span className="text-[#6F6282] tabular-nums">
              ({product.ratingCount} review{product.ratingCount === 1 ? '' : 's'})
            </span>
          </div>
        )}

        <div className="mt-auto pt-5">
          <div className="flex items-baseline gap-2.5 mb-4">
            <span className="font-display text-xl font-semibold text-[#2E1A47] tabular-nums">
              {formatInr(product.priceInr)}
            </span>
            {hasGenuineDiscount && (
              <>
                <span className="text-sm text-[#86789A] line-through tabular-nums">
                  {formatInr(product.compareAtPriceInr)}
                </span>
                <span className="text-xs font-medium text-[#412668] tabular-nums">
                  {discountPercent}% off
                </span>
              </>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => navigate(`/product/${product.slug}`)}
              className="py-2.5 px-3 rounded-lg border border-[#D9CEE9] text-sm font-medium text-[#2E1A47] hover:bg-[#F2EDF9] transition-colors whitespace-nowrap"
            >
              View Product
            </button>
            <button
              type="button"
              disabled={!product.inStock}
              onClick={() => addToCart(product, 1, true)}
              className="py-2.5 px-3 rounded-lg bg-[#2E1A47] text-white text-sm font-medium hover:bg-[#412668] transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Add to Cart
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
