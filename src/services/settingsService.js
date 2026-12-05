import { recordAudit, requireSupabase, unwrapData } from './adminClient';

export async function listContentBlocks() {
  const client = requireSupabase();
  return unwrapData(
    await client
      .from('content_blocks')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false }),
  );
}

export async function saveContentBlock(id, payload) {
  const client = requireSupabase();
  const { data: userResult } = await client.auth.getUser();
  const row = {
    section_key: payload.section_key,
    internal_title: payload.internal_title,
    content_type: payload.content_type,
    heading: payload.heading || null,
    body_text: payload.body_text || null,
    cta_label: payload.cta_label || null,
    cta_url: payload.cta_url || null,
    image_storage_path: payload.image_storage_path || null,
    alt_text: payload.alt_text || null,
    sort_order: Number(payload.sort_order) || 0,
    is_active: Boolean(payload.is_active),
    updated_by: userResult?.user?.id ?? null,
  };

  const saved = id
    ? unwrapData(await client.from('content_blocks').update(row).eq('id', id).select().single())
    : unwrapData(await client.from('content_blocks').insert(row).select().single());

  await recordAudit({
    action: id ? 'content_block.update' : 'content_block.create',
    entityType: 'content_block',
    entityId: saved.id,
    summary: `${id ? 'Updated' : 'Created'} content block "${saved.internal_title}"`,
  });

  return saved;
}

export async function listTaxConfigurations() {
  const client = requireSupabase();
  return unwrapData(
    await client.from('tax_configurations').select('*').order('created_at', { ascending: false }),
  );
}

export async function listShippingSettings() {
  const client = requireSupabase();
  return unwrapData(
    await client.from('shipping_settings').select('*').order('created_at', { ascending: false }),
  );
}

export async function listAuditLogs({ limit = 60 } = {}) {
  const client = requireSupabase();
  return unwrapData(
    await client
      .from('audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit),
  );
}

export async function listNotifications() {
  const client = requireSupabase();
  return unwrapData(
    await client
      .from('admin_notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50),
  );
}

export async function markNotificationRead(id) {
  const client = requireSupabase();
  return unwrapData(
    await client
      .from('admin_notifications')
      .update({ is_read: true })
      .eq('id', id)
      .select()
      .single(),
  );
}
