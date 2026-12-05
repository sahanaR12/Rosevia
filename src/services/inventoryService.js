import { recordAudit, requireSupabase, unwrapData } from './adminClient';

export async function listInventoryBalances({ search = '', filter = 'all' } = {}) {
  const client = requireSupabase();
  const rows = unwrapData(
    await client
      .from('inventory_balances')
      .select('*, variant:product_variants(*, product:products(id, name, slug, status))')
      .order('updated_at', { ascending: false }),
  );

  return (rows ?? []).filter((row) => {
    const v = row.variant;
    if (!v) return false;
    if (
      filter === 'low_stock' &&
      !(row.stock_on_hand > 0 && row.stock_on_hand <= row.low_stock_threshold)
    ) {
      return false;
    }
    if (filter === 'out_of_stock' && row.stock_on_hand !== 0) {
      return false;
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const nameMatch = v.product?.name?.toLowerCase().includes(q);
      const skuMatch = v.sku?.toLowerCase().includes(q);
      return Boolean(nameMatch || skuMatch);
    }
    return true;
  });
}

export async function listInventoryMovements({ limit = 50 } = {}) {
  const client = requireSupabase();
  return unwrapData(
    await client
      .from('inventory_movements')
      .select('*, variant:product_variants(sku, volume_ml, product:products(name))')
      .order('created_at', { ascending: false })
      .limit(limit),
  );
}

export async function adjustVariantStock({
  variantId,
  deltaQty,
  movementType,
  reason,
  referenceNote = null,
}) {
  const client = requireSupabase();
  return unwrapData(
    await client.rpc('adjust_variant_stock', {
      p_variant_id: variantId,
      p_delta_qty: deltaQty,
      p_movement_type: movementType,
      p_reason: reason,
      p_reference_note: referenceNote,
    }),
  );
}

export async function updateLowStockThreshold(variantId, threshold) {
  const client = requireSupabase();
  const updated = unwrapData(
    await client
      .from('inventory_balances')
      .update({ low_stock_threshold: threshold })
      .eq('variant_id', variantId)
      .select()
      .single(),
  );
  await recordAudit({
    action: 'inventory.threshold_update',
    entityType: 'product_variant',
    entityId: variantId,
    summary: `Updated low-stock threshold to ${threshold}`,
  });
  return updated;
}

export async function listSuppliers({ search = '' } = {}) {
  const client = requireSupabase();
  let query = client.from('suppliers').select('*').order('business_name', { ascending: true });
  if (search.trim()) {
    const q = search.trim();
    query = query.or(`business_name.ilike.%${q}%,contact_name.ilike.%${q}%,city.ilike.%${q}%`);
  }
  return unwrapData(await query);
}

export async function saveSupplier(id, payload) {
  const client = requireSupabase();
  const row = {
    business_name: payload.business_name,
    supplier_type: payload.supplier_type,
    contact_name: payload.contact_name || null,
    email: payload.email || null,
    phone: payload.phone || null,
    city: payload.city || null,
    state: payload.state || null,
    notes: payload.notes || null,
    is_active: Boolean(payload.is_active),
  };

  const saved = id
    ? unwrapData(await client.from('suppliers').update(row).eq('id', id).select().single())
    : unwrapData(await client.from('suppliers').insert(row).select().single());

  await recordAudit({
    action: id ? 'supplier.update' : 'supplier.create',
    entityType: 'supplier',
    entityId: saved.id,
    summary: `${id ? 'Updated' : 'Created'} supplier "${saved.business_name}"`,
  });

  return saved;
}
