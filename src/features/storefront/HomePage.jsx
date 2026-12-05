import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../../components/DataState';
import { useAsyncQuery } from '../../hooks/useAsyncQuery';
import { publicEnv } from '../../lib/env';
import {
  listApprovedReviews,
  listPublicCategories,
  listPublicContentBlocks,
  listPublicProducts,
  resolveMediaUrl,
} from '../../services/storefrontService';
import { useDocumentMeta } from '../../utils/seo';
import { ProductCard } from './ProductCard';
import { useStore } from './useStore';

async function loadHomepageData() {
  if (!publicEnv.isSupabaseConfigured) {
    return { blocks: [], categories: [], featured: [], reviews: [] };
  }
  const [blocks, categories, allProducts, reviews] = await Promise.all([
    listPublicContentBlocks().catch(() => []),
    listPublicCategories().catch(() => []),
    listPublicProducts().catch(() => []),
    listApprovedReviews(3).catch(() => []),
  ]);
  const featuredOnly = allProducts.filter((p) => p.is_featured);
  return {
    blocks,
    categories: categories.filter((c) => !c.parent_id).slice(0, 4),
    featured: (featuredOnly.length > 0 ? featuredOnly : allProducts).slice(0, 4),
    reviews,
  };
}

export function HomePage() {
  const { storeProfile } = useStore();
  const { data, loading, error, reload } = useAsyncQuery(loadHomepageData, []);

  useDocumentMeta({
    title: `${storeProfile.website_name || 'ROSÉVIA Perfumes'} — ${storeProfile.tagline || 'Wear Your Signature.'}`,
    description:
      storeProfile.public_brand_bio ||
      'ROSÉVIA Perfumes — Modern Editorial Luxury single-brand fragrance house.',
    canonicalPath: '/',
  });

  if (loading) {
    return (
      <div className="rosevia-container py-12">
        <LoadingState label="Preparing ROSÉVIA storefront..." />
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

  const blocks = data?.blocks ?? [];
  const heroBlock = blocks.find((b) => b.content_type === 'hero');
  const storyBlock = blocks.find((b) => b.content_type === 'story');
  const bannerBlock = blocks.find((b) => b.content_type === 'banner');
  const categories = data?.categories ?? [];
  const featured = data?.featured ?? [];
  const reviews = data?.reviews ?? [];

  const heroImage = heroBlock?.image_storage_path
    ? resolveMediaUrl('brand-media', heroBlock.image_storage_path)
    : null;
  const storyImage = storyBlock?.image_storage_path
    ? resolveMediaUrl('brand-media', storyBlock.image_storage_path)
    : null;
  const bannerImage = bannerBlock?.image_storage_path
    ? resolveMediaUrl('brand-media', bannerBlock.image_storage_path)
    : null;

  return (
    <div>
      {/* 1. Editorial Hero */}
      <section className="bg-soft-cream border-b border-hairline-border">
        <div className="rosevia-container py-12 md:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-6">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-text">
              {storeProfile.tagline || 'Wear Your Signature.'}
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl text-burgundy leading-[1.02]">
              {heroBlock?.heading || 'Fragrances shaped around your presence.'}
            </h1>
            <p className="text-base text-dark-brown/90 max-w-md leading-relaxed">
              {heroBlock?.body_text ||
                storeProfile.public_brand_bio ||
                'Discover own-crafted ROSÉVIA perfumes across curated signature bottle sizes.'}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to={heroBlock?.cta_url || '/shop'}
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 bg-burgundy text-soft-cream text-xs font-semibold uppercase tracking-widest rounded-[3px] hover:bg-deep-burgundy no-underline"
              >
                {heroBlock?.cta_label || 'Discover the collection'}
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to="/fragrance-finder"
                className="text-sm font-medium text-burgundy underline underline-offset-4 hover:text-deep-burgundy"
              >
                Take the Fragrance Finder
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7">
            {heroImage ? (
              <img
                src={heroImage}
                alt={heroBlock.alt_text || 'ROSÉVIA signature fragrance collection'}
                className="w-full max-h-[520px] object-cover rounded-[4px] border border-hairline-border"
              />
            ) : (
              <div className="aspect-[16/10] bg-pale-rose border border-hairline-border rounded-[4px] flex flex-col items-center justify-center p-8 text-center space-y-2">
                <p className="font-display text-3xl text-burgundy">ROSÉVIA</p>
                <p className="text-xs uppercase tracking-widest text-muted-text">
                  Campaign imagery managed in Owner Admin → Homepage Content
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 2. Shop by Collection (Real Active Categories Only) */}
      <section aria-labelledby="collections-heading" className="py-14 md:py-20">
        <div className="rosevia-container space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-muted-text">Collections</p>
              <h2
                id="collections-heading"
                className="font-display text-3xl md:text-4xl text-dark-brown"
              >
                Shop by Collection
              </h2>
            </div>
            <Link
              to="/shop"
              className="text-xs font-semibold uppercase tracking-wider text-burgundy underline"
            >
              Explore all fragrances
            </Link>
          </div>

          {categories.length === 0 ? (
            <EmptyState
              title="Collections coming soon"
              description="Active collections will appear here once published from the ROSÉVIA Owner Admin."
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {categories.map((cat) => {
                const catImg = cat.image_storage_path
                  ? resolveMediaUrl('brand-media', cat.image_storage_path)
                  : null;
                return (
                  <Link
                    key={cat.id}
                    to={`/collections/${cat.slug}`}
                    className="group relative overflow-hidden rounded-[4px] border border-hairline-border bg-deep-burgundy min-h-[220px] flex items-end p-6 no-underline"
                  >
                    {catImg ? (
                      <img
                        src={catImg}
                        alt={cat.name}
                        loading="lazy"
                        className="absolute inset-0 w-full h-full object-cover opacity-70 transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : null}
                    <div
                      className="absolute inset-0 bg-gradient-to-t from-deep-burgundy/90 via-deep-burgundy/40 to-transparent"
                      aria-hidden="true"
                    />
                    <div className="relative z-10 space-y-1 text-soft-cream">
                      <h3 className="font-display text-2xl text-soft-cream">{cat.name}</h3>
                      {cat.description ? (
                        <p className="text-xs text-blush-pink line-clamp-2">{cat.description}</p>
                      ) : null}
                      <span className="inline-block pt-1 text-[11px] font-semibold uppercase tracking-widest text-champagne-gold">
                        Explore →
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 3. Featured Fragrances (Real Published Products Only) */}
      <section
        aria-labelledby="featured-heading"
        className="py-12 md:py-16 bg-soft-cream border-y border-hairline-border"
      >
        <div className="rosevia-container space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-muted-text">Signature Edit</p>
              <h2
                id="featured-heading"
                className="font-display text-3xl md:text-4xl text-dark-brown"
              >
                Featured Fragrances
              </h2>
            </div>
            <Link
              to="/shop"
              className="text-xs font-semibold uppercase tracking-wider text-burgundy underline"
            >
              View all fragrances
            </Link>
          </div>

          {featured.length === 0 ? (
            <EmptyState
              title="Catalogue is being prepared"
              description="Published ROSÉVIA fragrances will appear here once added and activated in Owner Admin."
            />
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
              {featured.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 4. Brand Story */}
      <section aria-labelledby="story-heading" className="py-14 md:py-20">
        <div className="rosevia-container grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-text">
              Our House
            </p>
            <h2 id="story-heading" className="font-display text-3xl md:text-4xl text-burgundy">
              {storyBlock?.heading || 'Own-crafted fragrances from ROSÉVIA.'}
            </h2>
            <p className="text-sm md:text-base text-dark-brown/90 leading-relaxed">
              {storyBlock?.body_text ||
                storeProfile.public_brand_bio ||
                'ROSÉVIA creates and bottles its own perfumes, designed for balanced wear across 30 ml, 50 ml, and 100 ml formats.'}
            </p>
            <div>
              <Link
                to="/about"
                className="inline-flex items-center min-h-[44px] px-5 border border-burgundy text-burgundy text-xs font-semibold uppercase tracking-wider rounded-[3px] hover:bg-pale-rose no-underline"
              >
                {storyBlock?.cta_label || 'Read our story'}
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            {storyImage ? (
              <img
                src={storyImage}
                alt={storyBlock.alt_text || 'ROSÉVIA fragrance craft'}
                loading="lazy"
                className="w-full max-h-[420px] object-cover rounded-[4px] border border-hairline-border"
              />
            ) : (
              <div className="aspect-[4/3] bg-soft-cream border border-hairline-border rounded-[4px] flex items-center justify-center p-8 text-center">
                <p className="font-display text-2xl text-muted-text italic">
                  “Wear Your Signature.”
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 5. Campaign Banner OR Editorial Fragrance Finder Band */}
      <section className="bg-deep-burgundy text-soft-cream py-14">
        <div className="rosevia-container flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <p className="text-xs uppercase tracking-[0.18em] text-champagne-gold">
              {bannerBlock ? 'Editorial Feature' : 'Personalized Discovery'}
            </p>
            <h2 className="font-display text-3xl md:text-4xl text-soft-cream">
              {bannerBlock?.heading || 'Not sure where to begin? Find your signature scent.'}
            </h2>
            <p className="text-sm text-blush-pink">
              {bannerBlock?.body_text ||
                'Answer a few preference prompts to match with real active fragrances in the ROSÉVIA catalogue.'}
            </p>
          </div>
          {bannerImage ? (
            <img
              src={bannerImage}
              alt={bannerBlock.alt_text || bannerBlock.heading || 'Campaign highlight'}
              loading="lazy"
              className="w-40 h-28 object-cover rounded-[4px] border border-white/20"
            />
          ) : null}
          <Link
            to={bannerBlock?.cta_url || '/fragrance-finder'}
            className="inline-flex items-center justify-center min-h-[46px] px-6 bg-soft-cream text-burgundy text-xs font-semibold uppercase tracking-widest rounded-[3px] hover:bg-warm-ivory no-underline shrink-0"
          >
            {bannerBlock?.cta_label || 'Start Fragrance Finder'}
          </Link>
        </div>
      </section>

      {/* 6. Approved Customer Reviews (Only if real approved reviews exist) */}
      {reviews.length > 0 ? (
        <section aria-labelledby="reviews-heading" className="py-14 md:py-20">
          <div className="rosevia-container space-y-8">
            <div className="text-center space-y-1">
              <p className="text-xs uppercase tracking-[0.16em] text-muted-text">Client Voices</p>
              <h2
                id="reviews-heading"
                className="font-display text-3xl md:text-4xl text-dark-brown"
              >
                Verified Impressions
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {reviews.map((rev) => (
                <article
                  key={rev.id}
                  className="bg-soft-cream border border-hairline-border p-6 space-y-3 rounded-[4px]"
                >
                  <p className="text-xs font-semibold text-burgundy">
                    {rev.rating} / 5 {rev.is_verified_purchase ? '· Verified Purchase' : ''}
                  </p>
                  {rev.title ? <h3 className="font-display text-xl">{rev.title}</h3> : null}
                  <p className="text-sm text-dark-brown/90">{rev.body}</p>
                  <p className="text-xs text-muted-text pt-1">
                    {rev.author_name}
                    {rev.product?.name ? ` on ${rev.product.name}` : ''}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
