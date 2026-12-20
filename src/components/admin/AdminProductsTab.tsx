import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowLeft,
  Copy,
  Eye,
  EyeOff,
  PackageCheck,
  PackageX,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { SafeImage } from '../SafeImage';
import { STUDIO_IMAGE_OPTIONS } from '../../data/catalog';
import { formatInr, isSafeHttpOrAssetUrl, slugify } from '../../lib/commerce';
import {
  deleteProductAdmin,
  initializeDefaultCatalogAdmin,
  saveProductAdmin,
  uploadStoreImageAdmin,
} from '../../lib/storeService';
import { productFormSchema } from '../../lib/validation';
import type { Product, ProductVariant } from '../../types/store';

interface AdminProductsTabProps {
  products: Product[];
  categories?: string[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
  autoOpenNew?: boolean;
  onAutoOpenHandled?: () => void;
}

const DEFAULT_CATEGORIES = ['Everyday Essentials', 'Home & Living', 'Garment Care', 'Travel & Tech'];

const EMPTY_FORM = {
  id: '',
  name: '',
  slug: '',
  category: 'Everyday Essentials',
  shortDescription: '',
  description: '',
  priceInr: 0,
  compareAtPriceInr: 0,
  stockQuantity: 10,
  inStock: true,
  active: true,
  isNewArrival: true,
  isBestSeller: false,
  imageUrls: [] as string[],
  featuresText: '',
  variants: [] as ProductVariant[],
};

export function AdminProductsTab({
  products,
  categories = DEFAULT_CATEGORIES,
  onRefresh,
  onNotify,
  autoOpenNew,
  onAutoOpenHandled,
}: AdminProductsTabProps) {
  const [editing, setEditing] = useState(false);
  const [isNew, setIsNew] = useState(true);
  const [form, setForm] = useState(EMPTY_FORM);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [customCategoryMode, setCustomCategoryMode] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const availableCategories = Array.from(
    new Set([...(categories.length > 0 ? categories : DEFAULT_CATEGORIES), form.category].filter(Boolean)),
  );

  const openNew = () => {
    setForm({
      ...EMPTY_FORM,
      category: categories[0] || DEFAULT_CATEGORIES[0],
    });
    setCustomCategoryMode(false);
    setUploadError('');
    setIsNew(true);
    setError('');
    setEditing(true);
  };

  useEffect(() => {
    if (autoOpenNew) {
      openNew();
      onAutoOpenHandled?.();
    }
  }, [autoOpenNew, onAutoOpenHandled]);

  const openDuplicate = (p: Product) => {
    const baseSlug = slugify(`${p.slug}-copy`);
    const existingIds = new Set(products.map((item) => item.id));
    let candidateSlug = baseSlug;
    let suffix = 2;
    while (existingIds.has(candidateSlug)) {
      candidateSlug = slugify(`${p.slug}-copy-${suffix}`);
      suffix += 1;
    }
    setForm({
      id: '',
      name: `${p.name} (Copy)`,
      slug: candidateSlug,
      category: p.category,
      shortDescription: p.shortDescription,
      description: p.description,
      priceInr: p.priceInr,
      compareAtPriceInr: p.compareAtPriceInr,
      stockQuantity: p.stockQuantity,
      inStock: p.inStock,
      active: false,
      isNewArrival: p.isNewArrival,
      isBestSeller: false,
      imageUrls: p.images.length > 0 ? p.images : [STUDIO_IMAGE_OPTIONS[0].url],
      featuresText: p.features.join('\n'),
      variants: (p.variants ?? []).map((v, idx) => ({ ...v, id: v.id || `var_${idx + 1}` })),
    });
    setCustomCategoryMode(false);
    setUploadError('');
    setIsNew(true);
    setError('');
    setEditing(true);
  };

  const openEdit = (p: Product) => {
    setForm({
      id: p.id,
      name: p.name,
      slug: p.slug,
      category: p.category,
      shortDescription: p.shortDescription,
      description: p.description,
      priceInr: p.priceInr,
      compareAtPriceInr: p.compareAtPriceInr,
      stockQuantity: p.stockQuantity,
      inStock: p.inStock,
      active: p.active,
      isNewArrival: p.isNewArrival,
      isBestSeller: p.isBestSeller,
      imageUrls: p.images.length > 0 ? p.images : [STUDIO_IMAGE_OPTIONS[0].url],
      featuresText: p.features.join('\n'),
      variants: (p.variants ?? []).map((v, idx) => ({ ...v, id: v.id || `var_${idx + 1}` })),
    });
    setCustomCategoryMode(false);
    setUploadError('');
    setIsNew(false);
    setError('');
    setEditing(true);
  };

  const handleQuickToggle = async (p: Product, field: 'active' | 'inStock') => {
    setTogglingId(`${p.id}-${field}`);
    try {
      const updated = {
        ...p,
        active: field === 'active' ? !p.active : p.active,
        inStock: field === 'inStock' ? !p.inStock : p.inStock,
      };
      await saveProductAdmin(
        {
          id: updated.id,
          name: updated.name,
          slug: updated.slug,
          category: updated.category,
          shortDescription: updated.shortDescription,
          description: updated.description,
          priceInr: updated.priceInr,
          compareAtPriceInr: updated.compareAtPriceInr,
          stockQuantity: updated.stockQuantity,
          inStock: updated.inStock,
          active: updated.active,
          isNewArrival: updated.isNewArrival,
          isBestSeller: updated.isBestSeller,
          images: updated.images,
          features: updated.features,
          variants: updated.variants ?? [],
          ratingAvg: updated.ratingAvg,
          ratingCount: updated.ratingCount,
        },
        false,
      );
      if (field === 'active') {
        onNotify(updated.active ? `${p.name} published to storefront` : `${p.name} hidden from storefront`);
      } else {
        onNotify(updated.inStock ? `${p.name} marked In Stock` : `${p.name} marked Out of Stock`);
      }
      await onRefresh();
    } catch {
      onNotify('Could not update product status. Please try again.');
    } finally {
      setTogglingId(null);
    }
  };

  const handleInitDefault = async () => {
    setSeeding(true);
    try {
      await initializeDefaultCatalogAdmin();
      onNotify('Default store settings initialized in Firestore');
      await onRefresh();
    } catch {
      onNotify('Failed to initialize store settings.');
    } finally {
      setSeeding(false);
    }
  };

  const addImageUrl = () => {
    const trimmed = newImageUrl.trim();
    if (!trimmed) return;
    if (!isSafeHttpOrAssetUrl(trimmed)) {
      setError('Image URL must start with https:// or use a built-in studio asset.');
      return;
    }
    if (form.imageUrls.length >= 6) {
      setError('Maximum 6 images per product.');
      return;
    }
    setForm((prev) => ({ ...prev, imageUrls: [...prev.imageUrls, trimmed] }));
    setNewImageUrl('');
    setError('');
  };

  const handleImageFilesSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    setUploadError('');
    const remainingSlots = 6 - form.imageUrls.length;
    if (remainingSlots <= 0) {
      setUploadError('Maximum 6 images per product.');
      e.target.value = '';
      return;
    }
    const filesToUpload = Array.from(fileList).slice(0, remainingSlots);
    setUploadingImages(true);
    const uploadedUrls: string[] = [];
    const errors: string[] = [];
    for (const file of filesToUpload) {
      try {
        const url = await uploadStoreImageAdmin(file, 'products', form.slug || slugify(form.name) || 'product');
        uploadedUrls.push(url);
      } catch (err) {
        errors.push(err instanceof Error ? err.message : `Failed to upload ${file.name}.`);
        break;
      }
    }
    if (uploadedUrls.length > 0) {
      setForm((prev) => ({
        ...prev,
        imageUrls: [...prev.imageUrls, ...uploadedUrls].slice(0, 6),
      }));
      onNotify(
        uploadedUrls.length === 1
          ? '1 product image uploaded'
          : `${uploadedUrls.length} product images uploaded`,
      );
    }
    if (errors.length > 0) {
      setUploadError(errors[0]);
    }
    setUploadingImages(false);
    e.target.value = '';
  };

