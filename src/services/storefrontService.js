import { supabase } from '../lib/supabase';
import { getPublicMediaUrl } from './storageService';

function ensureClient() {
  if (!supabase) {
    throw new Error('Supabase environment is not configured.');
  }
  return supabase;
}

export function resolveMediaUrl(bucket, storagePath) {
  if (!storagePath || !supabase) return null;
  return getPublicMediaUrl(bucket, storagePath);
}

export async function getPublicStoreProfile() {
  if (!supabase) {
    return {
      brand_name: 'ROSÉVIA',
      website_name: 'ROSÉVIA Perfumes',
      tagline: 'Wear Your Signature.',
      currency_code: 'INR',
      currency_confirmed: false,
      gst_enabled: false,
      shipping_configured: false,
      payment_gateway_configured: false,
      cod_enabled: false,
    };
  }
  const { data, error } = await supabase.rpc('get_public_store_profile');
  if (error) {
    // Graceful fallback if owner has not yet executed Section 28 delta
    return {
      brand_name: 'ROSÉVIA',
      website_name: 'ROSÉVIA Perfumes',
      tagline: 'Wear Your Signature.',
      currency_code: 'INR',
      currency_confirmed: false,
      gst_enabled: false,
      shipping_configured: false,
      payment_gateway_configured: false,
      cod_enabled: false,
      section28Missing: true,
    };
  }
  const row = Array.isArray(data) ? data[0] : data;
  return (
    row || {
      brand_name: 'ROSÉVIA',
      website_name: 'ROSÉVIA Perfumes',
      tagline: 'Wear Your Signature.',
      currency_code: 'INR',
      currency_confirmed: false,
      gst_enabled: false,
      shipping_configured: false,
      payment_gateway_configured: false,
      cod_enabled: false,
    }
  );
}

export async function listPublicContentBlocks() {
  const client = ensureClient();
  const { data, error } = await client
    .from('content_blocks')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });
  if (error) throw error;
  const now = Date.now();
  return (data ?? []).filter((b) => {
    if (b.starts_at && new Date(b.starts_at).getTime() > now) return false;
    if (b.ends_at && new Date(b.ends_at).getTime() < now) return false;
    return true;
  });
}

