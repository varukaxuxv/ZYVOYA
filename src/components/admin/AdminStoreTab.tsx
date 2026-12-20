import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ImagePlus, Plus, Trash2, Upload } from 'lucide-react';
import { SafeImage } from '../SafeImage';
import { STUDIO_IMAGES } from '../../data/catalog';
import { formatInr, isSafeHttpOrAssetUrl } from '../../lib/commerce';
import {
  saveProductAdmin,
  savePublicSettingsAdmin,
  uploadStoreImageAdmin,
} from '../../lib/storeService';
import type { Order, Product, PublicStoreSettings } from '../../types/store';

interface AdminStoreTabProps {
  publicSettings: PublicStoreSettings;
  products: Product[];
  orders: Order[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export function AdminStoreTab({
  publicSettings,
  products,
  orders,
  onRefresh,
  onNotify,
}: AdminStoreTabProps) {
  const [announcementText, setAnnouncementText] = useState(
    publicSettings.announcementText ??
      'Welcome to ZYVORA | Discover products that make everyday life easier!',
  );
  const [heroEyebrow, setHeroEyebrow] = useState(
    publicSettings.heroEyebrow ?? 'Discover More. Live Better.',
  );
  const [heroHeading, setHeroHeading] = useState(
    publicSettings.heroHeading ?? 'Small Discoveries. Big Everyday Convenience.',
  );
  const [heroSubheading, setHeroSubheading] = useState(
    publicSettings.heroSubheading ??
      'Explore innovative, useful and affordable products selected to make your everyday life better.',
  );
  const [heroCtaLabel, setHeroCtaLabel] = useState(
    publicSettings.heroCtaLabel ?? 'EXPLORE COLLECTION',
  );
  const [heroImageUrl, setHeroImageUrl] = useState(
    publicSettings.heroImageUrl ?? STUDIO_IMAGES.heroBanner,
  );
  const [categories, setCategories] = useState<string[]>(
    publicSettings.categories && publicSettings.categories.length > 0
      ? publicSettings.categories
      : ['Everyday Essentials', 'Home & Living', 'Garment Care', 'Travel & Tech'],
  );
  const [newCategory, setNewCategory] = useState('');
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [bannerUploadError, setBannerUploadError] = useState('');
  const [savingStore, setSavingStore] = useState(false);

  const [priceDrafts, setPriceDrafts] = useState<
    Record<string, { priceInr: number; compareAtPriceInr: number; shortDescription: string }>
  >({});
  const [savingProductId, setSavingProductId] = useState<string | null>(null);

  const bannerFileRef = useRef<HTMLInputElement | null>(null);

  const activeOrders = orders.filter((o) => o.status !== 'Cancelled');
  const totalSales = activeOrders.reduce((s, o) => s + o.totalInr, 0);
  const publishedCount = products.filter((p) => p.active).length;
  const hiddenCount = products.length - publishedCount;
  const lowStockCount = products.filter((p) => p.stockQuantity <= 5).length;

  const handleAddCategory = () => {
    const trimmed = newCategory.trim();
    if (!trimmed) return;
    if (categories.length >= 20) {
      onNotify('Maximum 20 categories allowed.');
      return;
    }
    if (categories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      onNotify('That category already exists.');
      return;
    }
    setCategories((prev) => [...prev, trimmed.slice(0, 60)]);
    setNewCategory('');
  };

  const handleBannerUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBannerUploadError('');
    setUploadingBanner(true);
    try {
      const url = await uploadStoreImageAdmin(file, 'banners', 'hero');
      setHeroImageUrl(url);
      onNotify('Banner image uploaded. Click Save Store Changes to publish.');
    } catch (err) {
      setBannerUploadError(err instanceof Error ? err.message : 'Failed to upload banner image.');
    } finally {
      setUploadingBanner(false);
      e.target.value = '';
    }
  };

  const handleSaveStore = async (e: FormEvent) => {
    e.preventDefault();
    const cleanedHeroUrl = heroImageUrl.trim();
    if (cleanedHeroUrl && !isSafeHttpOrAssetUrl(cleanedHeroUrl)) {
      onNotify('Banner image URL must start with https:// or use a built-in backdrop.');
      return;
    }
    setSavingStore(true);
    try {
      await savePublicSettingsAdmin({
        ...publicSettings,
        announcementText: announcementText.trim().slice(0, 160),
        heroEyebrow: heroEyebrow.trim().slice(0, 80),
        heroHeading: heroHeading.trim().slice(0, 120),
        heroSubheading: heroSubheading.trim().slice(0, 280),
        heroCtaLabel: heroCtaLabel.trim().slice(0, 40),
        heroImageUrl: cleanedHeroUrl || STUDIO_IMAGES.heroBanner,
        categories,
      });
      onNotify('Homepage banner and categories saved');
      await onRefresh();
    } catch {
      onNotify('Could not save store changes. Check your connection and sign-in status.');
    } finally {
      setSavingStore(false);
    }
  };

  const getProductDraft = (p: Product) =>
    priceDrafts[p.id] ?? {
      priceInr: p.priceInr,
      compareAtPriceInr: p.compareAtPriceInr,
      shortDescription: p.shortDescription,
    };

  const handleQuickProductSave = async (p: Product) => {
    const draft = getProductDraft(p);
    if (draft.shortDescription.trim().length < 4) {
      onNotify('Short description must be at least 4 characters.');
      return;
    }
    setSavingProductId(p.id);
    try {
      await saveProductAdmin(
        {
          ...p,
          priceInr: Math.max(0, Number(draft.priceInr) || 0),
          compareAtPriceInr: Math.max(0, Number(draft.compareAtPriceInr) || 0),
          shortDescription: draft.shortDescription.trim().slice(0, 280),
        },
        false,
      );
      onNotify(`Updated ${p.name}`);
      await onRefresh();
    } catch {
      onNotify('Could not update product pricing/description.');
    } finally {
      setSavingProductId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Basic Sales & Catalog Statistics */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Active Sales', value: formatInr(totalSales) },
          { label: 'Total Orders', value: orders.length },
          { label: 'Published Products', value: publishedCount },
          { label: 'Unpublished Products', value: hiddenCount },
          { label: 'Low Stock (≤ 5)', value: lowStockCount },
        ].map((stat) => (
          <div key={stat.label} className="bg-white rounded-2xl border border-[#E8E2F0] p-4">
            <p className="text-xs text-[#6F6282]">{stat.label}</p>
            <p className="mt-1.5 font-display text-2xl font-bold text-[#2E1A47] tabular-nums">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Homepage Banner & Categories Form */}
      <form onSubmit={handleSaveStore} className="space-y-6">
        <section className="bg-white rounded-2xl border border-[#E8E2F0] p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#1C112B]">
              Homepage Banner &amp; Announcement Bar
            </h2>
            <p className="text-xs text-[#6F6282] mt-0.5">
              Changes published here update the live ZYVORA storefront immediately.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#4D3F61] mb-1">
                  Top Announcement Bar
                </label>
                <input
                  type="text"
                  maxLength={160}
                  value={announcementText}
                  onChange={(e) => setAnnouncementText(e.target.value)}
                  className="w-full rounded-lg border border-[#D9CEE9] px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#4D3F61] mb-1">
                    Banner Tagline
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    value={heroEyebrow}
                    onChange={(e) => setHeroEyebrow(e.target.value)}
                    className="w-full rounded-lg border border-[#D9CEE9] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4D3F61] mb-1">
                    Button Label
                  </label>
                  <input
                    type="text"
                    maxLength={40}
                    value={heroCtaLabel}
                    onChange={(e) => setHeroCtaLabel(e.target.value)}
                    className="w-full rounded-lg border border-[#D9CEE9] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4D3F61] mb-1">
                  Main Banner Heading
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={heroHeading}
                  onChange={(e) => setHeroHeading(e.target.value)}
                  className="w-full rounded-lg border border-[#D9CEE9] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4D3F61] mb-1">
                  Banner Subheading
                </label>
                <textarea
                  rows={2}
                  maxLength={280}
                  value={heroSubheading}
                  onChange={(e) => setHeroSubheading(e.target.value)}
                  className="w-full rounded-lg border border-[#D9CEE9] px-3 py-2 text-sm"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-[#4D3F61]">
                  Banner Image (Upload or HTTPS URL)
                </label>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={heroImageUrl}
                    onChange={(e) => setHeroImageUrl(e.target.value)}
                    placeholder="https://example.com/banner.jpg"
                    className="flex-1 min-w-[200px] rounded-lg border border-[#D9CEE9] px-3 py-2 text-sm"
                  />
                  <input
                    ref={bannerFileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleBannerUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingBanner}
                    onClick={() => bannerFileRef.current?.click()}
                    className="px-4 py-2 rounded-lg border border-[#2E1A47] text-[#2E1A47] text-sm font-medium hover:bg-[#F2EDF9] inline-flex items-center gap-1.5 disabled:opacity-60"
                  >
                    <Upload className="w-4 h-4" aria-hidden="true" />
                    {uploadingBanner ? 'Uploading...' : 'Upload Image'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeroImageUrl(STUDIO_IMAGES.heroBanner)}
                    className="px-3 py-2 rounded-lg border border-[#D9CEE9] text-xs font-medium text-[#5C4F6E] hover:text-[#2E1A47]"
                  >
                    Reset Default
                  </button>
                </div>
                {bannerUploadError && (
                  <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-2.5 leading-relaxed">
                    {bannerUploadError}
                  </p>
                )}
              </div>
            </div>

            {/* Live Banner Preview */}
            <div className="lg:col-span-5">
              <p className="text-xs font-medium text-[#4D3F61] mb-2">Live Preview</p>
              <div className="rounded-xl overflow-hidden border border-[#E8E2F0] bg-[#F2EDF9]">
                <div className="aspect-[16/9] relative">
                  {heroImageUrl ? (
                    <SafeImage
                      src={heroImageUrl}
                      alt="Homepage banner preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#7D6E92]">
                      <ImagePlus className="w-6 h-6" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-r from-[#F2EDF9]/95 via-[#F2EDF9]/70 to-transparent p-4 flex flex-col justify-center">
                    <p className="text-[10px] font-medium text-[#553586]">{heroEyebrow}</p>
                    <p className="font-display text-sm font-bold text-[#1C112B] leading-tight mt-0.5 max-w-[65%]">
                      {heroHeading}
                    </p>
                    <span className="mt-2 inline-block self-start px-2.5 py-1 rounded-md bg-[#2E1A47] text-white text-[10px] font-semibold">
                      {heroCtaLabel || 'EXPLORE'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Category Manager */}
        <section className="bg-white rounded-2xl border border-[#E8E2F0] p-6 space-y-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#1C112B]">Manage Categories</h2>
            <p className="text-xs text-[#6F6282] mt-0.5">
              Categories appear as choices when creating products and filtering the catalog.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <span
                key={cat}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F2EDF9] border border-[#D9CEE9] text-sm text-[#2E1A47]"
              >
                {cat}
                <button
                  type="button"
                  aria-label={`Remove ${cat}`}
                  onClick={() => setCategories((prev) => prev.filter((item) => item !== cat))}
                  className="text-[#7D6E92] hover:text-red-700"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 max-w-md">
            <input
              type="text"
              maxLength={60}
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddCategory();
                }
              }}
              placeholder="New category name..."
              className="flex-1 rounded-lg border border-[#D9CEE9] px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={handleAddCategory}
              className="px-4 py-2 rounded-lg border border-[#2E1A47] text-[#2E1A47] text-sm font-medium hover:bg-[#F2EDF9] inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add
            </button>
          </div>
        </section>

        <button
          type="submit"
          disabled={savingStore}
          className="px-7 py-3 rounded-xl bg-[#2E1A47] text-white text-sm font-semibold hover:bg-[#412668] disabled:opacity-60"
        >
          {savingStore ? 'Saving Store Changes...' : 'Save Store Changes'}
        </button>
      </form>

      {/* Quick Product Price & Description Editor */}
      <section className="bg-white rounded-2xl border border-[#E8E2F0] p-6 space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#1C112B]">
            Quick Price &amp; Description Editor
          </h2>
          <p className="text-xs text-[#6F6282] mt-0.5">
            Update selling prices, MRP, and card descriptions directly without opening each form.
          </p>
        </div>

        {products.length === 0 ? (
          <p className="text-sm text-[#5C4F6E]">
            No products added yet. Create your first listing from the <strong>Products</strong> tab.
          </p>
        ) : (
          <div className="divide-y divide-[#EFEAF5]">
            {products.map((p) => {
              const draft = getProductDraft(p);
              return (
                <div key={p.id} className="py-4 grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
                  <div className="lg:col-span-3">
                    <p className="font-medium text-sm text-[#1C112B] truncate">{p.name}</p>
                    <p className="text-xs text-[#6F6282]">
                      {p.category} · {p.active ? 'Published' : 'Hidden'}
                    </p>
                  </div>
                  <div className="lg:col-span-2">
                    <label className="block text-[11px] text-[#6F6282] mb-1">Price (₹)</label>
                    <input
                      type="number"
                      min={0}
                      value={draft.priceInr}
                      onChange={(e) =>
                        setPriceDrafts((prev) => ({
                          ...prev,
                          [p.id]: { ...draft, priceInr: Number(e.target.value) },
                        }))
                      }
                      className="w-full rounded-lg border border-[#D9CEE9] px-2.5 py-1.5 text-sm tabular-nums"
                    />
                  </div>
                  <div className="lg:col-span-2">
                    <label className="block text-[11px] text-[#6F6282] mb-1">MRP (₹)</label>
                    <input
                      type="number"
                      min={0}
                      value={draft.compareAtPriceInr}
                      onChange={(e) =>
                        setPriceDrafts((prev) => ({
                          ...prev,
                          [p.id]: { ...draft, compareAtPriceInr: Number(e.target.value) },
                        }))
                      }
                      className="w-full rounded-lg border border-[#D9CEE9] px-2.5 py-1.5 text-sm tabular-nums"
                    />
                  </div>
                  <div className="lg:col-span-3">
                    <label className="block text-[11px] text-[#6F6282] mb-1">
                      Short Description
                    </label>
                    <input
                      type="text"
                      maxLength={280}
                      value={draft.shortDescription}
                      onChange={(e) =>
                        setPriceDrafts((prev) => ({
                          ...prev,
                          [p.id]: { ...draft, shortDescription: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-[#D9CEE9] px-2.5 py-1.5 text-sm"
                    />
                  </div>
                  <div className="lg:col-span-2 flex justify-end">
                    <button
                      type="button"
                      disabled={savingProductId === p.id}
                      onClick={() => handleQuickProductSave(p)}
                      className="w-full lg:w-auto px-4 py-1.5 rounded-lg bg-[#2E1A47] text-white text-xs font-semibold hover:bg-[#412668] disabled:opacity-60"
                    >
                      {savingProductId === p.id ? 'Saving...' : 'Save'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
