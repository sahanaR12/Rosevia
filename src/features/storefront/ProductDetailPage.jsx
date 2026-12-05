import { useState } from 'react';
import { Heart, Maximize2 } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { EmptyState, ErrorState, FeedbackBanner, LoadingState } from '../../components/DataState';
import { CheckboxInput, SelectInput, TextArea, TextInput } from '../../components/FormFields';
import { Modal } from '../../components/Modal';
import { useAsyncQuery } from '../../hooks/useAsyncQuery';
import { formatMoney, subtractMinorUnits } from '../../lib/money';
import {
  getPublicProductBySlug,
  listPublicProducts,
  resolveMediaUrl,
  submitCustomerReview,
} from '../../services/storefrontService';
import { formatDateTime, getErrorMessage } from '../../utils/formatters';
import { buildProductJsonLd, useDocumentMeta } from '../../utils/seo';
import { useAuth } from '../auth/useAuth';
import { ProductCard } from './ProductCard';
import { useStore } from './useStore';

export function ProductDetailPage() {
  const { slug } = useParams();
  const { user } = useAuth();
  const { addToCart, toggleWishlist, isWishlisted } = useStore();

  const {
    data: product,
    loading,
    error,
    reload,
  } = useAsyncQuery(() => getPublicProductBySlug(slug), [slug]);

  const { data: related } = useAsyncQuery(async () => {
    if (!product) return [];
    const list = await listPublicProducts({
      categorySlug: product.category?.slug || '',
    });
    return list.filter((p) => p.id !== product.id).slice(0, 4);
  }, [product?.id]);

  const [selectedVariantId, setSelectedVariantId] = useState(null);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [giftWrap, setGiftWrap] = useState(false);
  const [bagFeedback, setBagFeedback] = useState('');

  // Customer review state
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewBody, setReviewBody] = useState('');
  const [reviewFeedback, setReviewFeedback] = useState({ tone: 'success', message: '' });
  const [submittingReview, setSubmittingReview] = useState(false);

  const previewVariants = product?.variants || [];
  const previewVariant =
    previewVariants.find((v) => v.id === selectedVariantId) ||
    previewVariants.find((v) => v.availability?.in_stock) ||
    previewVariants[0] ||
    null;
  const previewImages = product?.images || [];
  const previewImage = previewImages[selectedImageIdx] || previewImages[0] || null;
  const previewImageUrl = previewImage
    ? resolveMediaUrl('product-media', previewImage.storage_path)
    : null;

  useDocumentMeta({
    title: product
      ? `${product.seo_title || product.name} | ROSÉVIA Perfumes`
      : 'Fragrance | ROSÉVIA Perfumes',
    description:
      product?.seo_description ||
      product?.subtitle ||
      product?.description ||
      'ROSÉVIA fragrance details.',
    canonicalPath: `/products/${slug}`,
    ogType: 'product',
    jsonLd: buildProductJsonLd({
      product,
      variant: previewVariant,
      imageUrl: previewImageUrl,
      canonicalUrl: `${typeof window !== 'undefined' ? window.location.origin : ''}/products/${slug}`,
    }),
  });

  if (loading) {
    return (
      <div className="rosevia-container py-12">
        <LoadingState label="Loading fragrance details..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rosevia-container py-12">
        <ErrorState message={error} onRetry={reload} />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="rosevia-container py-16">
        <EmptyState
          title="Fragrance not found"
          description="This product may be unpublished or unavailable."
          action={
            <Link
              to="/shop"
              className="inline-flex items-center min-h-[44px] px-5 bg-burgundy text-soft-cream text-xs font-semibold uppercase tracking-wider rounded-[3px] no-underline"
            >
              Browse all fragrances
            </Link>
          }
        />
      </div>
    );
  }

  const variants = product.variants || [];
  const activeVariant =
    variants.find((v) => v.id === selectedVariantId) ||
    variants.find((v) => v.availability?.in_stock) ||
    variants[0] ||
    null;

  const images = product.images || [];
  const activeImage = images[selectedImageIdx] || images[0] || null;
  const activeImageUrl = activeImage
    ? resolveMediaUrl('product-media', activeImage.storage_path)
    : null;

  const saved = isWishlisted(product.id);
  const inStock = Boolean(activeVariant?.availability?.in_stock);

  const handleAddToBag = async () => {
    if (!activeVariant || !inStock) return;
    await addToCart({
      variantId: activeVariant.id,
      quantity,
      giftWrap,
      label: `${product.name} (${activeVariant.volume_ml} ml)`,
    });
    setBagFeedback(`Added ${quantity} × ${product.name} (${activeVariant.volume_ml} ml) to bag.`);
  };

  const handleReviewSubmit = async (event) => {
    event.preventDefault();
    setReviewFeedback({ tone: 'success', message: '' });
    if (reviewBody.trim().length < 10) {
      setReviewFeedback({
        tone: 'error',
        message: 'Please share at least 10 characters in your review.',
      });
      return;
    }
    setSubmittingReview(true);
    try {
      await submitCustomerReview({
        productId: product.id,
        rating,
        title: reviewTitle,
        body: reviewBody,
      });
      setReviewTitle('');
      setReviewBody('');
      setReviewFeedback({
        tone: 'success',
        message: 'Thank you. Your review has been submitted and is awaiting owner moderation.',
      });
    } catch (err) {
      setReviewFeedback({ tone: 'error', message: getErrorMessage(err) });
    } finally {
      setSubmittingReview(false);
    }
  };

  const approvedReviews = product.reviews || [];
  const avgRating =
    approvedReviews.length > 0
      ? (
          approvedReviews.reduce((sum, r) => sum + Number(r.rating), 0) / approvedReviews.length
        ).toFixed(1)
      : null;

  return (
    <div className="rosevia-container py-8 md:py-12 space-y-14">
      <nav aria-label="Breadcrumb" className="text-xs text-muted-text flex items-center gap-2">
        <Link to="/" className="hover:text-burgundy">
          Home
        </Link>
        <span>/</span>
        <Link to="/shop" className="hover:text-burgundy">
          Shop
        </Link>
        {product.category ? (
          <>
            <span>/</span>
            <Link to={`/collections/${product.category.slug}`} className="hover:text-burgundy">
              {product.category.name}
            </Link>
          </>
        ) : null}
        <span>/</span>
        <span className="text-dark-brown">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Gallery */}
        <div className="lg:col-span-6 space-y-4">
          <div className="relative bg-white border border-hairline-border aspect-[4/5] rounded-[4px] overflow-hidden">
            {activeImageUrl ? (
              <>
                <img
                  src={activeImageUrl}
                  alt={activeImage.alt_text || `${product.name} bottle`}
                  className="w-full h-full object-contain p-6"
                />
                <button
                  type="button"
                  aria-label="Zoom product image"
                  onClick={() => setZoomOpen(true)}
                  className="absolute bottom-3 right-3 min-w-[44px] min-h-[44px] bg-soft-cream/90 border border-hairline-border rounded-full flex items-center justify-center text-dark-brown hover:text-burgundy cursor-pointer"
                >
                  <Maximize2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </>
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-warm-ivory text-sm text-muted-text">
                Product imagery pending upload
              </div>
            )}
          </div>

          {images.length > 1 ? (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {images.map((img, idx) => {
                const thumb = resolveMediaUrl('product-media', img.storage_path);
                return (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setSelectedImageIdx(idx)}
                    aria-label={`View image ${idx + 1}`}
                    aria-pressed={idx === selectedImageIdx}
                    className={`w-16 h-20 border rounded-[3px] bg-white overflow-hidden shrink-0 cursor-pointer ${
                      idx === selectedImageIdx
                        ? 'border-burgundy ring-2 ring-focus-ring'
                        : 'border-hairline-border'
                    }`}
                  >
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={img.alt_text || ''}
                        className="w-full h-full object-contain p-1"
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>

        {/* Purchase & Fragrance Details */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-2 border-b border-hairline-border pb-5">
            {product.fragrance_family || product.concentration ? (
              <p className="text-xs uppercase tracking-[0.16em] text-muted-text">
                {[product.fragrance_family, product.concentration].filter(Boolean).join(' · ')}
              </p>
            ) : null}
            <h1 className="font-display text-4xl md:text-5xl text-burgundy">{product.name}</h1>
            {product.subtitle ? (
              <p className="text-base text-muted-text">{product.subtitle}</p>
            ) : null}
            {avgRating ? (
              <p className="text-xs font-medium text-dark-brown">
                {avgRating} / 5 ({approvedReviews.length} review
                {approvedReviews.length === 1 ? '' : 's'})
              </p>
            ) : null}
          </div>

          {activeVariant ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-baseline gap-3">
                <p className="text-2xl font-semibold text-dark-brown">
                  {formatMoney(activeVariant.price_minor)}
                </p>
                {activeVariant.mrp_minor && activeVariant.mrp_minor > activeVariant.price_minor ? (
                  <>
                    <p className="text-sm text-muted-text line-through">
                      {formatMoney(activeVariant.mrp_minor)}
                    </p>
                    <Badge tone="burgundy">
                      Save{' '}
                      {formatMoney(
                        subtractMinorUnits(activeVariant.mrp_minor, activeVariant.price_minor),
                      )}{' '}
                      (
                      {Math.round(
                        (subtractMinorUnits(activeVariant.mrp_minor, activeVariant.price_minor) *
                          100) /
                          activeVariant.mrp_minor,
                      )}
                      % off)
                    </Badge>
                  </>
                ) : null}
                <Badge tone={inStock ? 'success' : 'error'}>
                  {activeVariant.availability?.stock_state === 'low_stock'
                    ? 'Low stock'
                    : inStock
                      ? 'In stock'
                      : 'Out of stock'}
                </Badge>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-text">
                  Select size (SKU: <code>{activeVariant.sku}</code>)
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {variants.map((v) => {
                    const selected = v.id === activeVariant.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setSelectedVariantId(v.id)}
                        aria-pressed={selected}
                        className={`min-h-[44px] px-4 py-2 text-sm rounded-[3px] border cursor-pointer transition-colors ${
                          selected
                            ? 'bg-burgundy text-soft-cream border-burgundy font-semibold'
                            : 'bg-soft-cream text-dark-brown border-hairline-border hover:border-burgundy'
                        }`}
                      >
                        {v.volume_ml} ml
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <SelectInput
                  label="Quantity"
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </SelectInput>
                <div className="sm:col-span-2 pb-1">
                  <CheckboxInput
                    label="Include ROSÉVIA gift packaging"
                    checked={giftWrap}
                    onChange={(e) => setGiftWrap(e.target.checked)}
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <Button
                  className="flex-1 min-w-[200px]"
                  disabled={!inStock}
                  onClick={handleAddToBag}
                >
                  {inStock ? 'Add to bag' : 'Currently unavailable'}
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => toggleWishlist(product.id, product.name)}
                  aria-pressed={saved}
                >
                  <Heart
                    className={`w-4 h-4 ${saved ? 'fill-burgundy text-burgundy' : ''}`}
                    aria-hidden="true"
                  />
                  {saved ? 'Saved' : 'Save'}
                </Button>
              </div>

              <FeedbackBanner
                tone="success"
                message={bagFeedback}
                onDismiss={() => setBagFeedback('')}
              />
            </div>
          ) : (
            <p className="text-sm text-muted-text">
              No active bottle sizes are configured for this fragrance yet.
            </p>
          )}

          {product.description ? (
            <div className="space-y-2 border-t border-hairline-border pt-5">
              <h2 className="font-display text-2xl text-dark-brown">The Scent</h2>
              <p className="text-sm text-dark-brown/90 leading-relaxed whitespace-pre-line">
                {product.description}
              </p>
            </div>
          ) : null}

          {product.top_notes || product.heart_notes || product.base_notes ? (
            <div className="space-y-3 border-t border-hairline-border pt-5">
              <h2 className="font-display text-2xl text-dark-brown">Olfactory Pyramid</h2>
              <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                {product.top_notes ? (
                  <div className="bg-soft-cream border border-hairline-border p-3 rounded-[4px]">
                    <dt className="text-xs uppercase text-muted-text font-semibold">Top Notes</dt>
                    <dd className="mt-1">{product.top_notes}</dd>
                  </div>
                ) : null}
                {product.heart_notes ? (
                  <div className="bg-soft-cream border border-hairline-border p-3 rounded-[4px]">
                    <dt className="text-xs uppercase text-muted-text font-semibold">Heart Notes</dt>
                    <dd className="mt-1">{product.heart_notes}</dd>
                  </div>
                ) : null}
                {product.base_notes ? (
                  <div className="bg-soft-cream border border-hairline-border p-3 rounded-[4px]">
                    <dt className="text-xs uppercase text-muted-text font-semibold">Base Notes</dt>
                    <dd className="mt-1">{product.base_notes}</dd>
                  </div>
                ) : null}
              </dl>
            </div>
          ) : null}

          {product.ingredients || product.usage_notes ? (
            <div className="space-y-2 border-t border-hairline-border pt-5 text-xs text-muted-text">
              {product.ingredients ? (
                <p>
                  <strong className="text-dark-brown">Ingredients:</strong> {product.ingredients}
                </p>
              ) : null}
              {product.usage_notes ? (
                <p>
                  <strong className="text-dark-brown">Usage:</strong> {product.usage_notes}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      {/* Approved Reviews & Submission */}
      <section
        aria-labelledby="pdp-reviews-heading"
        className="border-t border-hairline-border pt-10 space-y-6"
      >
        <h2 id="pdp-reviews-heading" className="font-display text-3xl text-dark-brown">
          Customer Reviews
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-4">
            {approvedReviews.length === 0 ? (
              <p className="text-sm text-muted-text">
                No published reviews for this fragrance yet.
              </p>
            ) : (
              approvedReviews.map((rev) => (
                <article
                  key={rev.id}
                  className="bg-soft-cream border border-hairline-border p-5 space-y-2 rounded-[4px]"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-burgundy">
                      {rev.rating} / 5 {rev.is_verified_purchase ? '· Verified Purchase' : ''}
                    </span>
                    <span className="text-muted-text">{formatDateTime(rev.created_at)}</span>
                  </div>
                  {rev.title ? <h3 className="font-display text-xl">{rev.title}</h3> : null}
                  <p className="text-sm">{rev.body}</p>
                  <p className="text-xs text-muted-text">— {rev.author_name}</p>
                </article>
              ))
            )}
          </div>

          <div className="lg:col-span-5 bg-soft-cream border border-hairline-border p-6 rounded-[4px] space-y-4">
            <h3 className="font-display text-2xl text-dark-brown">Write a Review</h3>
            {user ? (
              <form onSubmit={handleReviewSubmit} className="space-y-3">
                <FeedbackBanner
                  tone={reviewFeedback.tone}
                  message={reviewFeedback.message}
                  onDismiss={() => setReviewFeedback({ tone: 'success', message: '' })}
                />
                <SelectInput
                  label="Rating"
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                >
                  <option value={5}>5 — Exceptional</option>
                  <option value={4}>4 — Very good</option>
                  <option value={3}>3 — Good</option>
                  <option value={2}>2 — Fair</option>
                  <option value={1}>1 — Poor</option>
                </SelectInput>
                <TextInput
                  label="Headline (optional)"
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                />
                <TextArea
                  label="Your experience"
                  required
                  rows={3}
                  value={reviewBody}
                  onChange={(e) => setReviewBody(e.target.value)}
                />
                <Button type="submit" loading={submittingReview}>
                  Submit review for moderation
                </Button>
              </form>
            ) : (
              <p className="text-sm text-muted-text">
                Please{' '}
                <Link to="/login" className="text-burgundy underline font-semibold">
                  sign in
                </Link>{' '}
                to submit a review. All reviews undergo owner moderation before publication.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Related Fragrances */}
      {(related ?? []).length > 0 ? (
        <section
          aria-labelledby="related-heading"
          className="border-t border-hairline-border pt-10 space-y-6"
        >
          <h2 id="related-heading" className="font-display text-3xl text-dark-brown">
            You May Also Explore
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      ) : null}

      <Modal
        open={zoomOpen}
        title={product.name}
        onClose={() => setZoomOpen(false)}
        maxWidthClass="max-w-3xl"
      >
        {activeImageUrl ? (
          <img
            src={activeImageUrl}
            alt={activeImage?.alt_text || product.name}
            className="w-full max-h-[75vh] object-contain mx-auto bg-white"
          />
        ) : null}
      </Modal>
    </div>
  );
}
