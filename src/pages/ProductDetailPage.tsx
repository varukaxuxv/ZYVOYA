import { useEffect, useState, type FormEvent } from 'react';
import {
  Check,
  Minus,
  Plus,
  Share2,
  ShieldCheck,
  Star,
  Truck,
} from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { useStore } from '../context/StoreContext';
import { formatInr, formatVariantLabel, sanitizeWhatsAppLink } from '../lib/commerce';
import { fetchApprovedReviews, submitReview } from '../lib/storeService';
import { reviewSchema } from '../lib/validation';
import type { Review } from '../types/store';

interface ProductDetailPageProps {
  slug: string;
}

export function ProductDetailPage({ slug }: ProductDetailPageProps) {
  const { products, publicSettings, addToCart, navigate, showToast } = useStore();
  const product = products.find((p) => p.slug === slug && p.active);

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewFormOpen, setReviewFormOpen] = useState(false);
  const [revName, setRevName] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [revStatus, setRevStatus] = useState<'idle' | 'submitting' | 'done' | 'error'>('idle');
  const [revError, setRevError] = useState('');

  useEffect(() => {
    setActiveImageIdx(0);
    setQuantity(1);
    const firstVariant =
      product?.variants?.find((v) => v.inStock) ?? product?.variants?.[0];
    setSelectedVariantId(firstVariant?.id ?? '');
    if (product) {
      document.title = `${product.name} (${formatInr(product.priceInr)}) – ZYVORA`;
      fetchApprovedReviews(product.id).then(setReviews);
    }
    return () => {
      document.title = 'ZYVORA – Discover More. Live Better. | Everyday Essentials India';
    };
  }, [product?.id]);

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center">
        <h1 className="font-display text-2xl font-semibold text-[#2E1A47]">Product not found</h1>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="mt-6 px-6 py-2.5 rounded-lg bg-[#2E1A47] text-white text-sm font-medium"
        >
          Back to Shop
        </button>
      </div>
    );
  }

  const variants = product.variants ?? [];
  const selectedVariant =
    variants.length > 0
      ? variants.find((v) => v.id === selectedVariantId) ?? variants[0]
      : undefined;
  const activePriceInr = selectedVariant ? selectedVariant.priceInr : product.priceInr;
  const activeInStock = selectedVariant ? selectedVariant.inStock : product.inStock;
  const activeVariantPayload = selectedVariant
    ? { label: formatVariantLabel(selectedVariant), priceInr: selectedVariant.priceInr }
    : undefined;

  const images = product.images.length > 0 ? product.images : [''];
  const currentImage = images[Math.min(activeImageIdx, images.length - 1)];
  const hasGenuineDiscount =
    product.compareAtPriceInr > 0 && product.compareAtPriceInr > activePriceInr;
  const approvedCount = reviews.length;
  const avgRating =
    approvedCount > 0 ? reviews.reduce((s, r) => s + r.rating, 0) / approvedCount : 0;

  const handleShare = async () => {
    const shareUrl = window.location.href;
    const shareText = `Check out ${product.name} at ${formatInr(activePriceInr)} on ZYVORA`;
    try {
      if (navigator.share) {
        await navigator.share({ title: product.name, text: shareText, url: shareUrl });
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      showToast('Product link copied for WhatsApp or Instagram');
    } catch {
      showToast('Copy the URL from your browser address bar to share');
    }
  };

  const handleBuyNow = () => {
    addToCart(product, quantity, false, activeVariantPayload);
    navigate('/checkout');
  };

  const handleReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setRevError('');
    const parsed = reviewSchema.safeParse({
      authorName: revName,
      rating: revRating,
      comment: revComment,
    });
    if (!parsed.success) {
      setRevError(parsed.error.issues[0]?.message || 'Please check your review details.');
      return;
    }
    setRevStatus('submitting');
    try {
      await submitReview({
        productId: product.id,
        authorName: parsed.data.authorName,
        rating: parsed.data.rating,
        comment: parsed.data.comment,
      });
      setRevStatus('done');
      setRevName('');
      setRevComment('');
      setRevRating(5);
    } catch {
      setRevStatus('error');
      setRevError('Could not submit your review right now. Please try again later.');
    }
  };

  const waHref = publicSettings.whatsappNumber
    ? sanitizeWhatsAppLink(
        publicSettings.whatsappNumber,
        `Hi ZYVORA, I have a question about ${product.name}${selectedVariant ? ` (${formatVariantLabel(selectedVariant)})` : ''} (${formatInr(activePriceInr)}).`,
      )
    : null;

  return (
    <div className="pb-24 md:pb-12">
      {/* Breadcrumb */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-4">
        <nav aria-label="Breadcrumb" className="text-xs text-[#6F6282] flex items-center gap-2">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate('/');
            }}
            className="hover:text-[#2E1A47]"
          >
            Home
          </a>
          <span aria-hidden="true">/</span>
          <a
            href="/shop"
            onClick={(e) => {
              e.preventDefault();
              navigate('/shop');
            }}
            className="hover:text-[#2E1A47]"
          >
            Shop All
          </a>
          <span aria-hidden="true">/</span>
          <span className="text-[#2E1A47] font-medium truncate">{product.name}</span>
        </nav>
      </div>

      {/* Main Split PDP */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 lg:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left: Product Gallery */}
          <div className="lg:col-span-7 lg:sticky lg:top-28">
            <div className="rounded-2xl overflow-hidden bg-[#F5F1FB] border border-[#E8E2F0] aspect-[4/3]">
              <SafeImage
                src={currentImage}
                alt={product.name}
                loading="eager"
                className="w-full h-full object-cover"
              />
            </div>

            {images.length > 1 && (
              <div className="mt-4 grid grid-cols-5 gap-2.5 sm:gap-3" role="tablist" aria-label="Product images">
                {images.map((imgUrl, idx) => {
                  const selected = idx === activeImageIdx;
                  return (
                    <button
                      key={`${imgUrl}-${idx}`}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      aria-label={`View image ${idx + 1} of ${images.length}`}
                      onClick={() => setActiveImageIdx(idx)}
                      className={`rounded-xl overflow-hidden aspect-[4/3] border-2 transition-colors bg-[#F5F1FB] ${
                        selected ? 'border-[#2E1A47]' : 'border-transparent hover:border-[#C8B6E8]'
                      }`}
                    >
                      <SafeImage
                        src={imgUrl}
                        alt={`${product.name} view ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Contiguous Purchase Module */}
          <div className="lg:col-span-5">
            <div className="flex items-center justify-between gap-4">
              <p className="text-xs font-medium tracking-[0.06em] text-[#553586]">
                {product.category}
              </p>
              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C4F6E] hover:text-[#2E1A47] transition-colors"
              >
                <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                Share
              </button>
            </div>

            <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#1C112B] leading-tight">
              {product.name}
            </h1>

            {approvedCount > 0 && (
              <div className="mt-3 flex items-center gap-1.5 text-sm text-[#2E1A47]">
                <Star className="w-4 h-4 fill-[#2E1A47] text-[#2E1A47]" aria-hidden="true" />
                <span className="font-semibold tabular-nums">{avgRating.toFixed(1)}</span>
                <span className="text-[#6F6282] tabular-nums">
                  ({approvedCount} verified customer review{approvedCount === 1 ? '' : 's'})
                </span>
              </div>
            )}

            <div className="mt-5 flex items-baseline gap-3">
              <span
                className="font-display text-3xl font-bold text-[#2E1A47] tabular-nums"
                data-testid="pdp-price"
              >
                {formatInr(activePriceInr)}
              </span>
              {hasGenuineDiscount && (
                <span className="text-lg text-[#86789A] line-through tabular-nums">
                  {formatInr(product.compareAtPriceInr)}
                </span>
              )}
              <span className="text-xs text-[#6F6282]">Inclusive of applicable taxes</span>
            </div>

            <p className="mt-4 text-sm sm:text-base text-[#4D3F61] leading-relaxed">
              {product.description}
            </p>

            {variants.length > 0 && (
              <div className="mt-6">
                <p className="text-xs font-medium text-[#4D3F61] mb-2.5">
                  Select Option
                  {selectedVariant ? `: ${formatVariantLabel(selectedVariant)}` : ''}
                </p>
                <div className="flex flex-wrap gap-2">
                  {variants.map((variant) => {
                    const isSelected = selectedVariant?.id === variant.id;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => setSelectedVariantId(variant.id)}
                        className={`px-3.5 py-2 rounded-xl border text-xs font-medium transition-colors ${
                          isSelected
                            ? 'border-[#2E1A47] bg-[#2E1A47] text-white'
                            : 'border-[#D9CEE9] bg-white text-[#2E1A47] hover:bg-[#F2EDF9]'
                        } ${!variant.inStock ? 'opacity-60' : ''}`}
                      >
                        {formatVariantLabel(variant)} · {formatInr(variant.priceInr)}
                        {!variant.inStock ? ' (Out)' : ''}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Availability & Payment Honesty */}
            <div className="mt-6 py-4 border-y border-[#E8E2F0] space-y-2.5 text-sm">
              <div className="flex items-start gap-2.5 text-[#231932]">
                <Truck className="w-4 h-4 text-[#553586] mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <span className="font-medium">
                    {publicSettings.shippingChargeInr === 0
                      ? 'Free shipping on all orders.'
                      : `Standard shipping: ${formatInr(publicSettings.shippingChargeInr)}${
                          publicSettings.freeShippingThresholdInr > 0
                            ? ` (Free on orders of ${formatInr(publicSettings.freeShippingThresholdInr)} or more)`
                            : ''
                        }.`}
                  </span>
                </div>
              </div>
              <div className="flex items-start gap-2.5 text-[#231932]">
                <ShieldCheck className="w-4 h-4 text-[#553586] mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  {publicSettings.codEnabled ? (
                    <span className="font-medium">Cash on Delivery (COD) available at checkout.</span>
                  ) : (
                    <span className="text-[#5C4F6E]">
                      Cash on Delivery: Not currently active — orders are placed as a manual
                      confirmation request until a COD courier arrangement is enabled.
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Quantity & Actions */}
            <div className="mt-6 space-y-4">
              <div className="flex items-center gap-4">
                <label htmlFor="pdp-qty-value" className="text-sm font-medium text-[#231932]">
                  Quantity
                </label>
                <div className="inline-flex items-center rounded-xl border border-[#D9CEE9] bg-[#FAF8FD]">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="w-10 h-10 flex items-center justify-center text-[#2E1A47] hover:bg-[#EFEAF5] rounded-l-xl transition-colors"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <output
                    id="pdp-qty-value"
                    className="w-10 text-center text-sm font-semibold tabular-nums"
                  >
                    {quantity}
                  </output>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                    aria-label="Increase quantity"
                    className="w-10 h-10 flex items-center justify-center text-[#2E1A47] hover:bg-[#EFEAF5] rounded-r-xl transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <span className="text-xs text-[#6F6282]">
                  {activeInStock ? 'Available to order' : 'Currently out of stock'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={!activeInStock}
                  onClick={() => addToCart(product, quantity, true, activeVariantPayload)}
                  className="w-full py-3.5 px-5 rounded-xl border border-[#2E1A47] bg-white text-[#2E1A47] text-sm font-semibold hover:bg-[#F2EDF9] transition-colors disabled:opacity-50"
                >
                  Add to Cart
                </button>
                <button
                  type="button"
                  disabled={!activeInStock}
                  onClick={handleBuyNow}
                  className="w-full py-3.5 px-5 rounded-xl bg-[#2E1A47] text-white text-sm font-semibold hover:bg-[#412668] transition-colors disabled:opacity-50 tabular-nums"
                >
                  Buy Now — {formatInr(activePriceInr * quantity)}
                </button>
              </div>

              {waHref && (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-center text-xs font-medium text-[#412668] hover:underline pt-1"
                >
                  Have a question before ordering? Chat with us on WhatsApp
                </a>
              )}
            </div>

            {/* Key Features */}
            <div className="mt-8 pt-6 border-t border-[#E8E2F0]">
              <h2 className="font-display text-lg font-semibold text-[#1C112B] mb-3">
                Key Features
              </h2>
              <ul className="space-y-2.5 text-sm text-[#4D3F61]">
                {product.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#553586] mt-0.5 shrink-0" aria-hidden="true" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Product Information & Policies */}
            <div className="mt-8 pt-6 border-t border-[#E8E2F0] space-y-3 text-sm text-[#5C4F6E]">
              <h2 className="font-display text-lg font-semibold text-[#1C112B]">
                Product Information &amp; Policy
              </h2>
              <p>
                Every ZYVORA listing shows confirmed product details and transparent INR pricing
                without exaggerated claims. Please review our{' '}
                <a
                  href="/shipping-policy"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/shipping-policy');
                  }}
                  className="text-[#2E1A47] font-medium underline underline-offset-2"
                >
                  Shipping Policy
                </a>{' '}
                and{' '}
                <a
                  href="/return-policy"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/return-policy');
                  }}
                  className="text-[#2E1A47] font-medium underline underline-offset-2"
                >
                  Return and Refund Policy
                </a>
                .
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Honest Customer Reviews Section */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#1C112B]">
              Customer Reviews
            </h2>
            <p className="mt-1 text-sm text-[#5C4F6E]">
              {approvedCount === 0
                ? 'No verified reviews published yet. Ratings appear only after real customer submissions are approved.'
                : `${approvedCount} published review${approvedCount === 1 ? '' : 's'}`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setReviewFormOpen((v) => !v)}
            className="px-4 py-2 rounded-lg border border-[#D9CEE9] text-sm font-medium text-[#2E1A47] hover:bg-[#F2EDF9] self-start sm:self-auto"
          >
            {reviewFormOpen ? 'Close Form' : 'Write a Review'}
          </button>
        </div>

        {reviewFormOpen && (
          <form
            onSubmit={handleReviewSubmit}
            className="mb-8 bg-[#FAF8FD] rounded-2xl border border-[#E8E2F0] p-6 space-y-4"
          >
            {revStatus === 'done' ? (
              <p className="text-sm font-medium text-[#2E1A47]">
                Thank you. Your review has been submitted for moderation and will appear once
                verified.
              </p>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="review-name"
                      className="block text-xs font-medium text-[#4D3F61] mb-1.5"
                    >
                      Your Name
                    </label>
                    <input
                      id="review-name"
                      type="text"
                      value={revName}
                      onChange={(e) => setRevName(e.target.value)}
                      required
                      maxLength={80}
                      className="w-full rounded-lg border border-[#D9CEE9] bg-white px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#553586]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="review-rating"
                      className="block text-xs font-medium text-[#4D3F61] mb-1.5"
                    >
                      Rating
                    </label>
                    <select
                      id="review-rating"
                      value={revRating}
                      onChange={(e) => setRevRating(Number(e.target.value))}
                      className="w-full rounded-lg border border-[#D9CEE9] bg-white px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#553586]"
                    >
                      <option value={5}>5 — Excellent</option>
                      <option value={4}>4 — Good</option>
                      <option value={3}>3 — Average</option>
                      <option value={2}>2 — Fair</option>
                      <option value={1}>1 — Poor</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="review-comment"
                    className="block text-xs font-medium text-[#4D3F61] mb-1.5"
                  >
                    Your Experience
                  </label>
                  <textarea
                    id="review-comment"
                    rows={3}
                    value={revComment}
                    onChange={(e) => setRevComment(e.target.value)}
                    required
                    maxLength={600}
                    className="w-full rounded-lg border border-[#D9CEE9] bg-white px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#553586]"
                  />
                </div>
                {revError && <p className="text-xs text-red-700 font-medium">{revError}</p>}
                <button
                  type="submit"
                  disabled={revStatus === 'submitting'}
                  className="px-5 py-2.5 rounded-lg bg-[#2E1A47] text-white text-sm font-medium hover:bg-[#412668] disabled:opacity-60"
                >
                  {revStatus === 'submitting' ? 'Submitting...' : 'Submit Review'}
                </button>
              </>
            )}
          </form>
        )}

        {reviews.length > 0 && (
          <div className="space-y-4">
            {reviews.map((rev) => (
              <article
                key={rev.id}
                className="bg-white rounded-xl border border-[#E8E2F0] p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-sm text-[#1C112B]">{rev.authorName}</span>
                  <span className="text-xs text-[#2E1A47] font-semibold tabular-nums">
                    {rev.rating} / 5
                  </span>
                </div>
                <p className="mt-2 text-sm text-[#5C4F6E] leading-relaxed">{rev.comment}</p>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Mobile Sticky Purchase Bar (<= 15% cap ~64px) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur border-t border-[#E8E2F0] px-4 py-2.5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-[#6F6282] truncate">
            {product.name}
            {selectedVariant ? ` · ${selectedVariant.value}` : ''}
          </p>
          <p className="font-display text-lg font-bold text-[#2E1A47] tabular-nums leading-tight">
            {formatInr(activePriceInr * quantity)}
          </p>
        </div>
        <button
          type="button"
          disabled={!activeInStock}
          onClick={handleBuyNow}
          className="px-5 py-2.5 rounded-xl bg-[#2E1A47] text-white text-sm font-semibold whitespace-nowrap shrink-0 hover:bg-[#412668] disabled:opacity-50"
        >
          Buy Now
        </button>
      </div>
    </div>
  );
}
