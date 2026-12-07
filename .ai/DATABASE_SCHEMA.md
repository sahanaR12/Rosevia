# ROSÉVIA — Database Schema Status

**Authoritative SQL Artifact:** [database_setup.sql](../database_setup.sql)

## Verification State

- **Phase 1 (Sections 1–27):** Owner confirmed executed cleanly and verified via Section 26 in `fwoiyoeydffhqryqkaxx.supabase.co`.
- **Phase 2 Delta (Section 28):** Designed in `database_setup.sql`.
- **Phase 8 Migration (`supabase/migrations/202612070001_phase8_razorpay_tax_shipping_invoices.sql`):** **GENERATED — NOT YET EXECUTED BY OWNER IN HOSTED SUPABASE.** Adds `webhook_events`, `refunds`, `shipments`, `shipment_events`, `notification_outbox`, private `invoices` storage bucket, Razorpay columns on `payment_records`, `next_invoice_number()`, and `record_verified_razorpay_payment(...)`.

## Phase 2 Schema Additions (Section 28)

| Object                              | Type                   | Purpose & Security                                                                                    | Status                              |
| ----------------------------------- | ---------------------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------- |
| `wishlists`, `wishlist_items`       | Tables + RLS           | Customer-owned wishlist (`auth.uid() = user_id`)                                                      | Designed in Section 28 (unexecuted) |
| `carts`, `cart_items`               | Tables + RLS           | Customer-owned persistent cart (`quantity 1..20`, `gift_wrap`, `auth.uid() = user_id`)                | Designed in Section 28 (unexecuted) |
| `reviews.order_id`                  | Column                 | Links review to delivered order for verified-purchase detection                                       | Designed in Section 28 (unexecuted) |
| `submit_customer_review(...)`       | `SECURITY DEFINER` RPC | Inserts customer review forced to `'pending'` and sets `is_verified_purchase` from delivered `orders` | Designed in Section 28 (unexecuted) |
| `get_public_store_profile()`        | `SECURITY DEFINER` RPC | Exposes safe public brand/currency/status fields without loosening `store_settings` RLS               | Designed in Section 28 (unexecuted) |
| `get_public_variant_availability()` | `SECURITY DEFINER` RPC | Exposes `in_stock` & `stock_state` without exposing warehouse counts or thresholds                    | Designed in Section 28 (unexecuted) |
| `validate_coupon_for_cart(...)`     | `SECURITY DEFINER` RPC | Validates active coupon rules & computes server discount without exposing `coupons` table             | Designed in Section 28 (unexecuted) |
