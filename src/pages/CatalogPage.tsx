import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';

interface CatalogPageProps {
  mode: 'all' | 'new' | 'best';
}

const MODE_COPY = {
  all: {
    eyebrow: 'ZYVORA Collection',
    title: 'Shop All Products',
    subtitle: 'Useful, compact, and affordable everyday products curated for Indian customers.',
  },
  new: {
    eyebrow: 'Fresh Finds',
    title: 'New Arrivals',
    subtitle: 'Recently added everyday discoveries selected for convenience and value.',
  },
  best: {
    eyebrow: 'Customer Favourites',
    title: 'Best Sellers',
    subtitle: 'Highlighted essentials from our current collection.',
  },
};

export function CatalogPage({ mode }: CatalogPageProps) {
  const { products, searchQuery, setSearchQuery } = useStore();
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const copy = MODE_COPY[mode];

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    products.forEach((p) => {
      if (p.active) set.add(p.category);
    });
    return Array.from(set);
  }, [products]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (!p.active) return false;
      if (mode === 'new' && !p.isNewArrival) return false;
      if (mode === 'best' && !p.isBestSeller) return false;
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (q) {
        const hay = `${p.name} ${p.category} ${p.shortDescription} ${p.description}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [products, mode, selectedCategory, searchQuery]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="max-w-2xl">
        <p className="text-xs font-medium tracking-[0.08em] text-[#553586] mb-2">{copy.eyebrow}</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#1C112B]">{copy.title}</h1>
        <p className="mt-3 text-sm sm:text-base text-[#5C4F6E] leading-relaxed">{copy.subtitle}</p>
      </div>

      {/* Filter Toolbar */}
      <div className="mt-8 pb-6 border-b border-[#E8E2F0] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Product categories">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#2E1A47] text-white'
                    : 'bg-[#F2EDF9] text-[#4D3F61] hover:bg-[#E3DAF4] hover:text-[#2E1A47]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Search
            className="w-4 h-4 text-[#7D6E92] absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <label htmlFor="catalog-search" className="sr-only">
            Filter products by keyword
          </label>
          <input
            id="catalog-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search products..."
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-[#D9CEE9] bg-white text-sm text-[#231932] placeholder:text-[#86789A] focus:outline-none focus:ring-2 focus:ring-[#553586]"
          />
        </div>
      </div>

      <p className="mt-5 text-xs text-[#6F6282] tabular-nums">
        Showing {filtered.length} product{filtered.length === 1 ? '' : 's'}
      </p>

      {filtered.length === 0 ? (
        <div className="mt-8 bg-[#FAF8FD] rounded-2xl border border-[#E8E2F0] p-12 text-center">
          <h2 className="font-display text-lg font-semibold text-[#2E1A47]">
            {products.length === 0 ? 'No products published yet' : 'No matching products'}
          </h2>
          <p className="mt-2 text-sm text-[#5C4F6E]">
            {products.length === 0
              ? 'New everyday essentials are on the way. Check back soon.'
              : 'Try clearing your search filter or switching back to All categories.'}
          </p>
          {products.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setSearchQuery('');
              }}
              className="mt-5 px-5 py-2.5 rounded-lg bg-[#2E1A47] text-white text-sm font-medium hover:bg-[#412668] transition-colors"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
