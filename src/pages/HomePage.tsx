import { ArrowRight, Headphones, ShieldCheck, ShoppingBag, Sparkles } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { SafeImage } from '../components/SafeImage';
import { useStore } from '../context/StoreContext';
import { STUDIO_IMAGES } from '../data/catalog';
import { formatInr } from '../lib/commerce';

const WHY_ZYVORA = [
  {
    icon: Sparkles,
    title: 'Carefully Selected Products',
    description:
      'Practical everyday essentials chosen for usefulness, clean design, and value for Indian homes.',
  },
  {
    icon: ShoppingBag,
    title: 'Convenient Shopping',
    description:
      'Simple mobile-first browsing, persistent shopping bag, and straightforward checkout without clutter.',
  },
  {
    icon: ShieldCheck,
    title: 'Secure Checkout',
    description:
      'Validated order records, transparent pricing in INR, and honest payment availability before you confirm.',
  },
  {
    icon: Headphones,
    title: 'Customer Support',
    description:
      'Direct order tracking and responsive assistance for questions about sizing, care, or fulfilment updates.',
  },
];

export function HomePage() {
  const { products, publicSettings, navigate } = useStore();
  const featured = products.filter((p) => p.active).slice(0, 6);
  const firstFeatured = featured[0];
  const heroEyebrow = publicSettings.heroEyebrow || 'Discover More. Live Better.';
  const heroHeading = publicSettings.heroHeading || 'Small Discoveries. Big Everyday Convenience.';
  const heroSubheading =
    publicSettings.heroSubheading ||
    'Explore innovative, useful and affordable products selected to make your everyday life better.';
  const heroCtaLabel = publicSettings.heroCtaLabel || 'EXPLORE COLLECTION';
  const heroImageUrl = publicSettings.heroImageUrl || STUDIO_IMAGES.heroBanner;

  return (
    <div>
      {/* Hero Banner */}
      <section className="relative w-full overflow-hidden bg-[#F2EDF9] border-b border-[#E8E2F0]">
        {/* Full-bleed desktop media backdrop */}
        <div className="hidden lg:block absolute inset-y-0 right-0 w-[64%] pointer-events-none">
          <SafeImage
            src={heroImageUrl}
            alt="Minimalist lavender and deep plum display plinths arranged with everyday lifestyle accents"
            loading="eager"
            className="w-full h-full object-cover object-[76%_center]"
          />
          <div className="absolute inset-y-0 left-0 w-44 bg-gradient-to-r from-[#F2EDF9] via-[#F2EDF9]/80 to-transparent" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center min-h-[480px] lg:min-h-[600px]">
            {/* Left Copy Column */}
            <div className="lg:col-span-6 flex flex-col justify-center py-12 sm:py-16 lg:py-20 pr-0 lg:pr-10 relative z-10">
              <p className="text-xs sm:text-sm font-medium tracking-[0.08em] text-[#553586] mb-4">
                {heroEyebrow}
              </p>
              <h1 className="font-display text-[clamp(2.25rem,4.4vw,3.65rem)] font-bold leading-[1.08] tracking-[-0.02em] text-[#1C112B] text-balance">
                {heroHeading}
              </h1>
              <p className="mt-5 text-base sm:text-lg text-[#4D3F61] leading-relaxed max-w-xl">
                {heroSubheading}
              </p>
              <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/shop')}
                  className="px-7 py-3.5 rounded-xl bg-[#2E1A47] text-white text-sm font-semibold tracking-[0.03em] hover:bg-[#412668] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  {heroCtaLabel}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                {firstFeatured && (
                  <button
                    type="button"
                    onClick={() => navigate(`/product/${firstFeatured.slug}`)}
                    className="px-6 py-3.5 rounded-xl border border-[#C8B6E8] bg-white/90 text-[#2E1A47] text-sm font-semibold hover:bg-white transition-colors whitespace-nowrap tabular-nums"
                  >
                    SHOP NOW — {formatInr(firstFeatured.priceInr)}
                  </button>
                )}
              </div>
            </div>

            {/* Mobile / Tablet visual below copy */}
            <div className="lg:hidden -mx-4 sm:-mx-6 overflow-hidden">
              <div className="w-full h-[280px] sm:h-[360px]">
                <SafeImage
                  src={heroImageUrl}
                  alt="Minimalist lavender and deep plum display plinths arranged with everyday lifestyle accents"
                  loading="eager"
                  className="w-full h-full object-cover object-[76%_65%]"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-medium tracking-[0.08em] text-[#553586] mb-2">
              Curated Essentials
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C112B]">
              Featured Products
            </h2>
          </div>
          {featured.length > 0 && (
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="text-sm font-medium text-[#2E1A47] hover:text-[#553586] inline-flex items-center gap-1.5 self-start sm:self-auto"
            >
              View all products
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {featured.length === 0 ? (
          <div className="bg-[#FAF8FD] rounded-2xl border border-[#E8E2F0] px-6 py-14 text-center">
            <div className="w-12 h-12 rounded-full bg-[#F2EDF9] text-[#553586] flex items-center justify-center mx-auto mb-4">
              <ShoppingBag className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="font-display text-xl font-semibold text-[#1C112B]">
              New products arriving soon
            </h3>
            <p className="mt-2 text-sm text-[#5C4F6E] max-w-md mx-auto leading-relaxed">
              Our collection is currently being updated. Check back shortly for newly added everyday
              essentials.
            </p>
          </div>
        ) : (
          <div
            className={`grid grid-cols-1 gap-6 lg:gap-8 ${
              featured.length === 1
                ? 'max-w-md'
                : featured.length === 2
                  ? 'md:grid-cols-2'
                  : 'md:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Why Choose ZYVORA */}
      <section className="bg-[#FAF8FD] border-y border-[#E8E2F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <div className="max-w-2xl mb-12">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C112B]">
              Why Choose ZYVORA?
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-[#5C4F6E] leading-relaxed">
              A calm, dependable shopping experience focused on practical everyday products and
              transparent order handling.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            {WHY_ZYVORA.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="bg-white rounded-2xl border border-[#E8E2F0] p-6 transition-colors hover:border-[#C8B6E8]"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#F2EDF9] flex items-center justify-center text-[#2E1A47] mb-4">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-base font-semibold text-[#1C112B]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-[#5C4F6E] leading-relaxed">{item.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}

