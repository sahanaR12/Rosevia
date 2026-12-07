import { buildCorsHeaders, jsonResponse } from '../_shared/cors.ts';
import { createRazorpayRefund } from '../_shared/razorpay.ts';
import { getServiceSupabase, requireOwnerUser } from '../_shared/supabaseAdmin.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: buildCorsHeaders(req) });
  }
  if (req.method !== 'POST') {
    return jsonResponse(req, { error: 'Method not allowed' }, 405);
  }

  try {
    const admin = getServiceSupabase();
    const owner = await requireOwnerUser(req, admin);
    const body = await req.json();
    const { orderId, amountMinor, reason = '' } = body;
    const requestedMinor = Number(amountMinor);

    if (!orderId || !Number.isSafeInteger(requestedMinor) || requestedMinor <= 0) {
      return jsonResponse(
        req,
        { error: 'Valid orderId and positive integer amountMinor are required.' },
        400,
      );
    }

    const { data: order } = await admin.from('orders').select('*').eq('id', orderId).maybeSingle();
    if (!order || !['paid', 'partially_refunded'].includes(order.payment_status)) {
      return jsonResponse(req, { error: 'Order is not eligible for refund.' }, 400);
    }

    const { data: capturedPayment } = await admin
      .from('payment_records')
      .select('*')
      .eq('order_id', order.id)
      .eq('status', 'paid')
      .not('razorpay_payment_id', 'is', null)
      .maybeSingle();

    if (!capturedPayment) {
      return jsonResponse(
        req,
        { error: 'No captured Razorpay payment found for this order.' },
        404,
      );
    }

    const { data: priorRefunds } = await admin
      .from('refunds')
      .select('amount_minor, status')
      .eq('payment_record_id', capturedPayment.id)
      .in('status', ['pending', 'processed']);

    const alreadyRefunded = (priorRefunds ?? []).reduce(
      (s, r) => s + Number(r.amount_minor || 0),
      0,
    );
    const refundableBalance = Number(capturedPayment.amount_minor) - alreadyRefunded;

    if (requestedMinor > refundableBalance) {
      return jsonResponse(
        req,
        {
          error: `Requested refund exceeds refundable balance (${refundableBalance} minor units).`,
        },
        400,
      );
    }

    const rzpRefund = await createRazorpayRefund(capturedPayment.razorpay_payment_id, {
      amount: requestedMinor,
      notes: { internal_order_id: order.id, reason: String(reason).slice(0, 200) },
    });

    const refundStatus = rzpRefund.status === 'processed' ? 'processed' : 'pending';
    const { data: refundRow, error: refErr } = await admin
      .from('refunds')
      .insert({
        order_id: order.id,
        payment_record_id: capturedPayment.id,
        razorpay_refund_id: rzpRefund.id,
        amount_minor: requestedMinor,
        currency_code: order.currency_code,
        reason: String(reason).trim() || null,
        status: refundStatus,
        initiated_by: owner.id,
        provider_response: { id: rzpRefund.id, status: rzpRefund.status },
        processed_at: refundStatus === 'processed' ? new Date().toISOString() : null,
      })
      .select()
      .single();

    if (refErr) {
      return jsonResponse(req, { error: refErr.message }, 500);
    }

    const newTotalRefunded = alreadyRefunded + requestedMinor;
    const nextPaymentStatus =
      newTotalRefunded >= Number(capturedPayment.amount_minor) ? 'refunded' : 'partially_refunded';

    await admin.from('orders').update({ payment_status: nextPaymentStatus }).eq('id', order.id);

    await admin.from('audit_logs').insert({
      actor_user_id: owner.id,
      actor_email: owner.email ?? null,
      action: 'payment.refund_initiated',
      entity_type: 'order',
      entity_id: order.id,
      summary: `Initiated refund ${rzpRefund.id} for ${requestedMinor} ${order.currency_code}`,
    });

    return jsonResponse(req, { refund: refundRow, paymentStatus: nextPaymentStatus });
  } catch (err) {
    if (err instanceof Response) return err;
    return jsonResponse(req, { error: err instanceof Error ? err.message : 'Internal error' }, 500);
  }
});
