import { buildCorsHeaders, jsonResponse } from '../_shared/cors.ts';
import { sha256Hex } from '../_shared/crypto.ts';
import { fetchRazorpayOrderPayments } from '../_shared/razorpay.ts';
import { getAuthenticatedUser, getServiceSupabase } from '../_shared/supabaseAdmin.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: buildCorsHeaders(req) });
  }
  if (req.method !== 'POST') {
    return jsonResponse(req, { error: 'Method not allowed' }, 405);
  }

  try {
    const body = await req.json();
    const { orderId } = body;
    if (!orderId) {
      return jsonResponse(req, { error: 'orderId is required.' }, 400);
    }

    const admin = getServiceSupabase();
    const user = await getAuthenticatedUser(req);

    const { data: order, error: ordErr } = await admin
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .maybeSingle();

    if (ordErr || !order) {
      return jsonResponse(req, { error: 'Order not found.' }, 404);
    }

    // Authorize owner, owning customer, or guest token holder
    let isOwner = false;
    if (user) {
      const { data: roleRow } = await admin
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .maybeSingle();
      isOwner = roleRow?.role === 'owner';
      if (!isOwner && order.user_id !== user.id) {
        return jsonResponse(req, { error: 'Forbidden' }, 403);
      }
    } else {
      const guestToken = req.headers.get('x-guest-token') ?? body.guestAccessToken ?? '';
      const tokenHash = guestToken ? await sha256Hex(guestToken) : '';
      if (!tokenHash || tokenHash !== order.guest_access_token_hash) {
        return jsonResponse(req, { error: 'Forbidden' }, 403);
      }
    }

    if (order.payment_status === 'paid') {
      return jsonResponse(req, {
        reconciled: true,
        paymentStatus: 'paid',
        orderStatus: order.status,
      });
    }

    const { data: attempts } = await admin
      .from('payment_records')
      .select('*')
      .eq('order_id', order.id)
      .not('razorpay_order_id', 'is', null)
      .order('created_at', { ascending: false });

    for (const attempt of attempts ?? []) {
      const rzpList = await fetchRazorpayOrderPayments(attempt.razorpay_order_id);
      const captured = (rzpList?.items ?? []).find(
        (p: { status: string; amount: number; currency: string }) =>
          p.status === 'captured' &&
          Number(p.amount) === Number(order.total_minor) &&
          String(p.currency).toUpperCase() === String(order.currency_code).toUpperCase(),
      );
      if (captured) {
        const { data: updated } = await admin.rpc('record_verified_razorpay_payment', {
          p_order_id: order.id,
          p_razorpay_order_id: attempt.razorpay_order_id,
          p_razorpay_payment_id: captured.id,
          p_method: String(captured.method ?? 'upi'),
          p_amount_minor: Number(captured.amount),
          p_currency_code: String(captured.currency),
          p_metadata: { source: 'reconciliation' },
        });
        return jsonResponse(req, { reconciled: true, paymentStatus: 'paid', order: updated });
      }
    }

    return jsonResponse(req, {
      reconciled: false,
      paymentStatus: order.payment_status,
      orderStatus: order.status,
    });
  } catch (err) {
    return jsonResponse(req, { error: err instanceof Error ? err.message : 'Internal error' }, 500);
  }
});
