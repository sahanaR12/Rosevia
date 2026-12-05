import { Link } from 'react-router-dom';
import { ErrorState, LoadingState } from '../../components/DataState';
import { useAsyncQuery } from '../../hooks/useAsyncQuery';
import { publicEnv } from '../../lib/env';
import { listPublicContentBlocks, resolveMediaUrl } from '../../services/storefrontService';
import { useDocumentMeta } from '../../utils/seo';
import { useStore } from './useStore';

export function AboutPage() {
  useDocumentMeta({
    title: 'Our Story | ROSÉVIA Perfumes',
    description: 'Learn about ROSÉVIA Perfumes — Wear Your Signature.',
    canonicalPath: '/about',
  });
  const { storeProfile } = useStore();
  const {
    data: blocks,
    loading,
    error,
    reload,
  } = useAsyncQuery(
    () => (publicEnv.isSupabaseConfigured ? listPublicContentBlocks() : Promise.resolve([])),
    [],
  );

  if (loading) {
    return (
      <div className="rosevia-container py-12">
        <LoadingState label="Loading brand story..." />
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

  const story = (blocks ?? []).find((b) => b.content_type === 'story');
  const storyImage = story?.image_storage_path
    ? resolveMediaUrl('brand-media', story.image_storage_path)
    : null;

  return (
    <div className="rosevia-container py-12 md:py-16 space-y-10 max-w-4xl">
      <div className="space-y-2 border-b border-hairline-border pb-6">
        <p className="text-xs uppercase tracking-[0.16em] text-muted-text">
          {storeProfile.tagline || 'Wear Your Signature.'}
        </p>
        <h1 className="font-display text-4xl md:text-5xl text-burgundy">
          {story?.heading || `About ${storeProfile.website_name || 'ROSÉVIA Perfumes'}`}
        </h1>
      </div>

      {storyImage ? (
        <img
          src={storyImage}
          alt={story.alt_text || 'ROSÉVIA brand story'}
          className="w-full max-h-[420px] object-cover rounded-[4px] border border-hairline-border"
        />
      ) : null}

      <div className="bg-soft-cream border border-hairline-border p-6 md:p-8 rounded-[4px] space-y-4 text-sm md:text-base leading-relaxed">
        <p>
          {story?.body_text ||
            storeProfile.public_brand_bio ||
            'ROSÉVIA is a single-brand perfume house crafting and bottling its own fragrances for direct-to-customer wear, initially serving Karnataka, India.'}
        </p>
        <p className="text-xs text-muted-text">
          Operating region: {storeProfile.operating_region || 'Karnataka, India'}. Planned bottle
          volumes: 30 ml, 50 ml, and 100 ml (subject to variant availability).
        </p>
      </div>
    </div>
  );
}

export function ContactPage() {
  useDocumentMeta({
    title: 'Contact | ROSÉVIA Perfumes',
    description: 'Contact ROSÉVIA Perfumes customer support.',
    canonicalPath: '/contact',
  });
  const { storeProfile } = useStore();

  return (
    <div className="rosevia-container py-12 md:py-16 max-w-2xl space-y-6">
      <div className="space-y-2 border-b border-hairline-border pb-6">
        <p className="text-xs uppercase tracking-[0.16em] text-muted-text">Support</p>
        <h1 className="font-display text-4xl md:text-5xl text-burgundy">Contact ROSÉVIA</h1>
      </div>

      <div className="bg-soft-cream border border-hairline-border p-6 md:p-8 rounded-[4px] space-y-4 text-sm">
        <p>
          <strong>Brand:</strong> {storeProfile.website_name || 'ROSÉVIA Perfumes'}
        </p>
        <p>
          <strong>Operating Region:</strong> {storeProfile.operating_region || 'Karnataka, India'}
        </p>
        <p>
          <strong>Support Email:</strong>{' '}
          {storeProfile.support_email ? (
            <a href={`mailto:${storeProfile.support_email}`} className="text-burgundy underline">
              {storeProfile.support_email}
            </a>
          ) : (
            <span className="text-muted-text">Pending owner publication in Brand Profile</span>
          )}
        </p>
        <p>
          <strong>Support Phone:</strong>{' '}
          {storeProfile.support_phone || (
            <span className="text-muted-text">Pending owner publication in Brand Profile</span>
          )}
        </p>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="rosevia-container py-16 text-center space-y-4 max-w-md mx-auto">
      <h1 className="font-display text-5xl text-burgundy">404</h1>
      <p className="text-sm text-muted-text">
        The page you requested could not be found on ROSÉVIA.
      </p>
      <Link
        to="/"
        className="inline-flex items-center min-h-[44px] px-6 bg-burgundy text-soft-cream text-xs font-semibold uppercase tracking-wider rounded-[3px] no-underline"
      >
        Return Home
      </Link>
    </div>
  );
}
