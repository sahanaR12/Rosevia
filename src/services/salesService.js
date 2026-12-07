import { recordAudit, requireSupabase, unwrapData } from './adminClient';

export async function getDashboardMetrics() {
  const client = requireSupabase();

  const [productsRes, balancesRes, ordersRes, reviewsRes, auditRes] = await Promise.all([
    client.from('products').select('id, status'),
    client.from('inventory_balances').select('stock_on_hand, low_stock_threshold'),
    client
      .from('orders')
      .select(
        'id, order_number, customer_name, status, payment_status, total_minor, currency_code, placed_at',
      )
      .order('placed_at', { ascending: false }),
    client.from('reviews').select('id, status').eq('status', 'pending'),
    client.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(8),
  ]);

  if (productsRes.error) throw productsRes.error;
  if (balancesRes.error) throw balancesRes.error;
  if (ordersRes.error) throw ordersRes.error;
  if (reviewsRes.error) throw reviewsRes.error;
  if (auditRes.error) throw auditRes.error;

  const products = productsRes.data ?? [];
  const balances = balancesRes.data ?? [];
  const orders = ordersRes.data ?? [];

  // Qualifying sales: paid orders not cancelled/refunded
  const qualifyingPaidOrders = orders.filter(
    (o) => o.payment_status === 'paid' && !['cancelled', 'refunded'].includes(o.status),
  );
  const totalSalesMinor = qualifyingPaidOrders.reduce(
    (sum, o) => sum + Number(o.total_minor || 0),
    0,
  );

  const ordersByStatus = orders.reduce((acc, o) => {
    acc[o.status] = (acc[o.status] || 0) + 1;
    return acc;
  }, {});

  return {
    totalProducts: products.length,
    activeProducts: products.filter((p) => p.status === 'active').length,
    lowStockCount: balances.filter(
      (b) => b.stock_on_hand > 0 && b.stock_on_hand <= b.low_stock_threshold,
    ).length,
    outOfStockCount: balances.filter((b) => b.stock_on_hand === 0).length,
    totalOrders: orders.length,
    totalSalesMinor,
    ordersByStatus,
    pendingReviewsCount: (reviewsRes.data ?? []).length,
    recentOrders: orders.slice(0, 5),
    recentActivity: auditRes.data ?? [],
  };
}

export async function listOrders({ search = '', status = 'all', page = 1, pageSize = 10 } = {}) {
  const client = requireSupabase();
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = client
    .from('orders')
    .select('*', { count: 'exact' })
    .order('placed_at', { ascending: false })
    .range(from, to);

  if (status && status !== 'all') {
    query = query.eq('status', status);
  }
  if (search.trim()) {
    const q = search.trim();
    query = query.or(
      `order_number.ilike.%${q}%,customer_name.ilike.%${q}%,customer_email.ilike.%${q}%`,
    );
  }

  const { data, error, count } = await query;
  if (error) throw error;
  return { items: data ?? [], totalCount: count ?? 0 };
}

export async function getOrderDetail(orderId) {
  const client = requireSupabase();
  const [order, items, history, payments, invoices, refunds, shipments] = await Promise.all([
    client.from('orders').select('*').eq('id', orderId).single(),
    client.from('order_items').select('*').eq('order_id', orderId),
    client
      .from('order_status_history')
      .select('*')
      .eq('order_id', orderId)
      .order('created_at', { ascending: false }),
    client
      .from('payment_records')
      .select('*')
      .eq('order_id', orderId)
      .order('created_at', { ascending: false }),
    client.from('invoices').select('*').eq('order_id', orderId),
    client
      .from('refunds')
      .select('*')
      .eq('order_id', orderId)
      .order('created_at', { ascending: false }),
    client
      .from('shipments')
      .select('*')
      .eq('order_id', orderId)
      .order('created_at', { ascending: false }),
  ]);

  if (order.error) throw order.error;
  if (items.error) throw items.error;
  if (history.error) throw history.error;
  if (payments.error) throw payments.error;
  if (invoices.error) throw invoices.error;
  if (refunds.error && refunds.error.code !== '42P01') throw refunds.error;
  if (shipments.error && shipments.error.code !== '42P01') throw shipments.error;

  return {
    order: order.data,
    items: items.data ?? [],
    history: history.data ?? [],
    payments: payments.data ?? [],
    invoices: invoices.data ?? [],
    refunds: refunds.data ?? [],
    shipments: shipments.data ?? [],
  };
}

