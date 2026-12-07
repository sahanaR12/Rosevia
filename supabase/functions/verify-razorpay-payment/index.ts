import { buildCorsHeaders, jsonResponse } from '../_shared/cors.ts';
import { sha256Hex, verifyRazorpayCheckoutSignature } from '../_shared/crypto.ts';
import { fetchRazorpayPayment, getRazorpayCredentials } from '../_shared/razorpay.ts';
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
    const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = body;
    if (!orderId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return jsonResponse(req, { error: 'Missing required payment verification fields.' }, 400);
    }

    const admin = getServiceSupabase();
    const user = await getAuthenticatedUser(req);
    const { keySecret } = getRazorpayCredentials();

    const { data: order, error: ordErr } = await admin
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .maybeSingle();

    if (ordErr || !order) {
      return jsonResponse(req, { error: 'Order not found.' }, 404);
    }

    if (order.user_id) {
      if (!user || user.id !== order.user_id) {
        return jsonResponse(req, { error: 'Forbidden' }, 403);
      }
    } else {
      const guestToken = req.headers.get('x-guest-token') ?? body.guestAccessToken ?? '';
      const tokenHash = guestToken ? await sha256Hex(guestToken) : '';
      if (!tokenHash || tokenHash !== order.guest_access_token_hash) {
        return jsonResponse(req, { error: 'Forbidden' }, 403);
      }
    }

    const { data: paymentRow } = await admin
      .from('payment_records')
      .select('*')
      .eq('order_id', order.id)
      .eq('razorpay_order_id', razorpayOrderId)
      .maybeSingle();

    if (!paymentRow) {
      return jsonResponse(
        req,
        { error: 'Razorpay order ID does not match this internal order.' },
        400,
      );
    }

    const sigOk = await verifyRazorpayCheckoutSignature(
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      keySecret,
    );
    if (!sigOk) {
      return jsonResponse(req, { error: 'Invalid payment signature.' }, 400);
    }

    // Fetch authoritative payment state directly from Razorpay API
    const rzpPayment = await fetchRazorpayPayment(razorpayPaymentId);
    if (rzpPayment.order_id !== razorpayOrderId) {
      return jsonResponse(
        req,
        { error: 'Payment does not belong to the expected Razorpay order.' },
        400,
      );
    }
    if (
      Number(rzpPayment.amount) !== Number(order.total_minor) ||
      String(rzpPayment.currency).toUpperCase() !== String(order.currency_code).toUpperCase()
    ) {
      return jsonResponse(req, { error: 'Payment amount or currency mismatch.' }, 400);
    }

    if (rzpPayment.status === 'authorized') {
      await admin
        .from('payment_records')
        .update({
          razorpay_payment_id: razorpayPaymentId,
          provider_reference: razorpayPaymentId,
          status: 'authorized',
        })
        .eq('id', paymentRow.id);
      return jsonResponse(req, {
        verified: false,
        paymentStatus: 'authorized',
        orderStatus: order.status,
      });
    }

    if (rzpPayment.status !== 'captured') {
      return jsonResponse(
        req,
        { verified: false, paymentStatus: rzpPayment.status, orderStatus: order.status },
        409,
      );
    }

    const { data: updatedOrder, error: rpcErr } = await admin.rpc(
      'record_verified_razorpay_payment',
      {
        p_order_id: order.id,
        p_razorpay_order_id: razorpayOrderId,
        p_razorpay_payment_id: razorpayPaymentId,
        p_method: String(rzpPayment.method ?? 'upi'),
        p_amount_minor: Number(rzpPayment.amount),
        p_currency_code: String(rzpPayment.currency),
        p_metadata: {
          razorpay_status: rzpPayment.status,
          method: rzpPayment.method ?? null,
          vpa: rzpPayment.vpa ?? null,
          bank: rzpPayment.bank ?? null,
          wallet: rzpPayment.wallet ?? null,
        },
      },
    );

    if (rpcErr) {
      return jsonResponse(req, { error: rpcErr.message }, 500);
    }

    // Idempotent invoice/receipt creation (non-statutory unless GST configured)
    const { data: existingInv } = await admin
      .from('invoices')
      .select('id, invoice_number')
      .eq('order_id', order.id)
      .maybeSingle();

    if (!existingInv) {
      const { data: invNumber } = await admin.rpc('next_invoice_number');
      const taxActive = Boolean(order.tax_snapshot?.tax_active);
      await admin.from('invoices').insert({
        order_id: order.id,
        user_id: order.user_id,
        invoice_number: invNumber ?? `RSV-${order.order_number}`,
        status: taxActive ? 'issued_gst' : 'issued_non_statutory',
        is_non_statutory: !taxActive,
        is_gst_compliant: taxActive,
        currency_code: order.currency_code,
        subtotal_minor: order.subtotal_minor,
        discount_minor: order.discount_minor,
        tax_minor: order.tax_minor,
        shipping_minor: order.shipping_minor,
        total_minor: order.total_minor,
        tax_breakdown_snapshot: order.tax_snapshot,
        issued_at: new Date().toISOString(),
      });
    }

    await admin.from('notification_outbox').upsert(
      {
        idempotency_key: `order_confirmed:${order.id}`,
        order_id: order.id,
        recipient_email: order.customer_email,
        event_type: 'order.confirmed',
        payload: { order_number: order.order_number, total_minor: order.total_minor },
        status: 'pending',
      },
      { onConflict: 'idempotency_key', ignoreDuplicates: true },
    );

    return jsonResponse(req, {
      verified: true,
      order: updatedOrder,
      paymentStatus: 'paid',
    });
  } catch (err) {
    return jsonResponse(req, { error: err instanceof Error ? err.message : 'Internal error' }, 500);
  }
});
