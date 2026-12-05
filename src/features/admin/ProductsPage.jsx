import { useState } from 'react';
import { ImagePlus, Plus, Star, Trash2 } from 'lucide-react';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import {
  EmptyState,
  ErrorState,
  FeedbackBanner,
  LoadingState,
  NoResultsState,
} from '../../components/DataState';
import { CheckboxInput, SelectInput, TextArea, TextInput } from '../../components/FormFields';
import { Modal } from '../../components/Modal';
import { Pagination } from '../../components/Pagination';
import { useAsyncQuery } from '../../hooks/useAsyncQuery';
import { formatMoney, minorUnitsToMajorInput, parseMajorToMinorUnits } from '../../lib/money';
import {
  addProductImage,
  listCategories,
  listProducts,
  removeProductImage,
  saveProduct,
  saveVariant,
  setPrimaryProductImage,
  updateImageSortOrder,
  updateProductStatus,
} from '../../services/catalogueService';
import { deleteMediaFile, getPublicMediaUrl, uploadMediaFile } from '../../services/storageService';
import { getErrorMessage, zodErrorsToMap } from '../../utils/formatters';
import {
  productSchema,
  slugify,
  SUPPORTED_VOLUMES_ML,
  variantSchema,
} from '../../utils/validation';

const EMPTY_PRODUCT = {
  name: '',
  slug: '',
  category_id: '',
  subtitle: '',
  description: '',
  fragrance_family: '',
  concentration: '',
  top_notes: '',
  heart_notes: '',
  base_notes: '',
  ingredients: '',
  usage_notes: '',
  seo_title: '',
  seo_description: '',
  status: 'draft',
  is_featured: false,
};

const EMPTY_VARIANT = {
  volume_ml: 50,
  sku: '',
  barcode: '',
  price_major: '',
  mrp_major: '',
  is_active: true,
};

const STATUS_TONE = {
  active: 'success',
  draft: 'warning',
  archived: 'neutral',
};

