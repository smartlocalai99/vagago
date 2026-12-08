// Razorpay calls, signature checks and the step that turns a payment into a booking.
// Shared by the `payments` function (the apps) and `razorpay-webhook` (Razorpay's servers).
// Keys live only in Edge Function secrets: RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET.

type Admin = { rpc: (fn: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message: string } | null }> };

const api = 'https://api.razorpay.com/v1';
const encoder = new TextEncoder();

export const keyId = () => Deno.env.get('RAZORPAY_KEY_ID') ?? '';
const keySecret = () => Deno.env.get('RAZORPAY_KEY_SECRET') ?? '';
export const paymentsConfigured = () => Boolean(keyId() && keySecret());

export class GatewayError extends Error {
  constructor(message: string, readonly status: number, readonly code?: string) {
    super(message);
  }
}

async function call<T>(path: string, init: { method?: string; body?: unknown; headers?: Record<string, string> } = {}): Promise<T> {
  const response = await fetch(`${api}${path}`, {
    method: init.method ?? 'GET',
    headers: { Authorization: `Basic ${btoa(`${keyId()}:${keySecret()}`)}`, 'Content-Type': 'application/json', ...init.headers },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new GatewayError(data?.error?.description ?? `Razorpay returned ${response.status}`, response.status, data?.error?.code);
  return data as T;
}

export type GatewayOrder = { id: string; amount: number; currency: string; status: string };
export type GatewayPayment = {
  id: string;
  order_id: string | null;
  amount: number;
  currency: string;
  status: 'created' | 'authorized' | 'captured' | 'refunded' | 'failed';
  method: string | null;
  error_description?: string | null;
};

export const createOrder = (amount: number, receipt: string, notes: Record<string, string>) =>
  call<GatewayOrder>('/orders', { method: 'POST', body: { amount, currency: 'INR', receipt: receipt.slice(0, 40), notes } });

export const fetchPayment = (id: string) => call<GatewayPayment>(`/payments/${encodeURIComponent(id)}`);

const capturePayment = (payment: GatewayPayment) =>
  call<GatewayPayment>(`/payments/${encodeURIComponent(payment.id)}/capture`, { method: 'POST', body: { amount: payment.amount, currency: payment.currency } });

// Refunding the same payment twice returns the first refund (Razorpay idempotency key).
export const refundPayment = (paymentId: string, notes: Record<string, string>) =>
  call<{ id: string; status: string }>(`/payments/${encodeURIComponent(paymentId)}/refund`, {
    method: 'POST', body: { speed: 'normal', notes }, headers: { 'X-Refund-Idempotency': `refund_${paymentId}`.slice(0, 50) },
  });

async function hmacHex(secret: string, message: string) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  return Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function sameText(a: string, b: string) {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let index = 0; index < a.length; index += 1) difference |= a.charCodeAt(index) ^ b.charCodeAt(index);
  return difference === 0;
}

// Checkout's proof of payment: HMAC-SHA256 of "<our order id>|<payment id>" with the key secret.
export async function validPaymentSignature(orderId: string, paymentId: string, signature: string) {
  return Boolean(signature) && sameText(await hmacHex(keySecret(), `${orderId}|${paymentId}`), signature);
}

// Webhooks: HMAC-SHA256 of the raw body with the webhook secret, sent in X-Razorpay-Signature.
export async function validWebhookSignature(body: string, signature: string) {
  const secret = Deno.env.get('RAZORPAY_WEBHOOK_SECRET');
  return Boolean(secret && signature) && sameText(await hmacHex(secret!, body), signature);
}

export type Settled = { outcome: 'confirmed' | 'refunded' | 'failed' | 'processing' | 'unknown_order'; reservationId?: string };

// A payment Razorpay reports as successful becomes a confirmed booking. If the booking can no
// longer be kept (rooms gone, wrong amount, a second payment), the money goes straight back.
export async function settlePayment(admin: Admin, reported: GatewayPayment): Promise<Settled> {
  let payment = reported;
  if (!payment.order_id) return { outcome: 'unknown_order' };
  if (payment.status === 'authorized') {
    // Normally captured automatically; capture it ourselves if the account captures manually.
    payment = await capturePayment(payment).catch(() => fetchPayment(payment.id));
  }
  if (payment.status === 'failed') return { outcome: 'failed' };
  if (payment.status !== 'captured') return { outcome: 'processing' };

  const { data, error } = await admin.rpc('confirm_booking_payment', {
    p_order_id: payment.order_id, p_payment_id: payment.id, p_method: payment.method, p_amount: payment.amount,
  });
  if (error) throw new Error(error.message);
  const result = data as { outcome: string; reason?: string; reservation_id?: string; booking_kept?: boolean };
  if (result.outcome === 'unknown_order') return { outcome: 'unknown_order' };
  if (result.outcome === 'refund_needed') {
    const refund = await refundPayment(payment.id, { reason: result.reason ?? 'unavailable', reservation_id: result.reservation_id ?? '' });
    await recordRefund(admin, payment.id, refund.id);
    // A duplicate payment is refunded, but the booking itself stays paid and confirmed.
    return { outcome: result.reason === 'duplicate' && result.booking_kept ? 'confirmed' : 'refunded', reservationId: result.reservation_id };
  }
  return { outcome: result.outcome === 'refunded' ? 'refunded' : 'confirmed', reservationId: result.reservation_id };
}

export async function recordRefund(admin: Admin, paymentId: string, refundId: string) {
  const { error } = await admin.rpc('record_payment_refund', { p_payment_id: paymentId, p_refund_id: refundId });
  if (error) throw new Error(error.message);
}
