import { requireSupabase } from './adminClient';
import { supabase } from '../lib/supabase';

let razorpayScriptPromise = null;

export function loadRazorpayCheckoutScript() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Razorpay Checkout requires a browser environment.'));
  }
  if (window.Razorpay) {
    return Promise.resolve(window.Razorpay);
  }
  if (!razorpayScriptPromise) {
    razorpayScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => resolve(window.Razorpay);
      script.onerror = () => {
        razorpayScriptPromise = null;
        reject(new Error('Failed to load Razorpay Checkout script.'));
      };
      document.head.appendChild(script);
    });
  }
  return razorpayScriptPromise;
}

async function invokeEdgeFunction(name, body, guestToken = null) {
  if (!supabase) {
    throw new Error('Supabase client is not configured.');
  }
  const headers = guestToken ? { 'x-guest-token': guestToken } : undefined;
  const { data, error } = await supabase.functions.invoke(name, { body, headers });
  if (error) {
    throw new Error(error.message || `Edge Function ${name} failed`);
  }
  if (data?.error) {
    throw new Error(data.error);
  }
  return data;
}

export function createRazorpayOrder(payload, guestToken = null) {
  return invokeEdgeFunction('create-razorpay-order', payload, guestToken);
}

export function verifyRazorpayPayment(payload, guestToken = null) {
  return invokeEdgeFunction('verify-razorpay-payment', payload, guestToken);
}

export function reconcileRazorpayPayment(orderId, guestToken = null) {
  return invokeEdgeFunction(
    'reconcile-razorpay-payment',
    { orderId, guestAccessToken: guestToken },
    guestToken,
  );
}

export async function initiateRazorpayRefund({ orderId, amountMinor, reason }) {
  requireSupabase();
  return invokeEdgeFunction('create-razorpay-refund', { orderId, amountMinor, reason });
}
