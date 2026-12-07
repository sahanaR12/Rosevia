import { jsonResponse } from '../_shared/cors.ts';
import { sha256Hex, verifyRazorpayWebhookSignature } from '../_shared/crypto.ts';
import { getServiceSupabase } from '../_shared/supabaseAdmin.ts';

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return jsonResponse(req, { error: 'Method not allowed' }, 405);
  }

  const webhookSecret = Deno.env.get('RAZORPAY_WEBHOOK_SECRET')?.trim();
  if (!webhookSecret) {
    return jsonResponse(req, { error: 'Webhook secret not configured.' }, 500);
  }

  const rawBody = await req.text();
  const signature = req.headers.get('x-razorpay-signature') ?? '';
  const eventId = req.headers.get('x-razorpay-event-id') ?? null;

  const sigValid = await verifyRazorpayWebhookSignature(rawBody, signature, webhookSecret);
  if (!sigValid) {
    return jsonResponse(req, { error: 'Invalid webhook signature' }, 401);
  }

  const payload = JSON.parse(rawBody);
  const eventType = String(payload?.event ?? 'unknown');
  const dedupKey = eventId || (await sha256Hex(`${eventType}:${rawBody}`));
  const admin = getServiceSupabase();

  // Idempotent insert into webhook_events
  const { error: logErr } = await admin.from('webhook_events').insert({
    provider: 'razorpay',
    provider_event_id: eventId,
    dedup_key: dedupKey,
    event_type: eventType,
    signature_valid: true,
    processing_status: 'received',
    payload_summary: {
      event: eventType,
      account_id: payload?.account_id ?? null,
      created_at: payload?.created_at ?? null,
    },
  });

  if (logErr) {
    if (logErr.code === '23505') {
      return jsonResponse(req, { received: true, duplicate: true }, 200);
    }
    return jsonResponse(req, { error: logErr.message }, 500);
  }

  try {
    const paymentEntity = payload?.payload?.payment?.entity;
    const refundEntity = payload?.payload?.refund?.entity;

    if (eventType === 'payment.captured' && paymentEntity) {
      const { data: pr } = await admin
        .from('payment_records')
        .select('id, order_id, razorpay_order_id')
        .eq('razorpay_order_id', paymentEntity.order_id)
        .maybeSingle();

      if (pr) {
        await admin.rpc('record_verified_razorpay_payment', {
          p_order_id: pr.order_id,
          p_razorpay_order_id: paymentEntity.order_id,
          p_razorpay_payment_id: paymentEntity.id,
          p_method: String(paymentEntity.method ?? 'upi'),
          p_amount_minor: Number(paymentEntity.amount),
          p_currency_code: String(paymentEntity.currency),
          p_metadata: { source: 'webhook', razorpay_status: paymentEntity.status },
        });
      }
    } else if (eventType === 'payment.failed' && paymentEntity) {
      const { data: pr } = await admin
        .from('payment_records')
        .select('id, status')
        .eq('razorpay_order_id', paymentEntity.order_id)
        .maybeSingle();

      // Never downgrade a captured/paid payment
      if (pr && pr.status !== 'paid') {
        await admin
          .from('payment_records')
          .update({
            razorpay_payment_id: paymentEntity.id,
            status: 'failed',
            failure_code: paymentEntity.error_code ?? null,
            failure_description: paymentEntity.error_description ?? null,
          })
          .eq('id', pr.id);
      }
    } else if (
      (eventType === 'refund.processed' || eventType === 'refund.failed') &&
      refundEntity
    ) {
      const nextStatus = eventType === 'refund.processed' ? 'processed' : 'failed';
      await admin
        .from('refunds')
        .update({
          status: nextStatus,
          processed_at: nextStatus === 'processed' ? new Date().toISOString() : null,
        })
        .eq('razorpay_refund_id', refundEntity.id);
    }

    await admin
      .from('webhook_events')
      .update({ processing_status: 'processed', processed_at: new Date().toISOString() })
      .eq('dedup_key', dedupKey);

    return jsonResponse(req, { received: true, processed: true }, 200);
  } catch (err) {
    await admin
      .from('webhook_events')
      .update({
        processing_status: 'failed',
        error_message: err instanceof Error ? err.message : 'Webhook processing failed',
      })
      .eq('dedup_key', dedupKey);
    return jsonResponse(req, { error: 'Processing error' }, 500);
  }
});
