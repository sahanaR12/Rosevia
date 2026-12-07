const RAZORPAY_API_BASE = 'https://api.razorpay.com/v1';

export function getRazorpayCredentials(): { keyId: string; keySecret: string } {
  const keyId = Deno.env.get('RAZORPAY_KEY_ID')?.trim();
  const keySecret = Deno.env.get('RAZORPAY_KEY_SECRET')?.trim();
  if (!keyId || !keySecret) {
    throw new Error('Razorpay credentials are not configured on the server.');
  }
  return { keyId, keySecret };
}

async function razorpayFetch(path: string, init: RequestInit = {}) {
  const { keyId, keySecret } = getRazorpayCredentials();
  const auth = btoa(`${keyId}:${keySecret}`);
  const res = await fetch(`${RAZORPAY_API_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/json',
      ...(init.headers ?? {}),
    },
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const desc = payload?.error?.description || `Razorpay API error (${res.status})`;
    throw new Error(desc);
  }
  return payload;
}

export function createRazorpayOrder(params: {
  amount: number;
  currency: string;
  receipt: string;
  notes?: Record<string, string>;
}) {
  return razorpayFetch('/orders', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export function fetchRazorpayPayment(paymentId: string) {
  return razorpayFetch(`/payments/${encodeURIComponent(paymentId)}`);
}

export function fetchRazorpayOrderPayments(razorpayOrderId: string) {
  return razorpayFetch(`/orders/${encodeURIComponent(razorpayOrderId)}/payments`);
}

export function createRazorpayRefund(
  paymentId: string,
  params: { amount: number; notes?: Record<string, string> },
) {
  return razorpayFetch(`/payments/${encodeURIComponent(paymentId)}/refund`, {
    method: 'POST',
    body: JSON.stringify(params),
  });
}
