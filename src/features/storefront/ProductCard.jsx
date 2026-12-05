import { Heart } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatMoney } from '../../lib/money';
import { resolveMediaUrl } from '../../services/storefrontService';
import { useStore } from './useStore';

export function ProductCard({ product }) {
  const { isWishlisted, toggleWishlist, addToCart } = useStore();
  const saved = isWishlisted(product.id);

  const imgUrl = product.primaryImage
    ? resolveMediaUrl('product-media', product.primaryImage.storage_path)
    : null;

  const variants = product.variants || [];
  const singleVariant = variants.length === 1 ? variants[0] : null;
  const anyInStock = variants.some((v) => v.availability?.in_stock);

  const priceDisplay =
    product.minPriceMinor !== null
      ? variants.length > 1
        ? `From ${formatMoney(product.minPriceMinor)}`
        : formatMoney(product.minPriceMinor)
      : 'Price unavailable';

  return (
    <article className="bg-soft-cream border border-hairline-border rounded-[4px] flex flex-col justify-between overflow-hidden group">
      <div className="relative bg-white aspect-[4/5] overflow-hidden border-b border-hairline-border">
        <Link
          to={`/products/${product.slug}`}
          className="block w-full h-full no-underline"
          aria-label={`View ${product.name}`}
        >
          {imgUrl ? (
            <img
              src={imgUrl}
              alt={product.primaryImage?.alt_text || `${product.name} bottle`}
              loading="lazy"
              className="w-full h-full object-contain p-4 transition-transform duration-200 group-hover:scale-[1.02]"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-warm-ivory text-xs text-muted-text px-4 text-center">
              Product imagery pending upload
            </div>
          )}
        </Link>

        <button
          type="button"
          onClick={() => toggleWishlist(product.id, product.name)}
          aria-label={
            saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`
          }
          aria-pressed={saved}
          className="absolute top-2.5 right-2.5 min-w-[40px] min-h-[40px] rounded-full bg-soft-cream/90 border border-hairline-border flex items-center justify-center text-burgundy hover:bg-white cursor-pointer"
        >
          <Heart
            className={`w-4 h-4 ${saved ? 'fill-burgundy text-burgundy' : 'text-dark-brown'}`}
            aria-hidden="true"
          />
        </button>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-1">
          <Link to={`/products/${product.slug}`} className="no-underline">
            <h3 className="font-display text-xl text-dark-brown hover:text-burgundy transition-colors">
              {product.name}
            </h3>
          </Link>
          <p className="text-xs text-muted-text">
            {[product.fragrance_family, product.concentration].filter(Boolean).join(' · ') ||
              product.subtitle ||
              'ROSÉVIA Fragrance'}
          </p>
          {variants.length > 0 ? (
            <p className="text-[11px] text-muted-text">
              {variants.map((v) => `${v.volume_ml} ml`).join(' / ')}
            </p>
          ) : null}
        </div>

        <div className="space-y-2.5 pt-1">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-dark-brown">{priceDisplay}</p>
            {variants.length > 0 && !anyInStock ? (
              <span className="text-[11px] font-medium text-error">Out of stock</span>
            ) : null}
          </div>

          {singleVariant ? (
            <button
              type="button"
              disabled={!singleVariant.availability?.in_stock}
              onClick={() =>
                addToCart({
                  variantId: singleVariant.id,
                  quantity: 1,
                  label: `${product.name} (${singleVariant.volume_ml} ml)`,
                })
              }
              className="w-full min-h-[44px] px-4 py-2 bg-burgundy text-soft-cream text-xs font-semibold uppercase tracking-wider rounded-[3px] hover:bg-deep-burgundy disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {singleVariant.availability?.in_stock ? 'Add to bag' : 'Out of stock'}
            </button>
          ) : (
            <Link
              to={`/products/${product.slug}`}
              className="block w-full min-h-[44px] leading-[44px] text-center bg-burgundy text-soft-cream text-xs font-semibold uppercase tracking-wider rounded-[3px] hover:bg-deep-burgundy no-underline"
            >
              Select size
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