export function ProductsPage() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const { data, loading, error, reload } = useAsyncQuery(
    () => listProducts({ search, status: statusFilter, page, pageSize }),
    [search, statusFilter, page],
  );
  const { data: categories } = useAsyncQuery(listCategories, []);

  const [feedback, setFeedback] = useState({ tone: 'success', message: '' });

  // Product modal state
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState(null);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);
  const [productErrors, setProductErrors] = useState({});
  const [savingProduct, setSavingProduct] = useState(false);

  // Variant modal state
  const [variantTargetProduct, setVariantTargetProduct] = useState(null);
  const [editingVariantId, setEditingVariantId] = useState(null);
  const [variantForm, setVariantForm] = useState(EMPTY_VARIANT);
  const [variantErrors, setVariantErrors] = useState({});
  const [savingVariant, setSavingVariant] = useState(false);

  // Gallery modal state
  const [galleryProduct, setGalleryProduct] = useState(null);
  const [altText, setAltText] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);

  // Status confirmation dialog
  const [statusConfirm, setStatusConfirm] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const openCreateProduct = () => {
    setEditingProductId(null);
    setProductForm(EMPTY_PRODUCT);
    setProductErrors({});
    setProductModalOpen(true);
  };

  const openEditProduct = (product) => {
    setEditingProductId(product.id);
    setProductForm({
      name: product.name,
      slug: product.slug,
      category_id: product.category_id || '',
      subtitle: product.subtitle || '',
      description: product.description || '',
      fragrance_family: product.fragrance_family || '',
      concentration: product.concentration || '',
      top_notes: product.top_notes || '',
      heart_notes: product.heart_notes || '',
      base_notes: product.base_notes || '',
      ingredients: product.ingredients || '',
      usage_notes: product.usage_notes || '',
      seo_title: product.seo_title || '',
      seo_description: product.seo_description || '',
      status: product.status || 'draft',
      is_featured: Boolean(product.is_featured),
    });
    setProductErrors({});
    setProductModalOpen(true);
  };

  const handleProductSubmit = async (event) => {
    event.preventDefault();
    setProductErrors({});
    const parsed = productSchema.safeParse({
      ...productForm,
      category_id: productForm.category_id || null,
    });
    if (!parsed.success) {
      setProductErrors(zodErrorsToMap(parsed.error));
      return;
    }

    setSavingProduct(true);
    try {
      await saveProduct(editingProductId, parsed.data);
      setProductModalOpen(false);
      setFeedback({
        tone: 'success',
        message: editingProductId ? 'Product updated.' : 'Product created.',
      });
      reload();
    } catch (err) {
      setProductErrors({ _form: getErrorMessage(err) });
    } finally {
      setSavingProduct(false);
    }
  };

  const openVariantModal = (product, variant = null) => {
    setVariantTargetProduct(product);
    setEditingVariantId(variant?.id ?? null);
    setVariantForm(
      variant
        ? {
            volume_ml: variant.volume_ml,
            sku: variant.sku,
            barcode: variant.barcode || '',
            price_major: minorUnitsToMajorInput(variant.price_minor),
            mrp_major:
              variant.mrp_minor !== null && variant.mrp_minor !== undefined
                ? minorUnitsToMajorInput(variant.mrp_minor)
                : '',
            is_active: Boolean(variant.is_active),
          }
        : EMPTY_VARIANT,
    );
    setVariantErrors({});
  };

  const handleVariantSubmit = async (event) => {
    event.preventDefault();
    setVariantErrors({});
    const parsed = variantSchema.safeParse(variantForm);
    if (!parsed.success) {
      setVariantErrors(zodErrorsToMap(parsed.error));
      return;
    }

    const priceMinor = parseMajorToMinorUnits(parsed.data.price_major);
    const mrpMinor = parsed.data.mrp_major ? parseMajorToMinorUnits(parsed.data.mrp_major) : null;

    setSavingVariant(true);
    try {
      await saveVariant(variantTargetProduct.id, editingVariantId, {
        volume_ml: parsed.data.volume_ml,
        sku: parsed.data.sku,
        barcode: parsed.data.barcode,
        price_minor: priceMinor,
        mrp_minor: mrpMinor,
        is_active: parsed.data.is_active,
      });
      setVariantTargetProduct(null);
      setFeedback({
        tone: 'success',
        message: editingVariantId ? 'Variant updated.' : 'Variant created.',
      });
      reload();
    } catch (err) {
      setVariantErrors({ _form: getErrorMessage(err) });
    } finally {
      setSavingVariant(false);
    }
  };

  const handleImageUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file || !galleryProduct) return;
    setUploadingImage(true);
    try {
      const storagePath = await uploadMediaFile({
        bucket: 'product-media',
        folder: `products/${galleryProduct.id}`,
        file,
      });
      const existingCount = (galleryProduct.product_images ?? []).length;
      const inserted = await addProductImage({
        productId: galleryProduct.id,
        storagePath,
        altText: altText.trim() || `${galleryProduct.name} bottle`,
        isPrimary: existingCount === 0,
        sortOrder: existingCount,
      });
      setGalleryProduct((prev) => ({
        ...prev,
        product_images: [...(prev.product_images ?? []), inserted],
      }));
      setAltText('');
      setFeedback({ tone: 'success', message: 'Product image uploaded.' });
      reload();
    } catch (err) {
      setFeedback({ tone: 'error', message: getErrorMessage(err) });
    } finally {
      setUploadingImage(false);
      event.target.value = '';
    }
  };

  const handleSetPrimary = async (image) => {
    try {
      await setPrimaryProductImage(image.id);
      setGalleryProduct((prev) => ({
        ...prev,
        product_images: (prev.product_images ?? []).map((img) => ({
          ...img,
          is_primary: img.id === image.id,
        })),
      }));
      reload();
    } catch (err) {
      setFeedback({ tone: 'error', message: getErrorMessage(err) });
    }
  };

  const handleSortChange = async (image, nextOrder) => {
    try {
      await updateImageSortOrder(image.id, Number(nextOrder) || 0);
      setGalleryProduct((prev) => ({
        ...prev,
        product_images: (prev.product_images ?? []).map((img) =>
          img.id === image.id ? { ...img, sort_order: Number(nextOrder) || 0 } : img,
        ),
      }));
      reload();
    } catch (err) {
      setFeedback({ tone: 'error', message: getErrorMessage(err) });
    }
  };

  const handleDeleteImage = async (image) => {
    try {
      await removeProductImage(image.id);
      await deleteMediaFile('product-media', image.storage_path).catch(() => {});
      setGalleryProduct((prev) => ({
        ...prev,
        product_images: (prev.product_images ?? []).filter((img) => img.id !== image.id),
      }));
      reload();
    } catch (err) {
      setFeedback({ tone: 'error', message: getErrorMessage(err) });
    }
  };

  const confirmStatusChange = async () => {
    if (!statusConfirm) return;
    setUpdatingStatus(true);
    try {
      await updateProductStatus(statusConfirm.id, statusConfirm.nextStatus, statusConfirm.name);
      setFeedback({
        tone: 'success',
        message: `Updated "${statusConfirm.name}" to ${statusConfirm.nextStatus}.`,
      });
      setStatusConfirm(null);
      reload();
    } catch (err) {
      setFeedback({ tone: 'error', message: getErrorMessage(err) });
    } finally {
      setUpdatingStatus(false);
    }
  };

  if (loading) return <LoadingState label="Loading products and variants..." />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const items = data?.items ?? [];
  const totalCount = data?.totalCount ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-burgundy">Products &amp; Variants</h1>
          <p className="text-sm text-muted-text">
            Manage ROSÉVIA fragrances, 30 ml / 50 ml / 100 ml variants, and product image galleries.
          </p>
        </div>
        <Button onClick={openCreateProduct}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          New product
        </Button>
      </div>

      <FeedbackBanner
        tone={feedback.tone}
        message={feedback.message}
        onDismiss={() => setFeedback({ tone: 'success', message: '' })}
      />

      <div className="flex flex-wrap gap-4 items-end">
        <div className="w-full sm:w-72">
          <TextInput
            label="Search products"
            placeholder="Name, slug, or fragrance family..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="w-full sm:w-48">
          <SelectInput
            label="Status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All statuses</option>
            <option value="draft">Draft</option>
            <option value="active">Active</option>
            <option value="archived">Archived</option>
          </SelectInput>
        </div>
      </div>

      {items.length === 0 && !search && statusFilter === 'all' ? (
        <EmptyState
          title="No products created yet"
          description="Create your first verified ROSÉVIA fragrance record when product names, notes, SKUs, and prices are finalized."
          action={<Button onClick={openCreateProduct}>Create product</Button>}
        />
      ) : items.length === 0 ? (
        <NoResultsState
          onReset={() => {
            setSearch('');
            setStatusFilter('all');
            setPage(1);
          }}
        />
      ) : (
        <div className="space-y-4">
          {items.map((product) => {
            const variants = [...(product.product_variants ?? [])].sort(
              (a, b) => a.volume_ml - b.volume_ml,
            );
            const images = [...(product.product_images ?? [])].sort(
              (a, b) => a.sort_order - b.sort_order,
            );
            const primaryImg = images.find((i) => i.is_primary) || images[0];
            const thumbUrl = primaryImg
              ? getPublicMediaUrl('product-media', primaryImg.storage_path)
              : null;

            return (
              <article
                key={product.id}
                className="bg-soft-cream border border-hairline-border p-5 space-y-4 rounded-[4px]"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    {thumbUrl ? (
                      <img
                        src={thumbUrl}
                        alt={primaryImg.alt_text || product.name}
                        className="w-16 h-20 object-cover border border-hairline-border bg-white shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-20 border border-hairline-border bg-warm-ivory flex items-center justify-center text-[11px] text-muted-text shrink-0">
                        No image
                      </div>
                    )}
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-2xl text-dark-brown">{product.name}</h2>
                        <Badge tone={STATUS_TONE[product.status] || 'neutral'}>
                          {product.status}
                        </Badge>
                        {product.is_featured ? <Badge tone="burgundy">Featured</Badge> : null}
                      </div>
                      <p className="text-xs text-muted-text">
                        Slug: <code>{product.slug}</code> · Category:{' '}
                        {product.category?.name || 'Unassigned'}
                        {product.fragrance_family ? ` · ${product.fragrance_family}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button variant="secondary" onClick={() => openEditProduct(product)}>
                      Edit details
                    </Button>
                    <Button variant="secondary" onClick={() => setGalleryProduct(product)}>
                      <ImagePlus className="w-4 h-4" aria-hidden="true" />
                      Images ({images.length})
                    </Button>
                    <Button variant="secondary" onClick={() => openVariantModal(product)}>
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      Add size
                    </Button>
                    {product.status !== 'active' ? (
                      <Button
                        variant="ghost"
                        onClick={() =>
                          setStatusConfirm({
                            id: product.id,
                            name: product.name,
                            nextStatus: 'active',
                          })
                        }
                      >
                        Publish
                      </Button>
                    ) : (
                      <Button
                        variant="ghost"
                        onClick={() =>
                          setStatusConfirm({
                            id: product.id,
                            name: product.name,
                            nextStatus: 'archived',
                          })
                        }
                      >
                        Archive
                      </Button>
                    )}
                  </div>
                </div>

                {variants.length === 0 ? (
                  <p className="text-xs text-muted-text border-t border-hairline-border pt-3">
                    No size variants configured yet (supported: 30 ml, 50 ml, 100 ml).
                  </p>
                ) : (
                  <div className="border-t border-hairline-border pt-3 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="text-muted-text uppercase tracking-wider">
                        <tr>
                          <th className="py-1.5 pr-4">Size</th>
                          <th className="py-1.5 pr-4">SKU</th>
                          <th className="py-1.5 pr-4">Selling Price</th>
                          <th className="py-1.5 pr-4">MRP</th>
                          <th className="py-1.5 pr-4">Stock</th>
                          <th className="py-1.5 pr-4">State</th>
                          <th className="py-1.5 text-right">Edit</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-hairline-border">
                        {variants.map((v) => {
                          const balance = v.inventory_balances?.[0] ?? v.inventory_balances;
                          return (
                            <tr key={v.id}>
                              <td className="py-2 pr-4 font-semibold">{v.volume_ml} ml</td>
                              <td className="py-2 pr-4 font-mono">{v.sku}</td>
                              <td className="py-2 pr-4">{formatMoney(v.price_minor)}</td>
                              <td className="py-2 pr-4">
                                {v.mrp_minor !== null && v.mrp_minor !== undefined
                                  ? formatMoney(v.mrp_minor)
                                  : '—'}
                              </td>
                              <td className="py-2 pr-4">
                                {balance ? balance.stock_on_hand : 0} units
                              </td>
                              <td className="py-2 pr-4">
                                <Badge tone={v.is_active ? 'success' : 'neutral'}>
                                  {v.is_active ? 'Active' : 'Disabled'}
                                </Badge>
                              </td>
                              <td className="py-2 text-right">
                                <button
                                  type="button"
                                  onClick={() => openVariantModal(product, v)}
                                  className="text-burgundy underline font-semibold cursor-pointer"
                                >
                                  Edit variant
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </article>
            );
          })}

          <Pagination
            page={page}
            pageSize={pageSize}
            totalCount={totalCount}
            onPageChange={setPage}
          />
        </div>
      )}

      {/* Product Create / Edit Modal */}
      <Modal
        open={productModalOpen}
        title={editingProductId ? 'Edit Product' : 'Create Product'}
        onClose={() => setProductModalOpen(false)}
      >
        <form onSubmit={handleProductSubmit} noValidate className="space-y-4">
          <FeedbackBanner tone="error" message={productErrors._form} />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <TextInput
              label="Product name"
              required
              value={productForm.name}
              onChange={(e) => {
                const name = e.target.value;
                setProductForm((prev) => ({
                  ...prev,
                  name,
                  slug: editingProductId ? prev.slug : slugify(name),
                }));
              }}
              error={productErrors.name}
            />
            <TextInput
              label="Slug"
              required
              value={productForm.slug}
              onChange={(e) => setProductForm({ ...productForm, slug: slugify(e.target.value) })}
              error={productErrors.slug}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <SelectInput
              label="Category"
              value={productForm.category_id}
              onChange={(e) => setProductForm({ ...productForm, category_id: e.target.value })}
            >
              <option value="">Unassigned</option>
              {(categories ?? []).map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </SelectInput>

            <SelectInput
              label="Status"
              value={productForm.status}
              onChange={(e) => setProductForm({ ...productForm, status: e.target.value })}
            >
              <option value="draft">Draft</option>
              <option value="active">Active</option>
              <option value="archived">Archived</option>
            </SelectInput>
          </div>

          <TextInput
            label="Subtitle / short descriptor"
            value={productForm.subtitle}
            onChange={(e) => setProductForm({ ...productForm, subtitle: e.target.value })}
          />

          <TextArea
            label="Description"
            rows={3}
            value={productForm.description}
            onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <TextInput
              label="Fragrance family (only if confirmed)"
              value={productForm.fragrance_family}
              onChange={(e) => setProductForm({ ...productForm, fragrance_family: e.target.value })}
            />
            <TextInput
              label="Concentration (only if confirmed)"
              value={productForm.concentration}
              onChange={(e) => setProductForm({ ...productForm, concentration: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <TextInput
              label="Top notes"
              value={productForm.top_notes}
              onChange={(e) => setProductForm({ ...productForm, top_notes: e.target.value })}
            />
            <TextInput
              label="Heart notes"
              value={productForm.heart_notes}
              onChange={(e) => setProductForm({ ...productForm, heart_notes: e.target.value })}
            />
            <TextInput
              label="Base notes"
              value={productForm.base_notes}
              onChange={(e) => setProductForm({ ...productForm, base_notes: e.target.value })}
            />
          </div>

          <TextArea
            label="Ingredients & usage guidance"
            rows={2}
            value={productForm.ingredients}
            onChange={(e) => setProductForm({ ...productForm, ingredients: e.target.value })}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <TextInput
              label="SEO title"
              value={productForm.seo_title}
              onChange={(e) => setProductForm({ ...productForm, seo_title: e.target.value })}
            />
            <TextInput
              label="SEO description"
              value={productForm.seo_description}
              onChange={(e) => setProductForm({ ...productForm, seo_description: e.target.value })}
            />
          </div>

          <CheckboxInput
            label="Feature on editorial selection"
            checked={productForm.is_featured}
            onChange={(e) => setProductForm({ ...productForm, is_featured: e.target.checked })}
          />

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setProductModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={savingProduct}>
              Save product
            </Button>
          </div>
        </form>
      </Modal>

      {/* Variant Modal */}
      <Modal
        open={Boolean(variantTargetProduct)}
        title={
          editingVariantId
            ? `Edit Variant — ${variantTargetProduct?.name}`
            : `Add Variant — ${variantTargetProduct?.name}`
        }
        onClose={() => setVariantTargetProduct(null)}
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleVariantSubmit} noValidate className="space-y-4">
          <FeedbackBanner tone="error" message={variantErrors._form} />

          <SelectInput
            label="Bottle size (ml)"
            value={variantForm.volume_ml}
            onChange={(e) => setVariantForm({ ...variantForm, volume_ml: Number(e.target.value) })}
            error={variantErrors.volume_ml}
            disabled={Boolean(editingVariantId)}
          >
            {SUPPORTED_VOLUMES_ML.map((ml) => (
              <option key={ml} value={ml}>
                {ml} ml
              </option>
            ))}
          </SelectInput>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <TextInput
              label="SKU"
              required
              value={variantForm.sku}
              onChange={(e) =>
                setVariantForm({ ...variantForm, sku: e.target.value.toUpperCase() })
              }
              error={variantErrors.sku}
            />
            <TextInput
              label="Barcode (optional)"
              value={variantForm.barcode}
              onChange={(e) => setVariantForm({ ...variantForm, barcode: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <TextInput
              label="Selling price (proposed INR)"
              required
              placeholder="e.g. 2499.00"
              value={variantForm.price_major}
              onChange={(e) => setVariantForm({ ...variantForm, price_major: e.target.value })}
              error={variantErrors.price_major}
            />
            <TextInput
              label="MRP (optional)"
              placeholder="e.g. 2999.00"
              value={variantForm.mrp_major}
              onChange={(e) => setVariantForm({ ...variantForm, mrp_major: e.target.value })}
              error={variantErrors.mrp_major}
            />
          </div>

          <CheckboxInput
            label="Variant active for future catalogue"
            checked={variantForm.is_active}
            onChange={(e) => setVariantForm({ ...variantForm, is_active: e.target.checked })}
          />

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setVariantTargetProduct(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={savingVariant}>
              Save variant
            </Button>
          </div>
        </form>
      </Modal>

      {/* Gallery Modal */}
      <Modal
        open={Boolean(galleryProduct)}
        title={`Product Images — ${galleryProduct?.name}`}
        onClose={() => setGalleryProduct(null)}
      >
        <div className="space-y-5">
          <div className="bg-white border border-hairline-border p-4 space-y-3 rounded-[4px]">
            <TextInput
              label="Image alt text (accessibility)"
              placeholder="e.g. ROSÉVIA 50 ml glass bottle front view"
              value={altText}
              onChange={(e) => setAltText(e.target.value)}
            />
            <div>
              <label htmlFor="product-image-upload" className="block text-sm font-medium mb-1">
                Upload image (JPEG, PNG, WebP, AVIF — max 5 MB)
              </label>
              <input
                id="product-image-upload"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={handleImageUpload}
                disabled={uploadingImage}
                className="text-sm"
              />
            </div>
          </div>

          {(galleryProduct?.product_images ?? []).length === 0 ? (
            <p className="text-sm text-muted-text">No images uploaded for this product yet.</p>
          ) : (
            <ul className="space-y-3">
              {[...(galleryProduct?.product_images ?? [])]
                .sort((a, b) => a.sort_order - b.sort_order)
                .map((img) => {
                  const url = getPublicMediaUrl('product-media', img.storage_path);
                  return (
                    <li
                      key={img.id}
                      className="flex flex-wrap items-center justify-between gap-3 bg-white border border-hairline-border p-3 rounded-[4px]"
                    >
                      <div className="flex items-center gap-3">
                        {url ? (
                          <img
                            src={url}
                            alt={img.alt_text || 'Product preview'}
                            className="w-14 h-16 object-cover border border-hairline-border"
                          />
                        ) : null}
                        <div className="text-xs space-y-0.5">
                          <p className="font-medium text-dark-brown">
                            {img.alt_text || 'No alt text'}
                          </p>
                          <p className="text-muted-text break-all">{img.storage_path}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <label className="text-xs flex items-center gap-1">
                          Order
                          <input
                            type="number"
                            min={0}
                            defaultValue={img.sort_order}
                            onBlur={(e) => handleSortChange(img, e.target.value)}
                            className="w-14 px-2 py-1 border border-hairline-border text-xs"
                          />
                        </label>

                        {img.is_primary ? (
                          <Badge tone="burgundy">Primary</Badge>
                        ) : (
                          <Button variant="secondary" onClick={() => handleSetPrimary(img)}>
                            <Star className="w-3.5 h-3.5" aria-hidden="true" />
                            Set primary
                          </Button>
                        )}

                        <Button
                          variant="ghost"
                          aria-label="Remove product image"
                          onClick={() => handleDeleteImage(img)}
                        >
                          <Trash2 className="w-4 h-4 text-error" aria-hidden="true" />
                        </Button>
                      </div>
                    </li>
                  );
                })}
            </ul>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(statusConfirm)}
        title={`${statusConfirm?.nextStatus === 'active' ? 'Publish' : 'Archive'} Product`}
        message={`Confirm changing "${statusConfirm?.name}" status to "${statusConfirm?.nextStatus}"?`}
        confirmLabel={statusConfirm?.nextStatus === 'active' ? 'Publish' : 'Archive'}
        loading={updatingStatus}
        onConfirm={confirmStatusChange}
        onCancel={() => setStatusConfirm(null)}
      />
    </div>
  );
}
