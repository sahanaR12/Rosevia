import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { EmptyState, FeedbackBanner } from '../../components/DataState';
import { CheckboxInput, TextArea, TextInput } from '../../components/FormFields';
import { useAsyncQuery } from '../../hooks/useAsyncQuery';
import {
  addMinorUnits,
  formatMoney,
  multiplyMinorUnits,
  subtractMinorUnits,
} from '../../lib/money';
import { listOwnAddresses, validateCoupon } from '../../services/storefrontService';
import {
  createRazorpayOrder,
  loadRazorpayCheckoutScript,
  reconcileRazorpayPayment,
  verifyRazorpayPayment,
} from '../../services/paymentService';
import { getErrorMessage } from '../../utils/formatters';
import { useDocumentMeta } from '../../utils/seo';
import { useAuth } from '../auth/useAuth';
import { useStore } from './useStore';

export function CheckoutPage() {
  useDocumentMeta({
    title: 'Pre-Order Review | ROSÉVIA Perfumes',
    description: 'Review your ROSÉVIA order summary, address details, and coupons.',
    canonicalPath: '/checkout',
  });
  const { user } = useAuth();
  const { cartLines, storeProfile } = useStore();
  const { data: savedAddresses } = useAsyncQuery(
    () => (user ? listOwnAddresses(user.id) : Promise.resolve([])),
    [user?.id],
  );

  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [guestContact, setGuestContact] = useState({ name: '', email: '', phone: '' });
  const [guestAddress, setGuestAddress] = useState({
    line1: '',
    city: '',
    state: 'Karnataka',
    postal_code: '',
  });
  const [giftPackaging, setGiftPackaging] = useState(false);
  const [giftMessage, setGiftMessage] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponFeedback, setCouponFeedback] = useState({ tone: 'success', message: '' });
  const [checkingCoupon, setCheckingCoupon] = useState(false);
  const [paymentState, setPaymentState] = useState({
    status: 'idle', // idle | processing | pending_verification | paid | failed
    message: '',
    orderId: null,
    orderNumber: null,
    guestAccessToken: null,
  });

  const canPayOnline = Boolean(
    storeProfile.payment_gateway_configured && storeProfile.currency_confirmed,
  );

  const validLines = cartLines.filter((l) => l.isValid);
  const subtotalMinor = validLines.reduce(
    (sum, line) => addMinorUnits(sum, multiplyMinorUnits(line.unitPriceMinor, line.quantity)),
    0,
  );
  const discountMinor = appliedCoupon?.valid ? Number(appliedCoupon.discount_minor || 0) : 0;
  const estimatedTotalMinor = Math.max(0, subtractMinorUnits(subtotalMinor, discountMinor));

  const handleValidateCoupon = async (event) => {
    event.preventDefault();
    setCouponFeedback({ tone: 'success', message: '' });
    if (!couponCode.trim()) {
      setCouponFeedback({ tone: 'error', message: 'Enter a coupon code to validate.' });
      return;
    }
    setCheckingCoupon(true);
    try {
      const res = await validateCoupon(couponCode.trim(), subtotalMinor);
      if (res?.valid) {
        setAppliedCoupon(res);
        setCouponFeedback({
          tone: 'success',
          message: `Coupon ${res.code} validated (${formatMoney(res.discount_minor)} discount).`,
        });
      } else {
        setAppliedCoupon(null);
        setCouponFeedback({
          tone: 'error',
          message: res?.message || 'Coupon is not valid for this bag.',
        });
      }
    } catch (err) {
      setCouponFeedback({ tone: 'error', message: getErrorMessage(err) });
    } finally {
      setCheckingCoupon(false);
    }
  };

  const handlePayWithRazorpay = async (isRetry = false) => {
    setPaymentState((prev) => ({ ...prev, status: 'processing', message: '' }));
    try {
      const selectedAddr =
        user && (savedAddresses ?? []).length > 0
          ? savedAddresses.find(
              (a) => a.id === selectedAddressId || (!selectedAddressId && a.is_default),
            ) || savedAddresses[0]
          : null;

      const shippingAddress = selectedAddr
        ? {
            recipient_name: selectedAddr.recipient_name,
            phone: selectedAddr.phone,
            line1: selectedAddr.line1,
            line2: selectedAddr.line2,
            city: selectedAddr.city,
            state: selectedAddr.state,
            postal_code: selectedAddr.postal_code,
          }
        : {
            recipient_name: guestContact.name,
            phone: guestContact.phone,
            ...guestAddress,
          };

      const orderPayload =
        isRetry && paymentState.orderId
          ? {
              retryOrderId: paymentState.orderId,
              guestAccessToken: paymentState.guestAccessToken,
            }
          : {
              items: validLines.map((l) => ({ variantId: l.variant_id, quantity: l.quantity })),
              couponCode: appliedCoupon?.valid ? appliedCoupon.code : null,
              giftPackaging,
              giftMessage,
              customerName: selectedAddr?.recipient_name || guestContact.name || user?.email,
              customerEmail: user?.email || guestContact.email,
              customerPhone: selectedAddr?.phone || guestContact.phone,
              shippingAddress,
            };

      const created = await createRazorpayOrder(orderPayload, paymentState.guestAccessToken);
      const guestToken = created.guestAccessToken || paymentState.guestAccessToken || null;

      const RazorpayCtor = await loadRazorpayCheckoutScript();
      const rzp = new RazorpayCtor({
        key: created.keyId,
        amount: created.amount,
        currency: created.currency,
        name: storeProfile.brand_name || 'ROSÉVIA',
        description: `Order ${created.orderNumber}`,
        order_id: created.razorpayOrderId,
        prefill: {
          name: orderPayload.customerName || '',
          email: orderPayload.customerEmail || '',
          contact: orderPayload.customerPhone || '',
        },
        handler: async (response) => {
          setPaymentState({
            status: 'pending_verification',
            message: 'Verifying payment with ROSÉVIA backend...',
            orderId: created.orderId,
            orderNumber: created.orderNumber,
            guestAccessToken: guestToken,
          });
          try {
            const verified = await verifyRazorpayPayment(
              {
                orderId: created.orderId,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
                guestAccessToken: guestToken,
              },
              guestToken,
            );
            if (verified?.verified) {
              setPaymentState({
                status: 'paid',
                message: `Payment confirmed for order ${created.orderNumber}.`,
                orderId: created.orderId,
                orderNumber: created.orderNumber,
                guestAccessToken: guestToken,
              });
            } else {
              setPaymentState({
                status: 'pending_verification',
                message: `Payment status is ${verified?.paymentStatus || 'pending'}. Use Check Status to reconcile.`,
                orderId: created.orderId,
                orderNumber: created.orderNumber,
                guestAccessToken: guestToken,
              });
            }
          } catch (err) {
            setPaymentState({
              status: 'failed',
              message: getErrorMessage(err),
              orderId: created.orderId,
              orderNumber: created.orderNumber,
              guestAccessToken: guestToken,
            });
          }
        },
        modal: {
          ondismiss: () => {
            setPaymentState({
              status: 'failed',
              message: 'Checkout was closed before payment completed. You can safely retry.',
              orderId: created.orderId,
              orderNumber: created.orderNumber,
              guestAccessToken: guestToken,
            });
          },
        },
      });
      rzp.open();
    } catch (err) {
      setPaymentState((prev) => ({
        ...prev,
        status: 'failed',
        message: getErrorMessage(err),
      }));
    }
  };

  const handleReconcile = async () => {
    if (!paymentState.orderId) return;
    setPaymentState((prev) => ({ ...prev, status: 'pending_verification' }));
    try {
      const res = await reconcileRazorpayPayment(
        paymentState.orderId,
        paymentState.guestAccessToken,
      );
      if (res?.reconciled) {
        setPaymentState((prev) => ({
          ...prev,
          status: 'paid',
          message: `Payment confirmed for order ${prev.orderNumber}.`,
        }));
      } else {
        setPaymentState((prev) => ({
          ...prev,
          status: 'failed',
          message: `Current payment status: ${res?.paymentStatus || 'pending'}.`,
        }));
      }
    } catch (err) {
      setPaymentState((prev) => ({ ...prev, status: 'failed', message: getErrorMessage(err) }));
    }
  };

  if (validLines.length === 0) {
    return (
      <div className="rosevia-container py-12">
        <EmptyState
          title="Your shopping bag is empty"
          description="Add active ROSÉVIA fragrances before reviewing checkout."
          action={
            <Link
              to="/shop"
              className="inline-flex items-center min-h-[44px] px-5 bg-burgundy text-soft-cream text-xs font-semibold uppercase tracking-wider rounded-[3px] no-underline"
            >
              Browse fragrances
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="rosevia-container py-10 md:py-14 space-y-8">
      <div className="border-b border-hairline-border pb-6">
        <p className="text-xs uppercase tracking-[0.16em] text-muted-text">Checkout Preparation</p>
        <h1 className="font-display text-4xl md:text-5xl text-burgundy">
          Pre-Order Review &amp; Summary
        </h1>
      </div>

      <div className="bg-[#fdf5ea] border border-[#e7cba3] p-5 text-sm text-dark-brown rounded-[4px] space-y-1">
        <p className="font-semibold">
          Order Placement Disabled Pending Shipping, Tax &amp; Payment Configuration
        </p>
        <p className="text-xs">
          You can review revalidated bag totals, prepare delivery contact details, validate owner
          coupons server-side, and compose gift notes here. Final order submission and payments will
          be activated once ROSÉVIA finalizes shipping, GST/tax, and payment gateway rules.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Contact & Delivery */}
          <section className="bg-soft-cream border border-hairline-border p-6 rounded-[4px] space-y-4">
            <h2 className="font-display text-2xl text-dark-brown">
              {user ? 'Delivery Address' : 'Guest Contact & Delivery Details'}
            </h2>
            {user && (savedAddresses ?? []).length > 0 ? (
              <div className="space-y-2">
                {savedAddresses.map((addr) => (
                  <label
                    key={addr.id}
                    className="flex items-start gap-3 p-3 bg-white border border-hairline-border rounded-[3px] cursor-pointer text-sm"
                  >
                    <input
                      type="radio"
                      name="checkout-address"
                      checked={
                        selectedAddressId === addr.id || (!selectedAddressId && addr.is_default)
                      }
                      onChange={() => setSelectedAddressId(addr.id)}
                      className="mt-1 accent-burgundy"
                    />
                    <span>
                      <strong>{addr.recipient_name}</strong> ({addr.phone})
                      <br />
                      <span className="text-xs text-muted-text">
                        {addr.line1}, {addr.city}, {addr.state} {addr.postal_code}
                      </span>
                    </span>
                  </label>
                ))}
                <Link to="/account/addresses" className="text-xs text-burgundy underline">
                  Manage saved addresses
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {!user ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <TextInput
                      label="Full name"
                      value={guestContact.name}
                      onChange={(e) => setGuestContact({ ...guestContact, name: e.target.value })}
                    />
                    <TextInput
                      label="Email"
                      type="email"
                      value={guestContact.email}
                      onChange={(e) => setGuestContact({ ...guestContact, email: e.target.value })}
                    />
                  </div>
                ) : null}
                <TextInput
                  label="Address line 1"
                  value={guestAddress.line1}
                  onChange={(e) => setGuestAddress({ ...guestAddress, line1: e.target.value })}
                />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <TextInput
                    label="City"
                    value={guestAddress.city}
                    onChange={(e) => setGuestAddress({ ...guestAddress, city: e.target.value })}
                  />
                  <TextInput
                    label="State"
                    value={guestAddress.state}
                    onChange={(e) => setGuestAddress({ ...guestAddress, state: e.target.value })}
                  />
                  <TextInput
                    label="PIN code"
                    value={guestAddress.postal_code}
                    onChange={(e) =>
                      setGuestAddress({ ...guestAddress, postal_code: e.target.value })
                    }
                  />
                </div>
              </div>
            )}
          </section>

          {/* Gift Options */}
          <section className="bg-soft-cream border border-hairline-border p-6 rounded-[4px] space-y-3">
            <h2 className="font-display text-2xl text-dark-brown">Gift Packaging &amp; Note</h2>
            <CheckboxInput
              label="Request ROSÉVIA gift packaging (pricing pending final confirmation)"
              checked={giftPackaging}
              onChange={(e) => setGiftPackaging(e.target.checked)}
            />
            <TextArea
              label="Gift message (optional, max 250 characters)"
              maxLength={250}
              rows={2}
              value={giftMessage}
              onChange={(e) => setGiftMessage(e.target.value)}
            />
          </section>

          {/* Coupon Validation */}
          <section className="bg-soft-cream border border-hairline-border p-6 rounded-[4px] space-y-3">
            <h2 className="font-display text-2xl text-dark-brown">Discount Coupon</h2>
            <FeedbackBanner
              tone={couponFeedback.tone}
              message={couponFeedback.message}
              onDismiss={() => setCouponFeedback({ tone: 'success', message: '' })}
            />
            <form onSubmit={handleValidateCoupon} className="flex flex-wrap gap-3 items-end">
              <div className="flex-1 min-w-[200px]">
                <TextInput
                  label="Coupon code"
                  placeholder="Enter code"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                />
              </div>
              <Button type="submit" variant="secondary" loading={checkingCoupon}>
                Validate coupon
              </Button>
            </form>
          </section>
        </div>

        {/* Summary */}
        <aside className="lg:col-span-5 bg-soft-cream border border-hairline-border p-6 rounded-[4px] space-y-4">
          <h2 className="font-display text-2xl text-dark-brown">Order Summary</h2>
          <ul className="divide-y divide-hairline-border text-sm">
            {validLines.map((line) => (
              <li key={line.variant_id} className="py-2.5 flex justify-between gap-4">
                <span>
                  {line.product?.name} ({line.variant?.volume_ml} ml) × {line.quantity}
                </span>
                <span className="font-medium">
                  {formatMoney(multiplyMinorUnits(line.unitPriceMinor, line.quantity))}
                </span>
              </li>
            ))}
          </ul>

          <div className="border-t border-hairline-border pt-3 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-text">Subtotal</span>
              <span>{formatMoney(subtotalMinor)}</span>
            </div>
            {discountMinor > 0 ? (
              <div className="flex justify-between text-success">
                <span>Coupon ({appliedCoupon.code})</span>
                <span>−{formatMoney(discountMinor)}</span>
              </div>
            ) : null}
            <div className="flex justify-between text-xs text-muted-text">
              <span>Shipping</span>
              <Badge tone="warning">
                {storeProfile.shipping_configured ? 'Configured' : 'Pending policy'}
              </Badge>
            </div>
            <div className="flex justify-between text-xs text-muted-text">
              <span>Tax / GST</span>
              <Badge tone="warning">
                {storeProfile.gst_enabled ? 'Enabled' : 'Pending GST confirmation'}
              </Badge>
            </div>
            <div className="flex justify-between text-xs text-muted-text">
              <span>Payment Gateway</span>
              <Badge tone="warning">
                {storeProfile.payment_gateway_configured ? 'Ready' : 'Phase 3 (Disabled)'}
              </Badge>
            </div>
            <div className="flex justify-between font-semibold text-base pt-2 border-t border-hairline-border">
              <span>Pre-Order Estimated Total</span>
              <span>{formatMoney(estimatedTotalMinor)}</span>
            </div>
          </div>

          {paymentState.message ? (
            <FeedbackBanner
              tone={paymentState.status === 'paid' ? 'success' : 'error'}
              message={paymentState.message}
            />
          ) : null}

          {paymentState.status === 'paid' ? (
            <div className="space-y-2">
              <p className="text-xs text-success font-semibold">
                Order {paymentState.orderNumber} is confirmed.
              </p>
              {user && paymentState.orderId ? (
                <Link
                  to={`/account/orders/${paymentState.orderId}`}
                  className="inline-flex items-center justify-center w-full min-h-[44px] px-5 bg-burgundy text-soft-cream text-xs font-semibold uppercase tracking-wider rounded-[3px] no-underline"
                >
                  View Order &amp; Receipt
                </Link>
              ) : null}
            </div>
          ) : canPayOnline ? (
            <div className="space-y-2">
              <Button
                className="w-full"
                loading={
                  paymentState.status === 'processing' ||
                  paymentState.status === 'pending_verification'
                }
                onClick={() => handlePayWithRazorpay(Boolean(paymentState.orderId))}
              >
                {paymentState.orderId ? 'Retry Razorpay Payment' : 'Pay Securely with Razorpay'}
              </Button>
              {paymentState.orderId ? (
                <Button variant="secondary" className="w-full" onClick={handleReconcile}>
                  Check Payment Status
                </Button>
              ) : null}
            </div>
          ) : (
            <Button className="w-full" disabled>
              Place Order (Awaiting Shipping &amp; Payment Setup)
            </Button>
          )}
        </aside>
      </div>
    </div>
  );
}
