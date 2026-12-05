import { useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Button } from '../../components/Button';
import { EmptyState, ErrorState, LoadingState, NoResultsState } from '../../components/DataState';
import { CheckboxInput, SelectInput, TextInput } from '../../components/FormFields';
import { Pagination } from '../../components/Pagination';
import { useAsyncQuery } from '../../hooks/useAsyncQuery';
import { publicEnv } from '../../lib/env';
import { parseMajorToMinorUnits } from '../../lib/money';
import { listPublicCategories, listPublicProducts } from '../../services/storefrontService';
import { useDocumentMeta } from '../../utils/seo';
import { SUPPORTED_VOLUMES_ML } from '../../utils/validation';
import { ProductCard } from './ProductCard';

export function ShopPage({ mode = 'shop' }) {
  const { slug: collectionSlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const search = searchParams.get('q') || '';
  const activeCategory = collectionSlug || searchParams.get('category') || '';
  const subcategorySlug = searchParams.get('sub') || '';
  const family = searchParams.get('family') || '';
  const sizeMl = searchParams.get('size') || '';
  const minPrice = searchParams.get('min') || '';
  const maxPrice = searchParams.get('max') || '';
  const inStockOnly = searchParams.get('stock') === '1';
  const sort = searchParams.get('sort') || 'newest';
  const page = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1);
  const pageSize = 12;

  const effectiveCategorySlug = subcategorySlug || activeCategory;

  const { data, loading, error, reload } = useAsyncQuery(async () => {
    if (!publicEnv.isSupabaseConfigured) {
      return { products: [], categories: [] };
    }
    const [products, categories] = await Promise.all([
      listPublicProducts({
        search,
        categorySlug: effectiveCategorySlug,
        family,
        sizeMl,
        sort,
      }),
      listPublicCategories(),
    ]);
    return { products, categories };
  }, [search, effectiveCategorySlug, family, sizeMl, sort]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    if (key !== 'page') {
      next.delete('page');
    }
    if (key === 'category') {
      next.delete('sub');
    }
    setSearchParams(next);
  };

  const resetAll = () => {
    setSearchParams({});
  };

  const categories = data?.categories ?? [];
  const topCategories = categories.filter((c) => !c.parent_id);
  const parentCat = categories.find((c) => c.slug === activeCategory);
  const subcategoryOptions = parentCat
    ? categories.filter((c) => c.parent_id === parentCat.id)
    : categories.filter((c) => Boolean(c.parent_id));

  const rawProducts = data?.products ?? [];
  const minMinor = minPrice ? parseMajorToMinorUnits(minPrice) : null;
  const maxMinor = maxPrice ? parseMajorToMinorUnits(maxPrice) : null;

  const filteredProducts = rawProducts.filter((p) => {
    if (inStockOnly && !p.variants.some((v) => v.availability?.in_stock)) {
      return false;
    }
    if (minMinor !== null && (p.minPriceMinor === null || p.minPriceMinor < minMinor)) {
      return false;
    }
    if (maxMinor !== null && (p.minPriceMinor === null || p.minPriceMinor > maxMinor)) {
      return false;
    }
    return true;
  });

  const startIdx = (page - 1) * pageSize;
  const pagedProducts = filteredProducts.slice(startIdx, startIdx + pageSize);

  const familyOptions = [
    ...new Set(rawProducts.map((p) => p.fragrance_family).filter(Boolean)),
  ].sort();

  const currentCollection = categories.find((c) => c.slug === effectiveCategorySlug);
  const heading =
    mode === 'collection' && currentCollection
      ? currentCollection.name
      : mode === 'search'
        ? 'Search Fragrances'
        : 'All Fragrances';

  useDocumentMeta({
    title: `${heading} | ROSÉVIA Perfumes`,
    description:
      currentCollection?.description ||
      'Browse ROSÉVIA own-crafted perfumes across available 30 ml, 50 ml, and 100 ml bottle sizes.',
    canonicalPath: collectionSlug ? `/collections/${collectionSlug}` : '/shop',
  });

  const hasFilters = Boolean(
    search ||
    activeCategory ||
    subcategorySlug ||
    family ||
    sizeMl ||
    minPrice ||
    maxPrice ||
    inStockOnly,
  );

  const filterControls = (
    <div className="space-y-4">
      <TextInput
        label="Search catalogue"
        placeholder="Name, family, or note..."
        value={search}
        onChange={(e) => updateParam('q', e.target.value)}
      />

      {!collectionSlug ? (
        <SelectInput
          label="Category"
          value={activeCategory}
          onChange={(e) => updateParam('category', e.target.value)}
        >
          <option value="">All categories</option>
          {topCategories.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </SelectInput>
      ) : null}

      {subcategoryOptions.length > 0 ? (
        <SelectInput
          label="Subcategory"
          value={subcategorySlug}
          onChange={(e) => updateParam('sub', e.target.value)}
        >
          <option value="">All subcategories</option>
          {subcategoryOptions.map((sub) => (
            <option key={sub.id} value={sub.slug}>
              {sub.name}
            </option>
          ))}
        </SelectInput>
      ) : null}

      <SelectInput
        label="Fragrance family"
        value={family}
        onChange={(e) => updateParam('family', e.target.value)}
      >
        <option value="">All families</option>
        {familyOptions.map((fam) => (
          <option key={fam} value={fam}>
            {fam}
          </option>
        ))}
      </SelectInput>

      <SelectInput
        label="Bottle size"
        value={sizeMl}
        onChange={(e) => updateParam('size', e.target.value)}
      >
        <option value="">All sizes</option>
        {SUPPORTED_VOLUMES_ML.map((ml) => (
          <option key={ml} value={String(ml)}>
            {ml} ml
          </option>
        ))}
      </SelectInput>

      <div className="grid grid-cols-2 gap-2">
        <TextInput
          label="Min price"
          type="number"
          min={0}
          placeholder="0"
          value={minPrice}
          onChange={(e) => updateParam('min', e.target.value)}
        />
        <TextInput
          label="Max price"
          type="number"
          min={0}
          placeholder="Any"
          value={maxPrice}
          onChange={(e) => updateParam('max', e.target.value)}
        />
      </div>

      <CheckboxInput
        label="In stock only"
        checked={inStockOnly}
        onChange={(e) => updateParam('stock', e.target.checked ? '1' : '')}
      />

      <SelectInput
        label="Sort by"
        value={sort}
        onChange={(e) => updateParam('sort', e.target.value)}
      >
        <option value="newest">Newest arrivals</option>
        <option value="price_asc">Price: Low to High</option>
        <option value="price_desc">Price: High to Low</option>
        <option value="name_asc">Name: A to Z</option>
      </SelectInput>

      {hasFilters ? (
        <Button variant="ghost" className="w-full" onClick={resetAll}>
          Clear all filters
        </Button>
      ) : null}
    </div>
  );

  return (
    <div className="rosevia-container py-10 md:py-14 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline-border pb-6">
        <div className="space-y-1">
          <p className="text-xs uppercase tracking-[0.16em] text-muted-text">ROSÉVIA Catalogue</p>
          <h1 className="font-display text-4xl md:text-5xl text-burgundy">{heading}</h1>
          {currentCollection?.description ? (
            <p className="text-sm text-muted-text max-w-2xl">{currentCollection.description}</p>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => setMobileFiltersOpen(true)}
          className="lg:hidden inline-flex items-center gap-2 min-h-[44px] px-4 border border-hairline-border bg-soft-cream text-sm font-medium rounded-[3px] cursor-pointer"
        >
          <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
          Filters &amp; Sort
        </button>
      </div>

      {loading ? (
        <LoadingState label="Loading fragrances..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <aside className="hidden lg:block lg:col-span-3 bg-soft-cream border border-hairline-border p-5 rounded-[4px] sticky top-24">
            {filterControls}
          </aside>

          <div className="lg:col-span-9 space-y-6">
            {filteredProducts.length === 0 && !hasFilters ? (
              <EmptyState
                title="No fragrances published yet"
                description="Active products published from the ROSÉVIA Owner Admin will appear here."
              />
            ) : filteredProducts.length === 0 ? (
              <NoResultsState onReset={resetAll} />
            ) : (
              <>
                <p className="text-xs text-muted-text">
                  Showing {pagedProducts.length} of {filteredProducts.length} fragrance
                  {filteredProducts.length === 1 ? '' : 's'}
                </p>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
                  {pagedProducts.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
                <Pagination
                  page={page}
                  pageSize={pageSize}
                  totalCount={filteredProducts.length}
                  onPageChange={(nextPage) => updateParam('page', String(nextPage))}
                />
              </>
            )}
          </div>
        </div>
      )}

      {mobileFiltersOpen ? (
        <div
          className="fixed inset-0 z-50 lg:hidden flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Filter fragrances"
        >
          <button
            type="button"
            aria-label="Close filter overlay"
            className="fixed inset-0 bg-black/50 cursor-pointer"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative z-10 w-80 max-w-[90vw] bg-soft-cream h-full p-6 overflow-y-auto space-y-5">
            <div className="flex items-center justify-between border-b border-hairline-border pb-3">
              <h2 className="font-display text-2xl text-burgundy">Filters &amp; Sort</h2>
              <button
                type="button"
                aria-label="Close filters"
                onClick={() => setMobileFiltersOpen(false)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            {filterControls}
            <Button className="w-full" onClick={() => setMobileFiltersOpen(false)}>
              Apply
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
