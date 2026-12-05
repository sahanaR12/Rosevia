import { Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { EmptyState, LoadingState } from '../../components/DataState';
import { CheckboxInput } from '../../components/FormFields';
import { addMinorUnits, formatMoney, multiplyMinorUnits } from '../../lib/money';
import { resolveMediaUrl } from '../../services/storefrontService';
import { useDocumentMeta } from '../../utils/seo';
import { useStore } from './useStore';

export function CartPage() {
  useDocumentMeta({
    title: 'Shopping Bag | ROSÉVIA Perfumes',
    description: 'Review your selected ROSÉVIA perfume sizes and quantities.',
    canonicalPath: '/cart',
  });
  const { cartLines, cartLoading, updateCartItem, removeFromCart } = useStore();

  const validLines = cartLines.filter((l) => l.isValid);
  const subtotalMinor = validLines.reduce(
    (sum, line) => addMinorUnits(sum, multiplyMinorUnits(line.unitPriceMinor, line.quantity)),
    0,
  );
  const hasUnavailable = cartLines.some((l) => !l.isValid || !l.inStock);

  return (
    <div className="rosevia-container py-10 md:py-14 space-y-8">
      <div className="border-b border-hairline-border pb-6">
        <p className="text-xs uppercase tracking-[0.16em] text-muted-text">ROSÉVIA</p>
        <h1 className="font-display text-4xl md:text-5xl text-burgundy">Shopping Bag</h1>
      </div>

      {cartLoading ? (
        <LoadingState label="Revalidating prices and stock availability..." />
      ) : cartLines.length === 0 ? (
        <EmptyState
          title="Your shopping bag is empty"
          description="Explore the collection to select your fragrance and bottle size."
          action={
            <Link
              to="/shop"
              className="inline-flex items-center min-h-[44px] px-5 bg-burgundy text-soft-cream text-xs font-semibold uppercase tracking-wider rounded-[3px] no-underline"
            >
              Shop fragrances
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-4">
            {cartLines.map((line) => {
              const imgUrl = line.primaryImage
                ? resolveMediaUrl('product-media', line.primaryImage.storage_path)
                : null;
              const lineTotal = line.isValid
                ? multiplyMinorUnits(line.unitPriceMinor, line.quantity)
                : 0;

              return (
                <article
                  key={line.variant_id}
                  className="bg-soft-cream border border-hairline-border p-4 sm:p-5 flex flex-col sm:flex-row gap-4 justify-between rounded-[4px]"
                >
                  <div className="flex gap-4">
                    {imgUrl ? (
                      <img
                        src={imgUrl}
                        alt={line.primaryImage?.alt_text || line.product?.name || 'Fragrance'}
                        className="w-20 h-24 object-contain bg-white border border-hairline-border p-1 shrink-0"
                      />
                    ) : (
                      <div className="w-20 h-24 bg-warm-ivory border border-hairline-border shrink-0" />
                    )}

                    <div className="space-y-1.5">
                      {line.isValid ? (
                        <Link
                          to={`/products/${line.product.slug}`}
                          className="font-display text-2xl text-dark-brown hover:text-burgundy no-underline"
                        >
                          {line.product.name}
                        </Link>
                      ) : (
                        <p className="font-semibold text-error">Item no longer available</p>
                      )}

                      {line.variant ? (
                        <p className="text-xs text-muted-text">
                          {line.variant.volume_ml} ml · SKU {line.variant.sku}
                        </p>
                      ) : null}

                      <div className="flex flex-wrap gap-2">
                        {!line.isValid ? (
                          <Badge tone="error">Unpublished / unavailable</Badge>
                        ) : !line.inStock ? (
                          <Badge tone="error">Out of stock</Badge>
                        ) : line.stockState === 'low_stock' ? (
                          <Badge tone="warning">Low stock</Badge>
                        ) : null}
                      </div>

                      {line.isValid ? (
                        <CheckboxInput
                          label="Include gift packaging"
                          checked={line.gift_wrap}
                          onChange={(e) =>
                            updateCartItem(line.variant_id, { giftWrap: e.target.checked })
                          }
                        />
                      ) : null}
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3">
                    <p className="font-semibold text-base">
                      {line.isValid ? formatMoney(lineTotal) : '—'}
                    </p>

                    <div className="flex items-center gap-2">
                      {line.isValid ? (
                        <div className="flex items-center border border-hairline-border bg-white rounded-[3px]">
                          <button
                            type="button"
                            aria-label="Decrease quantity"
                            disabled={line.quantity <= 1}
                            onClick={() =>
                              updateCartItem(line.variant_id, { quantity: line.quantity - 1 })
                            }
                            className="min-w-[36px] min-h-[36px] text-sm cursor-pointer disabled:opacity-40"
                          >
                            −
                          </button>
                          <span className="px-2.5 text-sm font-medium">{line.quantity}</span>
                          <button
                            type="button"
                            aria-label="Increase quantity"
                            disabled={line.quantity >= 20}
                            onClick={() =>
                              updateCartItem(line.variant_id, { quantity: line.quantity + 1 })
                            }
                            className="min-w-[36px] min-h-[36px] text-sm cursor-pointer disabled:opacity-40"
                          >
                            +
                          </button>
                        </div>
                      ) : null}

                      <Button
                        variant="ghost"
                        aria-label={`Remove ${line.product?.name || 'item'} from bag`}
                        onClick={() => removeFromCart(line.variant_id, line.product?.name)}
                      >
                        <Trash2 className="w-4 h-4 text-error" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <aside className="lg:col-span-4 bg-soft-cream border border-hairline-border p-6 rounded-[4px] space-y-4">
            <h2 className="font-display text-2xl text-dark-brown">Bag Summary</h2>
            <div className="flex justify-between text-sm">
              <span className="text-muted-text">Estimated Subtotal</span>
              <span className="font-semibold">{formatMoney(subtotalMinor)}</span>
            </div>
            <p className="text-xs text-muted-text">
              Prices are revalidated live from the ROSÉVIA catalogue. Shipping and tax remain
              pending owner operational configuration.
            </p>
            {hasUnavailable ? (
              <p className="text-xs text-error font-medium">
                Remove unavailable or out-of-stock items before proceeding to checkout review.
              </p>
            ) : null}
            <Link
              to="/checkout"
              className={`block w-full min-h-[46px] leading-[46px] text-center text-xs font-semibold uppercase tracking-widest rounded-[3px] no-underline ${
                validLines.length === 0
                  ? 'bg-dusty-rose text-white pointer-events-none opacity-60'
                  : 'bg-burgundy text-soft-cream hover:bg-deep-burgundy'
              }`}
            >
              Continue to Checkout Review
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
