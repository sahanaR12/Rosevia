import { recordAudit, requireSupabase, unwrapData } from './adminClient';

export async function getStoreSettings() {
  const client = requireSupabase();
  return unwrapData(await client.from('store_settings').select('*').eq('id', 1).maybeSingle());
}

export async function updateStoreSettings(payload) {
  const client = requireSupabase();
  const { data: userResult } = await client.auth.getUser();
  const updated = unwrapData(
    await client
      .from('store_settings')
      .update({
        brand_name: payload.brand_name,
        website_name: payload.website_name,
        tagline: payload.tagline,
        logo_storage_path: payload.logo_storage_path || null,
        public_brand_bio: payload.public_brand_bio || null,
        support_email: payload.support_email || null,
        support_phone: payload.support_phone || null,
        operating_region: payload.operating_region,
        updated_by: userResult?.user?.id ?? null,
      })
      .eq('id', 1)
      .select()
      .single(),
  );

  await recordAudit({
    action: 'store_settings.update',
    entityType: 'store_settings',
    entityId: '1',
    summary: 'Updated ROSÉVIA brand and store profile settings',
  });

  return updated;
}

export async function listCategories() {
  const client = requireSupabase();
  return unwrapData(
    await client
      .from('categories')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('name', { ascending: true }),
  );
}

export async function saveCategory(id, payload) {
  const client = requireSupabase();
  const row = {
    name: payload.name,
    slug: payload.slug,
    parent_id: payload.parent_id || null,
    description: payload.description || null,
    sort_order: Number(payload.sort_order) || 0,
    is_active: Boolean(payload.is_active),
    is_visible: Boolean(payload.is_visible),
  };

  const saved = id
    ? unwrapData(await client.from('categories').update(row).eq('id', id).select().single())
    : unwrapData(await client.from('categories').insert(row).select().single());

  await recordAudit({
    action: id ? 'category.update' : 'category.create',
    entityType: 'category',
    entityId: saved.id,
    summary: `${id ? 'Updated' : 'Created'} category "${saved.name}"`,
  });

  return saved;
}

export async function listProducts({ search = '', status = 'all', page = 1, pageSize = 10 } = {}) {
  const client = requireSupabase();
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = client
    .from('products')
    .select(
      '*, category:categories(id, name), product_variants(*, inventory_balances(*)), product_images(*)',
      { count: 'exact' },
    )
    .order('created_at', { ascending: false })
    .range(from, to);

  if (status && status !== 'all') {
    query = query.eq('status', status);
  }
  if (search.trim()) {
    const term = search.trim();
    query = query.or(`name.ilike.%${term}%,slug.ilike.%${term}%,fragrance_family.ilike.%${term}%`);
  }

  const { data, error, count } = await query;
  if (error) throw error;
  return { items: data ?? [], totalCount: count ?? 0 };
}

export async function saveProduct(id, payload) {
  const client = requireSupabase();
  const { data: userResult } = await client.auth.getUser();
  const row = {
    name: payload.name,
    slug: payload.slug,
    category_id: payload.category_id || null,
    subtitle: payload.subtitle || null,
    description: payload.description || null,
    fragrance_family: payload.fragrance_family || null,
    concentration: payload.concentration || null,
    top_notes: payload.top_notes || null,
    heart_notes: payload.heart_notes || null,
    base_notes: payload.base_notes || null,
    ingredients: payload.ingredients || null,
    usage_notes: payload.usage_notes || null,
    seo_title: payload.seo_title || null,
    seo_description: payload.seo_description || null,
    status: payload.status,
    is_featured: Boolean(payload.is_featured),
  };

  const saved = id
    ? unwrapData(await client.from('products').update(row).eq('id', id).select().single())
    : unwrapData(
        await client
          .from('products')
          .insert({ ...row, created_by: userResult?.user?.id ?? null })
          .select()
          .single(),
      );

  await recordAudit({
    action: id ? 'product.update' : 'product.create',
    entityType: 'product',
    entityId: saved.id,
    summary: `${id ? 'Updated' : 'Created'} product "${saved.name}" (${saved.status})`,
  });

  return saved;
}

export async function updateProductStatus(id, status, name) {
  const client = requireSupabase();
  const updated = unwrapData(
    await client.from('products').update({ status }).eq('id', id).select().single(),
  );

  await recordAudit({
    action: 'product.status_change',
    entityType: 'product',
    entityId: id,
    summary: `Changed status of "${name}" to ${status}`,
  });

  return updated;
}

export async function saveVariant(productId, variantId, row) {
  const client = requireSupabase();
  const payload = {
    product_id: productId,
    volume_ml: row.volume_ml,
    sku: row.sku,
    barcode: row.barcode || null,
    price_minor: row.price_minor,
    mrp_minor: row.mrp_minor ?? null,
    currency_code: row.currency_code || 'INR',
    is_active: Boolean(row.is_active),
  };

  const saved = variantId
    ? unwrapData(
        await client.from('product_variants').update(payload).eq('id', variantId).select().single(),
      )
    : unwrapData(await client.from('product_variants').insert(payload).select().single());

  await recordAudit({
    action: variantId ? 'variant.update' : 'variant.create',
    entityType: 'product_variant',
    entityId: saved.id,
    summary: `${variantId ? 'Updated' : 'Created'} ${saved.volume_ml} ml variant (${saved.sku})`,
  });

  return saved;
}

export async function addProductImage({ productId, storagePath, altText, isPrimary, sortOrder }) {
  const client = requireSupabase();
  const inserted = unwrapData(
    await client
      .from('product_images')
      .insert({
        product_id: productId,
        storage_path: storagePath,
        alt_text: altText || '',
        is_primary: false,
        sort_order: sortOrder,
      })
      .select()
      .single(),
  );

  if (isPrimary) {
    return unwrapData(await client.rpc('set_primary_product_image', { p_image_id: inserted.id }));
  }
  return inserted;
}

export async function setPrimaryProductImage(imageId) {
  const client = requireSupabase();
  return unwrapData(await client.rpc('set_primary_product_image', { p_image_id: imageId }));
}

export async function updateImageSortOrder(imageId, sortOrder) {
  const client = requireSupabase();
  return unwrapData(
    await client
      .from('product_images')
      .update({ sort_order: sortOrder })
      .eq('id', imageId)
      .select()
      .single(),
  );
}

export async function removeProductImage(imageId) {
  const client = requireSupabase();
  const { error } = await client.from('product_images').delete().eq('id', imageId);
  if (error) throw error;
}
