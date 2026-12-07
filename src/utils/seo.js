import { useEffect } from 'react';
import { buildCanonicalUrl } from '../lib/env';

function upsertMeta(attrName, attrValue, content) {
  if (!content) return;
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href) {
  if (!href) return;
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function buildProductJsonLd({ product, variant, imageUrl, canonicalUrl }) {
  if (!product || !variant) return null;
  const inStock = Boolean(variant.availability?.in_stock);
  const data = {
    '@context': 'https://schema.org/',
    '@type': 'Product',
    name: product.name,
    sku: variant.sku,
    brand: {
      '@type': 'Brand',
      name: 'ROSÉVIA',
    },
    offers: {
      '@type': 'Offer',
      url: canonicalUrl,
      priceCurrency: variant.currency_code || 'INR',
      price: (Number(variant.price_minor) / 100).toFixed(2),
      availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
  };
  if (product.description) {
    data.description = product.description;
  }
  if (imageUrl) {
    data.image = [imageUrl];
  }
  return data;
}

export function useDocumentMeta({
  title,
  description,
  canonicalPath = '/',
  ogType = 'website',
  jsonLd = null,
}) {
  const jsonLdString = jsonLd ? JSON.stringify(jsonLd) : '';

  useEffect(() => {
    if (title) {
      document.title = title;
      upsertMeta('property', 'og:title', title);
    }
    if (description) {
      upsertMeta('name', 'description', description);
      upsertMeta('property', 'og:description', description);
    }
    upsertMeta('property', 'og:type', ogType);

    const canonicalUrl = buildCanonicalUrl(canonicalPath);
    upsertCanonical(canonicalUrl);
    upsertMeta('property', 'og:url', canonicalUrl);

    const scriptId = 'rosevia-jsonld';
    const existingScript = document.getElementById(scriptId);
    if (jsonLdString) {
      const scriptEl = existingScript || document.createElement('script');
      scriptEl.id = scriptId;
      scriptEl.type = 'application/ld+json';
      scriptEl.textContent = jsonLdString;
      if (!existingScript) {
        document.head.appendChild(scriptEl);
      }
    } else if (existingScript) {
      existingScript.remove();
    }

    return () => {
      const stale = document.getElementById(scriptId);
      if (stale) stale.remove();
    };
  }, [title, description, canonicalPath, ogType, jsonLdString]);
}
