import { buildCorsHeaders, jsonResponse } from '../_shared/cors.ts';
import { sha256Hex } from '../_shared/crypto.ts';
import { calculateAuthoritativeTotals, type PricingLineInput } from '../_shared/pricing.ts';
import { createRazorpayOrder, getRazorpayCredentials } from '../_shared/razorpay.ts';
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
    const admin = getServiceSupabase();
    const user = await getAuthenticatedUser(req);
    const { keyId } = getRazorpayCredentials();

    const { data: store, error: storeErr } = await admin
      .from('store_settings')
      .select('*')
      .eq('id', 1)
      .single();

    if (storeErr || !store) {
      return jsonResponse(req, { error: 'Store settings not found.' }, 500);
    }
    if (!store.payment_gateway_configured || !store.currency_confirmed) {
      return jsonResponse(
        req,
        {
          error: 'Online checkout is not enabled until currency and payment gateway are confirmed.',
        },
        403,
      );
    }
    if (!user && !store.guest_checkout_enabled) {
      return jsonResponse(req, { error: 'Please sign in to complete checkout.' }, 401);
    }

    // Safe retry on an existing unpaid pending_payment order
    if (body.retryOrderId) {
      const { data: existingOrder, error: ordErr } = await admin
        .from('orders')
        .select('*')
        .eq('id', body.retryOrderId)
        .maybeSingle();

      if (ordErr || !existingOrder) {
        return jsonResponse(req, { error: 'Order not found.' }, 404);
      }
      if (user) {
        if (existingOrder.user_id !== user.id) {
          return jsonResponse(req, { error: 'Forbidden' }, 403);
        }
      } else {
        const guestToken = req.headers.get('x-guest-token') ?? body.guestAccessToken ?? '';
        const tokenHash = guestToken ? await sha256Hex(guestToken) : '';
        if (!tokenHash || tokenHash !== existingOrder.guest_access_token_hash) {
          return jsonResponse(req, { error: 'Forbidden' }, 403);
        }
      }
      if (existingOrder.payment_status === 'paid' || existingOrder.status !== 'pending_payment') {
        return jsonResponse(req, { error: 'Order is no longer awaiting payment.' }, 409);
      }

      const { count } = await admin
        .from('payment_records')
        .select('id', { count: 'exact', head: true })
        .eq('order_id', existingOrder.id);

      const rzpOrder = await createRazorpayOrder({
        amount: existingOrder.total_minor,
        currency: existingOrder.currency_code,
        receipt: `${existingOrder.order_number}-A${(count ?? 0) + 1}`,
        notes: { internal_order_id: existingOrder.id, order_number: existingOrder.order_number },
      });

      await admin.from('payment_records').insert({
        order_id: existingOrder.id,
        user_id: existingOrder.user_id,
        provider: 'razorpay',
        method: 'upi',
        attempt_number: (count ?? 0) + 1,
        razorpay_order_id: rzpOrder.id,
        provider_reference: rzpOrder.id,
        amount_minor: existingOrder.total_minor,
        currency_code: existingOrder.currency_code,
        status: 'pending',
      });

      return jsonResponse(req, {
        orderId: existingOrder.id,
        orderNumber: existingOrder.order_number,
        razorpayOrderId: rzpOrder.id,
        keyId,
        amount: existingOrder.total_minor,
        currency: existingOrder.currency_code,
      });
    }

    // New order creation from authoritative DB prices/stock
    const rawItems = Array.isArray(body.items) ? body.items : [];
    if (rawItems.length === 0 || rawItems.length > 30) {
      return jsonResponse(req, { error: 'Cart must contain between 1 and 30 items.' }, 400);
    }

    const variantIds = [
      ...new Set(rawItems.map((i: { variantId?: string }) => i.variantId).filter(Boolean)),
    ];
    const { data: variants, error: varErr } = await admin
      .from('product_variants')
      .select(
        'id, product_id, sku, volume_ml, price_minor, mrp_minor, currency_code, is_active, hsn_code, tax_rate_bps, product:products(id, name, status)',
      )
      .in('id', variantIds);

    if (varErr || !variants || variants.length !== variantIds.length) {
      return jsonResponse(req, { error: 'One or more selected variants are unavailable.' }, 400);
    }

    const { data: balances } = await admin
      .from('inventory_balances')
      .select('variant_id, stock_on_hand')
      .in('variant_id', variantIds);

    const stockMap = new Map((balances ?? []).map((b) => [b.variant_id, b.stock_on_hand]));
    const variantMap = new Map(variants.map((v) => [v.id, v]));

    const lines: PricingLineInput[] = [];
    for (const item of rawItems) {
      const qty = Number(item.quantity);
      if (!Number.isSafeInteger(qty) || qty < 1 || qty > 20) {
        return jsonResponse(req, { error: 'Invalid item quantity.' }, 400);
      }
      const v = variantMap.get(item.variantId);
      const prod = Array.isArray(v?.product) ? v.product[0] : v?.product;
      if (!v || !v.is_active || prod?.status !== 'active') {
        return jsonResponse(req, { error: 'One or more fragrances are no longer active.' }, 400);
      }
      const available = stockMap.get(v.id) ?? 0;
      if (available < qty) {
        return jsonResponse(
          req,
          { error: `Insufficient stock for ${prod.name} (${v.volume_ml} ml).` },
          409,
        );
      }
      lines.push({
        variantId: v.id,
        productId: prod.id,
        productName: prod.name,
        variantLabel: `${v.volume_ml} ml`,
        sku: v.sku,
        quantity: qty,
        unitPriceMinor: Number(v.price_minor),
        mrpMinor: v.mrp_minor !== null ? Number(v.mrp_minor) : null,
        hsnCode: v.hsn_code,
        taxRateBps: v.tax_rate_bps,
      });
    }

    const preliminarySubtotal = lines.reduce((s, l) => s + l.unitPriceMinor * l.quantity, 0);
    let orderDiscountMinor = 0;
    let couponCodeSnapshot: string | null = null;
    if (body.couponCode) {
      const { data: couponRes } = await admin.rpc('validate_coupon_for_cart', {
        p_code: String(body.couponCode).trim(),
        p_subtotal_minor: preliminarySubtotal,
      });
      const couponRow = Array.isArray(couponRes) ? couponRes[0] : couponRes;
      if (couponRow?.valid) {
        orderDiscountMinor = Number(couponRow.discount_minor ?? 0);
        couponCodeSnapshot = couponRow.code;
      }
    }

    const [{ data: taxRows }, { data: shipRows }] = await Promise.all([
      admin.from('tax_configurations').select('*').eq('is_enabled', true).limit(1),
      admin.from('shipping_settings').select('*').eq('is_enabled', true).limit(1),
    ]);

    const activeTax = taxRows?.[0];
    const activeShip = shipRows?.[0];
    const addr = body.shippingAddress ?? {};
    const customerName = String(body.customerName ?? addr.recipient_name ?? '').trim();
    const customerEmail = String(body.customerEmail ?? user?.email ?? '').trim();
    const customerPhone = String(body.customerPhone ?? addr.phone ?? '').trim();

    if (
      !customerName ||
      !customerEmail ||
      !addr.line1 ||
      !addr.city ||
      !addr.state ||
      !addr.postal_code
    ) {
      return jsonResponse(
        req,
        { error: 'Complete shipping address and contact details are required.' },
        400,
      );
    }

    const totals = calculateAuthoritativeTotals({
      lines,
      orderDiscountMinor,
      shippingConfig: activeShip
        ? {
            enabled: true,
            flatRateMinor: Number(activeShip.flat_rate_minor ?? 0),
            freeShippingThresholdMinor:
              activeShip.free_shipping_threshold_minor !== null
                ? Number(activeShip.free_shipping_threshold_minor)
                : null,
          }
        : { enabled: false },
      taxConfig: activeTax
        ? {
            enabled: true,
            isGstRegistered: Boolean(activeTax.is_gst_registered),
            registrationState: activeTax.registration_state,
            pricingMode: activeTax.pricing_mode === 'inclusive' ? 'inclusive' : 'exclusive',
            defaultRateBps: activeTax.default_rate_bps,
            shippingTaxable: Boolean(activeTax.shipping_taxable),
          }
        : { enabled: false },
      shipToState: String(addr.state),
    });

    if (totals.totalMinor <= 0) {
      return jsonResponse(
        req,
        { error: 'Order total must be greater than zero for online payment.' },
        400,
      );
    }

    const guestAccessToken = user ? null : crypto.randomUUID() + crypto.randomUUID();
    const guestAccessTokenHash = guestAccessToken ? await sha256Hex(guestAccessToken) : null;
    const orderNumber = `RSV-${Date.now().toString().slice(-8)}-${crypto.randomUUID().slice(0, 4).toUpperCase()}`;

    const { data: order, error: insertOrderErr } = await admin
      .from('orders')
      .insert({
        order_number: orderNumber,
        user_id: user?.id ?? null,
        customer_name: customerName,
        customer_email: customerEmail,
        customer_phone: customerPhone || null,
        status: 'pending_payment',
        payment_status: 'pending',
        currency_code: store.currency_code,
        subtotal_minor: totals.subtotalMinor,
        discount_minor: totals.discountMinor,
        gift_packaging_minor: 0,
        tax_minor: totals.taxMinor,
        shipping_minor: totals.shippingMinor,
        total_minor: totals.totalMinor,
        coupon_code_snapshot: couponCodeSnapshot,
        gift_packaging_selected: Boolean(body.giftPackaging),
        gift_message: body.giftMessage ? String(body.giftMessage).slice(0, 300) : null,
        shipping_address_snapshot: {
          recipient_name: customerName,
          phone: customerPhone,
          line1: String(addr.line1),
          line2: addr.line2 ? String(addr.line2) : null,
          city: String(addr.city),
          state: String(addr.state),
          postal_code: String(addr.postal_code),
          country_code: 'IN',
        },
        billing_address_snapshot: {
          recipient_name: customerName,
          phone: customerPhone,
          line1: String(addr.line1),
          line2: addr.line2 ? String(addr.line2) : null,
          city: String(addr.city),
          state: String(addr.state),
          postal_code: String(addr.postal_code),
          country_code: 'IN',
        },
        tax_snapshot: totals.taxSnapshot,
        guest_access_token_hash: guestAccessTokenHash,
      })
      .select()
      .single();

    if (insertOrderErr || !order) {
      return jsonResponse(
        req,
        { error: insertOrderErr?.message || 'Failed to create order.' },
        500,
      );
    }

    await admin.from('order_items').insert(
      totals.lines.map((l) => ({
        order_id: order.id,
        product_id: l.productId,
        variant_id: l.variantId,
        product_name_snapshot: l.productName,
        variant_label_snapshot: l.variantLabel,
        sku_snapshot: l.sku,
        quantity: l.quantity,
        unit_price_minor: l.unitPriceMinor,
        mrp_minor_snapshot: l.mrpMinor ?? null,
        line_discount_minor: l.lineDiscountMinor,
        line_tax_minor: l.lineTaxMinor,
        line_total_minor: l.lineTotalMinor,
      })),
    );

    const rzpOrder = await createRazorpayOrder({
      amount: totals.totalMinor,
      currency: store.currency_code,
      receipt: order.order_number,
      notes: { internal_order_id: order.id, order_number: order.order_number },
    });

    await admin.from('payment_records').insert({
      order_id: order.id,
      user_id: user?.id ?? null,
      provider: 'razorpay',
      method: 'upi',
      attempt_number: 1,
      razorpay_order_id: rzpOrder.id,
      provider_reference: rzpOrder.id,
      amount_minor: totals.totalMinor,
      currency_code: store.currency_code,
      status: 'pending',
    });

    return jsonResponse(req, {
      orderId: order.id,
      orderNumber: order.order_number,
      razorpayOrderId: rzpOrder.id,
      keyId,
      amount: totals.totalMinor,
      currency: store.currency_code,
      guestAccessToken,
    });
  } catch (err) {
    return jsonResponse(req, { error: err instanceof Error ? err.message : 'Internal error' }, 500);
  }
});