export async function listPublicCategories() {
  const client = ensureClient();
  const { data, error } = await client
    .from('categories')
    .select('*')
    .eq('is_active', true)
    .eq('is_visible', true)
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function getAvailabilityMap(productId = null) {
  const client = ensureClient();
  const { data, error } = await client.rpc('get_public_variant_availability', {
    p_product_id: productId,
  });
  if (error) {
    // Do not crash storefront catalogue if Section 28 has not yet been executed
    return {};
  }
  const map = {};
  for (const row of data ?? []) {
    map[row.variant_id] = {
      in_stock: Boolean(row.in_stock),
      stock_state: row.stock_state || 'out_of_stock',
    };
  }
  return map;
}

export async function listPublicProducts({
  search = '',
  categorySlug = '',
  family = '',
  sizeMl = '',
  sort = 'newest',
  featuredOnly = false,
} = {}) {
  const client = ensureClient();
  const [productsRes, categoriesRes, availability] = await Promise.all([
    client
      .from('products')
      .select(
        'id, category_id, name, slug, subtitle, description, fragrance_family, concentration, top_notes, heart_notes, base_notes, is_featured, created_at, category:categories(id, name, slug, parent_id), product_variants(id, sku, volume_ml, price_minor, mrp_minor, currency_code, is_active, sort_order), product_images(id, storage_path, alt_text, is_primary, sort_order)',
      )
      .eq('status', 'active')
      .order('created_at', { ascending: false }),
    listPublicCategories(),
    getAvailabilityMap(null),
  ]);

  if (productsRes.error) throw productsRes.error;

  const matchingCategoryIds = new Set();
  if (categorySlug) {
    const target = categoriesRes.find((c) => c.slug === categorySlug);
    if (target) {
      matchingCategoryIds.add(target.id);
      for (const child of categoriesRes) {
        if (child.parent_id === target.id) {
          matchingCategoryIds.add(child.id);
        }
      }
    }
  }

  let items = (productsRes.data ?? []).map((p) => {
    const activeVariants = (p.product_variants ?? [])
      .filter((v) => v.is_active)
      .sort((a, b) => a.volume_ml - b.volume_ml)
      .map((v) => ({
        ...v,
        availability: availability[v.id] || { in_stock: false, stock_state: 'out_of_stock' },
      }));
    const sortedImages = [...(p.product_images ?? [])].sort((a, b) => a.sort_order - b.sort_order);
    const minPriceMinor =
      activeVariants.length > 0
        ? Math.min(...activeVariants.map((v) => Number(v.price_minor)))
        : null;
    return {
      ...p,
      variants: activeVariants,
      images: sortedImages,
      primaryImage: sortedImages.find((img) => img.is_primary) || sortedImages[0] || null,
      minPriceMinor,
    };
  });

  if (featuredOnly) {
    items = items.filter((p) => p.is_featured);
  }
  if (categorySlug) {
    items = items.filter((p) => p.category_id && matchingCategoryIds.has(p.category_id));
  }
  if (family) {
    items = items.filter((p) => (p.fragrance_family || '').toLowerCase() === family.toLowerCase());
  }
  if (sizeMl) {
    const mlNum = Number(sizeMl);
    items = items.filter((p) => p.variants.some((v) => v.volume_ml === mlNum));
  }
  if (search.trim()) {
    const q = search.trim().toLowerCase();
    items = items.filter((p) =>
      [
        p.name,
        p.subtitle,
        p.description,
        p.fragrance_family,
        p.top_notes,
        p.heart_notes,
        p.base_notes,
      ]
        .filter(Boolean)
        .some((field) => field.toLowerCase().includes(q)),
    );
  }

  items.sort((a, b) => {
    if (sort === 'price_asc') {
      return (
        (a.minPriceMinor ?? Number.MAX_SAFE_INTEGER) - (b.minPriceMinor ?? Number.MAX_SAFE_INTEGER)
      );
    }
    if (sort === 'price_desc') {
      return (b.minPriceMinor ?? -1) - (a.minPriceMinor ?? -1);
    }
    if (sort === 'name_asc') {
      return a.name.localeCompare(b.name);
    }
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  return items;
}

export async function searchPublicSuggestions(query) {
  if (!supabase) return [];
  const q = String(query ?? '').trim();
  if (q.length < 2) return [];
  const { data, error } = await supabase
    .from('products')
    .select('id, name, slug, fragrance_family')
    .eq('status', 'active')
    .or(
      `name.ilike.%${q}%,fragrance_family.ilike.%${q}%,top_notes.ilike.%${q}%,heart_notes.ilike.%${q}%,base_notes.ilike.%${q}%`,
    )
    .order('name', { ascending: true })
    .limit(6);
  if (error) return [];
  return data ?? [];
}

export async function getPublicProductBySlug(slug) {
  const client = ensureClient();
  const { data: product, error } = await client
    .from('products')
    .select(
      'id, category_id, name, slug, subtitle, description, fragrance_family, concentration, top_notes, heart_notes, base_notes, ingredients, usage_notes, seo_title, seo_description, is_featured, created_at, category:categories(id, name, slug), product_variants(id, sku, volume_ml, price_minor, mrp_minor, currency_code, is_active, sort_order), product_images(id, storage_path, alt_text, is_primary, sort_order)',
    )
    .eq('slug', slug)
    .eq('status', 'active')
    .maybeSingle();

  if (error) throw error;
  if (!product) return null;

  const [availability, reviewsRes] = await Promise.all([
    getAvailabilityMap(product.id),
    client
      .from('reviews')
      .select('id, author_name, rating, title, body, is_verified_purchase, created_at')
      .eq('product_id', product.id)
      .eq('status', 'approved')
      .order('created_at', { ascending: false }),
  ]);

  if (reviewsRes.error) throw reviewsRes.error;

  const variants = (product.product_variants ?? [])
    .filter((v) => v.is_active)
    .sort((a, b) => a.volume_ml - b.volume_ml)
    .map((v) => ({
      ...v,
      availability: availability[v.id] || { in_stock: false, stock_state: 'out_of_stock' },
    }));

  const images = [...(product.product_images ?? [])].sort((a, b) => a.sort_order - b.sort_order);

  return {
    ...product,
    variants,
    images,
    primaryImage: images.find((img) => img.is_primary) || images[0] || null,
    reviews: reviewsRes.data ?? [],
  };
}

export async function listApprovedReviews(limit = 6) {
  const client = ensureClient();
  const { data, error } = await client
    .from('reviews')
    .select(
      'id, author_name, rating, title, body, is_verified_purchase, created_at, product:products(name, slug)',
    )
    .eq('status', 'approved')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data ?? [];
}

export async function submitCustomerReview({ productId, rating, title, body }) {
  const client = ensureClient();
  const { data, error } = await client.rpc('submit_customer_review', {
    p_product_id: productId,
    p_rating: Number(rating),
    p_title: title || null,
    p_body: body,
  });
  if (error) throw error;
  return data;
}

export async function validateCoupon(code, subtotalMinor) {
  const client = ensureClient();
  const { data, error } = await client.rpc('validate_coupon_for_cart', {
    p_code: code,
    p_subtotal_minor: subtotalMinor,
  });
  if (error) throw error;
  return Array.isArray(data) ? data[0] : data;
}

export async function revalidateCartLines(rawLines) {
  if (!supabase || !rawLines || rawLines.length === 0) return [];
  const variantIds = [...new Set(rawLines.map((l) => l.variant_id).filter(Boolean))];
  if (variantIds.length === 0) return [];

  const [variantsRes, availability] = await Promise.all([
    supabase
      .from('product_variants')
      .select(
        'id, product_id, sku, volume_ml, price_minor, mrp_minor, currency_code, is_active, product:products(id, name, slug, status, product_images(storage_path, alt_text, is_primary, sort_order))',
      )
      .in('id', variantIds),
    getAvailabilityMap(null),
  ]);

  if (variantsRes.error) throw variantsRes.error;
  const byVariant = Object.fromEntries((variantsRes.data ?? []).map((v) => [v.id, v]));

  return rawLines.map((line) => {
    const v = byVariant[line.variant_id];
    const isPublished = Boolean(v && v.is_active && v.product && v.product.status === 'active');
    const stockInfo = availability[line.variant_id] || {
      in_stock: false,
      stock_state: 'out_of_stock',
    };
    const imgs = [...(v?.product?.product_images ?? [])].sort(
      (a, b) => a.sort_order - b.sort_order,
    );
    const primaryImg = imgs.find((i) => i.is_primary) || imgs[0] || null;
    const priceChanged =
      line.last_known_price_minor !== undefined &&
      line.last_known_price_minor !== null &&
      v &&
      Number(v.price_minor) !== Number(line.last_known_price_minor);

    return {
      variant_id: line.variant_id,
      quantity: Math.max(1, Math.min(20, Number(line.quantity) || 1)),
      gift_wrap: Boolean(line.gift_wrap),
      isValid: isPublished,
      inStock: isPublished && stockInfo.in_stock,
      stockState: stockInfo.stock_state,
      priceChanged,
      variant: v || null,
      product: v?.product || null,
      primaryImage: primaryImg,
      unitPriceMinor: v ? Number(v.price_minor) : 0,
    };
  });
}

export async function fetchCustomerWishlist(userId) {
  const client = ensureClient();
  const { data: wishlist, error } = await client
    .from('wishlists')
    .select('id, wishlist_items(product_id)')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return (wishlist?.wishlist_items ?? []).map((i) => i.product_id);
}

export async function ensureWishlistId(userId) {
  const client = ensureClient();
  const { data: existing, error: selErr } = await client
    .from('wishlists')
    .select('id')
    .eq('user_id', userId)
    .maybeSingle();
  if (selErr) throw selErr;
  if (existing) return existing.id;
  const { data: created, error: insErr } = await client
    .from('wishlists')
    .insert({ user_id: userId })
    .select('id')
    .single();
  if (insErr) throw insErr;
  return created.id;
}

export async function setWishlistProduct(userId, productId, shouldSave) {
  const client = ensureClient();
  const wishlistId = await ensureWishlistId(userId);
  if (shouldSave) {
    const { error } = await client
      .from('wishlist_items')
      .upsert(
        { wishlist_id: wishlistId, product_id: productId },
        { onConflict: 'wishlist_id,product_id' },
      );
    if (error) throw error;
  } else {
    const { error } = await client
      .from('wishlist_items')
      .delete()
      .eq('wishlist_id', wishlistId)
      .eq('product_id', productId);
    if (error) throw error;
  }
}

export async function fetchCustomerCart(userId) {
  const client = ensureClient();
  const { data: cart, error } = await client
    .from('carts')
    .select('id, cart_items(variant_id, quantity, gift_wrap)')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return cart?.cart_items ?? [];
}

export async function ensureCartId(userId) {
  const client = ensureClient();
  const { data: existing, error: selErr } = await client
    .from('carts')
    .select('id')
    .eq('user_id', userId)
    .maybeSingle();
  if (selErr) throw selErr;
  if (existing) return existing.id;
  const { data: created, error: insErr } = await client
    .from('carts')
    .insert({ user_id: userId })
    .select('id')
    .single();
  if (insErr) throw insErr;
  return created.id;
}

export async function upsertCustomerCartItem(userId, { variantId, quantity, giftWrap }) {
  const client = ensureClient();
  const cartId = await ensureCartId(userId);
  const { error } = await client.from('cart_items').upsert(
    {
      cart_id: cartId,
      variant_id: variantId,
      quantity: Math.max(1, Math.min(20, Number(quantity) || 1)),
      gift_wrap: Boolean(giftWrap),
    },
    { onConflict: 'cart_id,variant_id' },
  );
  if (error) throw error;
}

export async function deleteCustomerCartItem(userId, variantId) {
  const client = ensureClient();
  const cartId = await ensureCartId(userId);
  const { error } = await client
    .from('cart_items')
    .delete()
    .eq('cart_id', cartId)
    .eq('variant_id', variantId);
  if (error) throw error;
}

export async function updateOwnProfile(userId, { full_name, phone }) {
  const client = ensureClient();
  const { data, error } = await client
    .from('profiles')
    .update({ full_name: full_name || null, phone: phone || null })
    .eq('id', userId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function listOwnAddresses(userId) {
  const client = ensureClient();
  const { data, error } = await client
    .from('customer_addresses')
    .select('*')
    .eq('user_id', userId)
    .order('is_default', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function saveOwnAddress(userId, id, payload) {
  const client = ensureClient();
  if (payload.is_default) {
    await client.from('customer_addresses').update({ is_default: false }).eq('user_id', userId);
  }
  const row = {
    user_id: userId,
    label: payload.label || null,
    recipient_name: payload.recipient_name,
    phone: payload.phone,
    line1: payload.line1,
    line2: payload.line2 || null,
    city: payload.city,
    state: payload.state,
    postal_code: payload.postal_code,
    country_code: 'IN',
    is_default: Boolean(payload.is_default),
  };
  const res = id
    ? await client
        .from('customer_addresses')
        .update(row)
        .eq('id', id)
        .eq('user_id', userId)
        .select()
        .single()
    : await client.from('customer_addresses').insert(row).select().single();
  if (res.error) throw res.error;
  return res.data;
}

export async function deleteOwnAddress(userId, id) {
  const client = ensureClient();
  const { error } = await client
    .from('customer_addresses')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);
  if (error) throw error;
}

export async function listOwnOrders(userId) {
  const client = ensureClient();
  const { data, error } = await client
    .from('orders')
    .select('id, order_number, status, payment_status, currency_code, total_minor, placed_at')
    .eq('user_id', userId)
    .order('placed_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function getOwnOrderDetail(userId, orderId) {
  const client = ensureClient();
  const [orderRes, itemsRes, historyRes] = await Promise.all([
    client.from('orders').select('*').eq('id', orderId).eq('user_id', userId).maybeSingle(),
    client.from('order_items').select('*').eq('order_id', orderId),
    client
      .from('order_status_history')
      .select('*')
      .eq('order_id', orderId)
      .order('created_at', { ascending: false }),
  ]);
  if (orderRes.error) throw orderRes.error;
  if (!orderRes.data) return null;
  if (itemsRes.error) throw itemsRes.error;
  if (historyRes.error) throw historyRes.error;
  return {
    order: orderRes.data,
    items: itemsRes.data ?? [],
    history: historyRes.data ?? [],
  };
}