  const moveImageLeft = (idx: number) => {
    if (idx <= 0) return;
    setForm((prev) => {
      const next = [...prev.imageUrls];
      const temp = next[idx - 1];
      next[idx - 1] = next[idx];
      next[idx] = temp;
      return { ...prev, imageUrls: next };
    });
  };

  const addVariant = () => {
    if (form.variants.length >= 12) {
      setError('Maximum 12 variants per product.');
      return;
    }
    setForm((prev) => ({
      ...prev,
      variants: [
        ...prev.variants,
        {
          id: `var_${Date.now().toString(36)}_${prev.variants.length + 1}`,
          name: 'Option',
          value: '',
          priceInr: prev.priceInr || 0,
          stockQuantity: prev.stockQuantity || 0,
          inStock: true,
        },
      ],
    }));
  };

  const updateVariant = (idx: number, patch: Partial<ProductVariant>) => {
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.map((v, i) => (i === idx ? { ...v, ...patch } : v)),
    }));
  };

  const removeVariant = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.filter((_, i) => i !== idx),
    }));
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const slug = (form.slug || slugify(form.name)).trim();
    const id = isNew ? slug : form.id;
    const parsed = productFormSchema.safeParse({
      name: form.name,
      slug,
      category: form.category,
      shortDescription: form.shortDescription,
      description: form.description,
      priceInr: Number(form.priceInr),
      compareAtPriceInr: Number(form.compareAtPriceInr) || 0,
      stockQuantity: Number(form.stockQuantity) || 0,
      inStock: form.inStock,
      active: form.active,
      isNewArrival: form.isNewArrival,
      isBestSeller: form.isBestSeller,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Check product fields.');
      return;
    }
    setSaving(true);
    try {
      await saveProductAdmin(
        {
          id,
          ...parsed.data,
          images: form.imageUrls.filter((u) => isSafeHttpOrAssetUrl(u)).slice(0, 6),
          features: form.featuresText
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 12),
          variants: form.variants.filter((v) => v.name.trim() && v.value.trim()),
          ratingAvg: 0,
          ratingCount: 0,
        },
        isNew,
      );
      onNotify(isNew ? 'Product added to store' : 'Product updated');
      setEditing(false);
      await onRefresh();
    } catch {
      setError('Could not save product. Ensure your slug is unique and valid.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    try {
      await deleteProductAdmin(id);
      onNotify(`Deleted ${name}`);
      await onRefresh();
    } catch {
      onNotify('Failed to delete product.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#1C112B]">Product Catalog</h2>
          <p className="text-xs text-[#6F6282]">
            Supplier costs and profit figures are kept strictly separate from public listings.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {products.length === 0 && (
            <button
              type="button"
              disabled={seeding}
              onClick={handleInitDefault}
              className="px-4 py-2 rounded-lg border border-[#2E1A47] text-[#2E1A47] text-sm font-medium hover:bg-[#F2EDF9] disabled:opacity-60"
            >
              {seeding ? 'Initializing...' : 'Initialize Store Settings'}
            </button>
          )}
          <button
            type="button"
            onClick={openNew}
            className="px-4 py-2 rounded-lg bg-[#2E1A47] text-white text-sm font-medium hover:bg-[#412668] inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add Product
          </button>
        </div>
      </div>

      {/* 3-Step Quick Guide */}
      <div className="bg-[#FAF8FD] rounded-2xl border border-[#E3DAF4] p-5">
        <p className="text-xs font-semibold tracking-[0.04em] text-[#553586] mb-3">
          How to add a new product
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-[#4D3F61]">
          <div className="flex gap-2.5">
            <span className="font-mono text-xs font-bold text-[#2E1A47] bg-[#F2EDF9] border border-[#D9CEE9] rounded-md w-6 h-6 flex items-center justify-center shrink-0">
              1
            </span>
            <p>
              Click <strong className="text-[#1C112B]">Add Product</strong> (or{' '}
              <strong className="text-[#1C112B]">Duplicate</strong> an existing listing) and enter
              the name, selling price in ₹, stock count, and description.
            </p>
          </div>
          <div className="flex gap-2.5">
            <span className="font-mono text-xs font-bold text-[#2E1A47] bg-[#F2EDF9] border border-[#D9CEE9] rounded-md w-6 h-6 flex items-center justify-center shrink-0">
              2
            </span>
            <p>
              Upload product photos (JPG, PNG, or WEBP up to 5 MB), pick a studio backdrop, or
              paste any <span className="font-mono text-xs text-[#2E1A47]">https://</span> image
              link.
            </p>
          </div>
          <div className="flex gap-2.5">
            <span className="font-mono text-xs font-bold text-[#2E1A47] bg-[#F2EDF9] border border-[#D9CEE9] rounded-md w-6 h-6 flex items-center justify-center shrink-0">
              3
            </span>
            <p>
              Keep <strong className="text-[#1C112B]">Active on storefront</strong> checked and save.
              It publishes immediately to Home, Shop All, New Arrivals, and Best Sellers.
            </p>
          </div>
        </div>
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="bg-white rounded-2xl border border-[#E8E2F0] p-6 space-y-5"
        >
          <h3 className="font-display text-lg font-semibold text-[#1C112B]">
            {isNew ? 'Add New Product' : 'Edit Product'}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4D3F61] mb-1">Product Name</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => {
                  const name = e.target.value;
                  setForm((f) => ({ ...f, name, slug: isNew ? slugify(name) : f.slug }));
                }}
                className="w-full rounded-lg border border-[#D9CEE9] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4D3F61] mb-1">URL Slug</label>
              <input
                type="text"
                required
                disabled={!isNew}
                value={form.slug}
                onChange={(e) => setForm((f) => ({ ...f, slug: slugify(e.target.value) }))}
                className="w-full rounded-lg border border-[#D9CEE9] px-3 py-2 text-sm font-mono disabled:bg-[#FAF8FD]"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-[#4D3F61]">Category</label>
                <button
                  type="button"
                  onClick={() => setCustomCategoryMode((v) => !v)}
                  className="text-[11px] font-medium text-[#412668] hover:underline"
                >
                  {customCategoryMode ? 'Choose from list' : 'Custom category'}
                </button>
              </div>
              {customCategoryMode ? (
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                  placeholder="Enter category name"
                  className="w-full rounded-lg border border-[#D9CEE9] px-3 py-2 text-sm"
                />
              ) : (
                <select
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                  className="w-full rounded-lg border border-[#D9CEE9] bg-white px-3 py-2 text-sm"
                >
                  {availableCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs font-medium text-[#4D3F61] mb-1">Price (₹)</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={form.priceInr}
                  onChange={(e) => setForm((f) => ({ ...f, priceInr: Number(e.target.value) }))}
                  className="w-full rounded-lg border border-[#D9CEE9] px-2.5 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4D3F61] mb-1">MRP (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={form.compareAtPriceInr}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, compareAtPriceInr: Number(e.target.value) }))
                  }
                  className="w-full rounded-lg border border-[#D9CEE9] px-2.5 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4D3F61] mb-1">Stock</label>
                <input
                  type="number"
                  min={0}
                  value={form.stockQuantity}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, stockQuantity: Number(e.target.value) }))
                  }
                  className="w-full rounded-lg border border-[#D9CEE9] px-2.5 py-2 text-sm tabular-nums"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4D3F61] mb-1">
              Short Summary (card)
            </label>
            <input
              type="text"
              required
              value={form.shortDescription}
              onChange={(e) => setForm((f) => ({ ...f, shortDescription: e.target.value }))}
              className="w-full rounded-lg border border-[#D9CEE9] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4D3F61] mb-1">
              Full Description
            </label>
            <textarea
              rows={3}
              required
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="w-full rounded-lg border border-[#D9CEE9] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4D3F61] mb-1">
              Key Features (one per line)
            </label>
            <textarea
              rows={3}
              value={form.featuresText}
              onChange={(e) => setForm((f) => ({ ...f, featuresText: e.target.value }))}
              className="w-full rounded-lg border border-[#D9CEE9] px-3 py-2 text-sm"
            />
          </div>

          {/* Image Manager */}
          <div className="space-y-3">
            <label className="block text-xs font-medium text-[#4D3F61]">
              Product Images (up to 6 — upload JPG/PNG/WEBP, paste HTTPS URLs, or pick studio photos)
            </label>
            <div className="flex flex-wrap gap-2.5">
              {form.imageUrls.map((url, idx) => (
                <div
                  key={`${url}-${idx}`}
                  className="relative w-24 h-20 rounded-lg overflow-hidden border border-[#D9CEE9] group"
                >
                  <SafeImage src={url} alt={`Product image ${idx + 1}`} className="w-full h-full object-cover" />
                  {idx === 0 && (
                    <span className="absolute bottom-0.5 left-0.5 px-1.5 py-0.5 rounded bg-[#2E1A47]/90 text-white text-[10px] font-medium">
                      Cover
                    </span>
                  )}
                  <div className="absolute top-0.5 right-0.5 flex gap-0.5">
                    {idx > 0 && (
                      <button
                        type="button"
                        aria-label="Move image left"
                        onClick={() => moveImageLeft(idx)}
                        className="bg-white/95 rounded p-0.5 text-[#2E1A47] hover:bg-[#F2EDF9]"
                      >
                        <ArrowLeft className="w-3 h-3" />
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label="Remove image"
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          imageUrls: f.imageUrls.filter((_, i) => i !== idx),
                        }))
                      }
                      className="bg-white/95 rounded p-0.5 text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={handleImageFilesSelected}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingImages || form.imageUrls.length >= 6}
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 rounded-lg border border-[#2E1A47] text-sm font-medium text-[#2E1A47] hover:bg-[#F2EDF9] inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Upload className="w-4 h-4" aria-hidden="true" />
                {uploadingImages ? 'Uploading...' : 'Upload Images'}
              </button>
              <input
                type="url"
                value={newImageUrl}
                onChange={(e) => setNewImageUrl(e.target.value)}
                placeholder="https://example.com/product-photo.jpg"
                className="flex-1 min-w-[200px] rounded-lg border border-[#D9CEE9] px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={addImageUrl}
                className="px-4 py-2 rounded-lg border border-[#D9CEE9] text-sm font-medium text-[#2E1A47] hover:bg-[#F2EDF9]"
              >
                Add URL
              </button>
              <select
                aria-label="Add studio image"
                defaultValue=""
                onChange={(e) => {
                  const val = e.target.value;
                  if (val && form.imageUrls.length < 6) {
                    setForm((f) => ({ ...f, imageUrls: [...f.imageUrls, val] }));
                  }
                  e.target.value = '';
                }}
                className="rounded-lg border border-[#D9CEE9] bg-white px-3 py-2 text-sm"
              >
                <option value="">+ Studio photo...</option>
                {STUDIO_IMAGE_OPTIONS.map((opt) => (
                  <option key={opt.url} value={opt.url}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            {uploadError && (
              <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-2.5 leading-relaxed">
                {uploadError}
              </p>
            )}
            <p className="text-xs text-[#6F6282]">
              Uploaded files are stored in Firebase Storage (JPG, PNG, or WEBP under 5 MB each).
              External links must start with <span className="font-mono">https://</span>.
            </p>
          </div>

          {/* Product Variants Editor */}
          <div className="space-y-3 pt-2 border-t border-[#EFEAF5]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-[#4D3F61]">
                  Product Variants (optional — e.g. Colour, Size, Pack)
                </p>
                <p className="text-[11px] text-[#6F6282]">
                  Customers can choose a variant on the product page before adding to cart.
                </p>
              </div>
              <button
                type="button"
                onClick={addVariant}
                disabled={form.variants.length >= 12}
                className="px-3 py-1.5 rounded-lg border border-[#D9CEE9] text-xs font-medium text-[#2E1A47] hover:bg-[#F2EDF9] inline-flex items-center gap-1 disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                Add Variant
              </button>
            </div>
            {form.variants.length > 0 && (
              <div className="space-y-2.5">
                {form.variants.map((v, idx) => (
                  <div
                    key={v.id}
                    className="grid grid-cols-2 sm:grid-cols-12 gap-2 items-center bg-[#FAF8FD] border border-[#E8E2F0] rounded-xl p-3"
                  >
                    <input
                      type="text"
                      maxLength={40}
                      placeholder="Type (e.g. Colour)"
                      value={v.name}
                      onChange={(e) => updateVariant(idx, { name: e.target.value })}
                      className="col-span-1 sm:col-span-3 rounded-lg border border-[#D9CEE9] bg-white px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      maxLength={60}
                      placeholder="Value (e.g. Lavender)"
                      value={v.value}
                      onChange={(e) => updateVariant(idx, { value: e.target.value })}
                      className="col-span-1 sm:col-span-3 rounded-lg border border-[#D9CEE9] bg-white px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="number"
                      min={0}
                      aria-label="Variant price in INR"
                      placeholder="Price ₹"
                      value={v.priceInr}
                      onChange={(e) => updateVariant(idx, { priceInr: Number(e.target.value) })}
                      className="col-span-1 sm:col-span-2 rounded-lg border border-[#D9CEE9] bg-white px-2.5 py-1.5 text-xs tabular-nums"
                    />
                    <input
                      type="number"
                      min={0}
                      aria-label="Variant stock quantity"
                      placeholder="Stock"
                      value={v.stockQuantity}
                      onChange={(e) => updateVariant(idx, { stockQuantity: Number(e.target.value) })}
                      className="col-span-1 sm:col-span-1 rounded-lg border border-[#D9CEE9] bg-white px-2 py-1.5 text-xs tabular-nums"
                    />
                    <label className="col-span-1 sm:col-span-2 inline-flex items-center gap-1.5 text-xs text-[#231932]">
                      <input
                        type="checkbox"
                        checked={v.inStock}
                        onChange={(e) => updateVariant(idx, { inStock: e.target.checked })}
                        className="accent-[#2E1A47]"
                      />
                      In stock
                    </label>
                    <div className="col-span-1 sm:col-span-1 flex justify-end">
                      <button
                        type="button"
                        aria-label="Remove variant"
                        onClick={() => removeVariant(idx)}
                        className="text-red-700 hover:bg-red-50 rounded p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-5 text-sm text-[#231932]">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
                className="accent-[#2E1A47]"
              />
              Active on storefront
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.inStock}
                onChange={(e) => setForm((f) => ({ ...f, inStock: e.target.checked }))}
                className="accent-[#2E1A47]"
              />
              In stock
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isNewArrival}
                onChange={(e) => setForm((f) => ({ ...f, isNewArrival: e.target.checked }))}
                className="accent-[#2E1A47]"
              />
              New Arrival
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isBestSeller}
                onChange={(e) => setForm((f) => ({ ...f, isBestSeller: e.target.checked }))}
                className="accent-[#2E1A47]"
              />
              Best Seller
            </label>
          </div>

          {error && <p className="text-xs text-red-700 font-medium">{error}</p>}

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-[#2E1A47] text-white text-sm font-semibold hover:bg-[#412668] disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Product'}
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="px-6 py-2.5 rounded-xl border border-[#D9CEE9] text-sm font-medium text-[#2E1A47]"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {products.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {products.map((p) => (
            <div
              key={p.id}
              className="bg-white rounded-2xl border border-[#E8E2F0] p-4 flex gap-4 items-center"
            >
              <div className="w-24 h-20 rounded-xl overflow-hidden bg-[#F2EDF9] shrink-0">
                <SafeImage src={p.images[0]} alt={p.name} className="w-full h-full object-cover" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-display font-semibold text-[#1C112B] truncate">{p.name}</p>
                <p className="text-xs text-[#6F6282] mt-0.5 tabular-nums">
                  {formatInr(p.priceInr)} · Stock: {p.stockQuantity}
                  {p.variants && p.variants.length > 0 ? ` · ${p.variants.length} variant${p.variants.length === 1 ? '' : 's'}` : ''}{' '}
                  ·{' '}
                  <span className={p.active ? 'text-[#2E1A47] font-medium' : 'text-[#8C7D9F]'}>
                    {p.active ? 'Published' : 'Hidden'}
                  </span>{' '}
                  ·{' '}
                  <span className={p.inStock ? 'text-[#2E1A47] font-medium' : 'text-amber-800'}>
                    {p.inStock ? 'In Stock' : 'Out of Stock'}
                  </span>
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-xs font-medium">
                  <button
                    type="button"
                    onClick={() => openEdit(p)}
                    className="text-[#2E1A47] hover:underline"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => openDuplicate(p)}
                    className="inline-flex items-center gap-1 text-[#412668] hover:underline"
                  >
                    <Copy className="w-3 h-3" aria-hidden="true" />
                    Duplicate
                  </button>
                  <button
                    type="button"
                    disabled={togglingId === `${p.id}-active`}
                    onClick={() => handleQuickToggle(p, 'active')}
                    className="inline-flex items-center gap-1 text-[#5C4F6E] hover:text-[#2E1A47] disabled:opacity-50"
                  >
                    {p.active ? (
                      <>
                        <EyeOff className="w-3 h-3" aria-hidden="true" />
                        Hide
                      </>
                    ) : (
                      <>
                        <Eye className="w-3 h-3" aria-hidden="true" />
                        Publish
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={togglingId === `${p.id}-inStock`}
                    onClick={() => handleQuickToggle(p, 'inStock')}
                    className="inline-flex items-center gap-1 text-[#5C4F6E] hover:text-[#2E1A47] disabled:opacity-50"
                  >
                    {p.inStock ? (
                      <>
                        <PackageX className="w-3 h-3" aria-hidden="true" />
                        Mark Out of Stock
                      </>
                    ) : (
                      <>
                        <PackageCheck className="w-3 h-3" aria-hidden="true" />
                        Mark In Stock
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(p.id, p.name)}
                    className="text-red-700 hover:underline"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
