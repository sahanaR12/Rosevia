import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../../components/DataState';
import { useAsyncQuery } from '../../hooks/useAsyncQuery';
import { publicEnv } from '../../lib/env';
import { listPublicProducts } from '../../services/storefrontService';
import { useDocumentMeta } from '../../utils/seo';
import { ProductCard } from './ProductCard';
import { useStore } from './useStore';

export function WishlistPage() {
  useDocumentMeta({
    title: 'Wishlist | ROSÉVIA Perfumes',
    description: 'Your saved ROSÉVIA fragrances.',
    canonicalPath: '/wishlist',
  });
  const { wishlistIds } = useStore();
  const {
    data: products,
    loading,
    error,
    reload,
  } = useAsyncQuery(async () => {
    if (!publicEnv.isSupabaseConfigured || wishlistIds.length === 0) return [];
    const all = await listPublicProducts();
    return all.filter((p) => wishlistIds.includes(p.id));
  }, [wishlistIds.join(',')]);

  return (
    <div className="rosevia-container py-10 md:py-14 space-y-8">
      <div className="border-b border-hairline-border pb-6">
        <p className="text-xs uppercase tracking-[0.16em] text-muted-text">Saved Edit</p>
        <h1 className="font-display text-4xl md:text-5xl text-burgundy">Your Wishlist</h1>
      </div>

      {loading ? (
        <LoadingState label="Loading saved fragrances..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (products ?? []).length === 0 ? (
        <EmptyState
          title="Your wishlist is empty"
          description="Save ROSÉVIA fragrances while browsing to revisit or compare bottle sizes."
          action={
            <Link
              to="/shop"
              className="inline-flex items-center min-h-[44px] px-5 bg-burgundy text-soft-cream text-xs font-semibold uppercase tracking-wider rounded-[3px] no-underline"
            >
              Explore fragrances
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