export async function upsertOrderShipment({
  orderId,
  carrierName,
  trackingNumber,
  trackingUrl,
  status,
  notes,
}) {
  const client = requireSupabase();
  const { data: userRes } = await client.auth.getUser();
  const row = {
    order_id: orderId,
    carrier_name: carrierName || null,
    tracking_number: trackingNumber || null,
    tracking_url: trackingUrl || null,
    status: status || 'pending',
    notes: notes || null,
    dispatched_at: status === 'dispatched' ? new Date().toISOString() : undefined,
    delivered_at: status === 'delivered' ? new Date().toISOString() : undefined,
    updated_by: userRes?.user?.id ?? null,
  };
  const saved = unwrapData(await client.from('shipments').insert(row).select().single());
  await recordAudit({
    action: 'shipment.update',
    entityType: 'order',
    entityId: orderId,
    summary: `Recorded shipment status "${saved.status}"${saved.tracking_number ? ` (${saved.tracking_number})` : ''}`,
  });
  return saved;
}

export async function transitionOrderStatus({ orderId, toStatus, note = null }) {
  const client = requireSupabase();
  return unwrapData(
    await client.rpc('transition_order_status', {
      p_order_id: orderId,
      p_to_status: toStatus,
      p_note: note,
    }),
  );
}

export async function listCustomers({ search = '' } = {}) {
  const client = requireSupabase();
  let query = client
    .from('profiles')
    .select('id, email, full_name, phone, created_at')
    .order('created_at', { ascending: false });

  if (search.trim()) {
    const q = search.trim();
    query = query.or(`full_name.ilike.%${q}%,email.ilike.%${q}%`);
  }

  const [profiles, orders] = await Promise.all([
    query,
    client.from('orders').select('id, user_id, total_minor, placed_at'),
  ]);

  if (profiles.error) throw profiles.error;
  if (orders.error) throw orders.error;

  const orderMap = {};
  for (const order of orders.data ?? []) {
    if (!order.user_id) continue;
    if (!orderMap[order.user_id]) {
      orderMap[order.user_id] = { count: 0, totalMinor: 0, lastOrderAt: null };
    }
    orderMap[order.user_id].count += 1;
    orderMap[order.user_id].totalMinor += Number(order.total_minor || 0);
    if (
      !orderMap[order.user_id].lastOrderAt ||
      order.placed_at > orderMap[order.user_id].lastOrderAt
    ) {
      orderMap[order.user_id].lastOrderAt = order.placed_at;
    }
  }

  return (profiles.data ?? []).map((p) => ({
    ...p,
    orderCount: orderMap[p.id]?.count ?? 0,
    totalSpendMinor: orderMap[p.id]?.totalMinor ?? 0,
    lastOrderAt: orderMap[p.id]?.lastOrderAt ?? null,
  }));
}

export async function listReviews({ status = 'all' } = {}) {
  const client = requireSupabase();
  let query = client
    .from('reviews')
    .select('*, product:products(id, name)')
    .order('created_at', { ascending: false });
  if (status !== 'all') {
    query = query.eq('status', status);
  }
  return unwrapData(await query);
}

export async function moderateReview(reviewId, status) {
  const client = requireSupabase();
  const { data: userResult } = await client.auth.getUser();
  const updated = unwrapData(
    await client
      .from('reviews')
      .update({
        status,
        moderated_by: userResult?.user?.id ?? null,
        moderated_at: new Date().toISOString(),
      })
      .eq('id', reviewId)
      .select()
      .single(),
  );

  await recordAudit({
    action: 'review.moderate',
    entityType: 'review',
    entityId: reviewId,
    summary: `Moderated review to ${status}`,
  });

  return updated;
}

export async function listCoupons() {
  const client = requireSupabase();
  return unwrapData(
    await client.from('coupons').select('*').order('created_at', { ascending: false }),
  );
}

export async function saveCoupon(id, payload) {
  const client = requireSupabase();
  const row = {
    code: payload.code,
    description: payload.description || null,
    discount_type: payload.discount_type,
    discount_value: payload.discount_value,
    min_order_minor: payload.min_order_minor,
    usage_limit: payload.usage_limit,
    starts_at: payload.starts_at || null,
    ends_at: payload.ends_at || null,
    is_active: Boolean(payload.is_active),
  };

  const saved = id
    ? unwrapData(await client.from('coupons').update(row).eq('id', id).select().single())
    : unwrapData(await client.from('coupons').insert(row).select().single());

  await recordAudit({
    action: id ? 'coupon.update' : 'coupon.create',
    entityType: 'coupon',
    entityId: saved.id,
    summary: `${id ? 'Updated' : 'Created'} coupon ${saved.code}`,
  });

  return saved;
}

export async function listInvoices() {
  const client = requireSupabase();
  return unwrapData(
    await client
      .from('invoices')
      .select('*, order:orders(order_number, customer_name)')
      .order('created_at', { ascending: false }),
  );
}
