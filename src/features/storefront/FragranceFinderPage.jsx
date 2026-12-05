import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/Button';
import { EmptyState, ErrorState, LoadingState } from '../../components/DataState';
import { SelectInput, TextInput } from '../../components/FormFields';
import { useAsyncQuery } from '../../hooks/useAsyncQuery';
import { publicEnv } from '../../lib/env';
import { listPublicProducts } from '../../services/storefrontService';
import { useDocumentMeta } from '../../utils/seo';
import { SUPPORTED_VOLUMES_ML } from '../../utils/validation';
import { ProductCard } from './ProductCard';

export function FragranceFinderPage() {
  useDocumentMeta({
    title: 'Fragrance Finder | ROSÉVIA Perfumes',
    description: 'Discover ROSÉVIA fragrances matched to your scent family and size preferences.',
    canonicalPath: '/fragrance-finder',
  });
  const {
    data: products,
    loading,
    error,
    reload,
  } = useAsyncQuery(
    () => (publicEnv.isSupabaseConfigured ? listPublicProducts() : Promise.resolve([])),
    [],
  );

  const [selectedFamily, setSelectedFamily] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [noteKeyword, setNoteKeyword] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (loading) {
    return (
      <div className="rosevia-container py-12">
        <LoadingState label="Loading fragrance attributes..." />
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

  const allProducts = products ?? [];
  const availableFamilies = [
    ...new Set(allProducts.map((p) => p.fragrance_family).filter(Boolean)),
  ].sort();

  const matches = allProducts.filter((p) => {
    if (
      selectedFamily &&
      (p.fragrance_family || '').toLowerCase() !== selectedFamily.toLowerCase()
    ) {
      return false;
    }
    if (selectedSize && !p.variants.some((v) => v.volume_ml === Number(selectedSize))) {
      return false;
    }
    if (noteKeyword.trim()) {
      const q = noteKeyword.trim().toLowerCase();
      const hay = [p.top_notes, p.heart_notes, p.base_notes, p.subtitle, p.description]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const handleSubmit = (event) => {
    event.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="rosevia-container py-10 md:py-14 space-y-10">
      <div className="max-w-2xl space-y-2">
        <p className="text-xs uppercase tracking-[0.16em] text-muted-text">
          Deterministic Attribute Matching
        </p>
        <h1 className="font-display text-4xl md:text-5xl text-burgundy">Fragrance Finder</h1>
        <p className="text-sm text-muted-text">
          Select preferences based directly on active ROSÉVIA catalogue attributes (fragrance
          family, bottle size, and published olfactory notes).
        </p>
      </div>

      {allProducts.length === 0 ? (
        <EmptyState
          title="Catalogue not published yet"
          description="Once active fragrances and their attributes are published in Owner Admin, recommendations will match directly against them."
          action={
            <Link
              to="/shop"
              className="inline-flex items-center min-h-[44px] px-5 bg-burgundy text-soft-cream text-xs font-semibold uppercase tracking-wider rounded-[3px] no-underline"
            >
              Browse Shop
            </Link>
          }
        />
      ) : (
        <>
          <form
            onSubmit={handleSubmit}
            className="bg-soft-cream border border-hairline-border p-6 rounded-[4px] grid grid-cols-1 md:grid-cols-4 gap-4 items-end"
          >
            <SelectInput
              label="Fragrance family"
              value={selectedFamily}
              onChange={(e) => setSelectedFamily(e.target.value)}
            >
              <option value="">Any available family</option>
              {availableFamilies.map((fam) => (
                <option key={fam} value={fam}>
                  {fam}
                </option>
              ))}
            </SelectInput>

            <SelectInput
              label="Preferred bottle size"
              value={selectedSize}
              onChange={(e) => setSelectedSize(e.target.value)}
            >
              <option value="">Any size</option>
              {SUPPORTED_VOLUMES_ML.map((ml) => (
                <option key={ml} value={String(ml)}>
                  {ml} ml
                </option>
              ))}
            </SelectInput>

            <TextInput
              label="Preferred note keyword"
              placeholder="e.g. rose, cedar, bergamot..."
              value={noteKeyword}
              onChange={(e) => setNoteKeyword(e.target.value)}
            />

            <Button type="submit">Show matches</Button>
          </form>

          {submitted ? (
            <section className="space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-3xl text-dark-brown">
                  Matching Fragrances ({matches.length})
                </h2>
                <Link to="/shop" className="text-xs font-semibold text-burgundy underline">
                  Browse all fragrances
                </Link>
              </div>
              {matches.length === 0 ? (
                <EmptyState
                  title="No exact matches"
                  description="Try clearing a filter or browse the complete ROSÉVIA catalogue."
                  action={
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setSelectedFamily('');
                        setSelectedSize('');
                        setNoteKeyword('');
                      }}
                    >
                      Reset preferences
                    </Button>
                  }
                />
              ) : (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
                  {matches.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              )}
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}
