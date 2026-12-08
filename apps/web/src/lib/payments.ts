// Razorpay Checkout on the website: the booking page, the trip page and the pay page the app
// opens in the browser. Orders and verification go through the `payments` Edge Function.
import { guest } from './guest';

export type CheckoutOptions = {
  key: string;
  order_id: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  image?: string;
  prefill: { name?: string; contact?: string; email?: string };
  notes: Record<string, string>;
  theme: { color: string };
};

export type PaidResult = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string };
export type CheckoutOutcome = { kind: 'paid'; result: PaidResult } | { kind: 'cancelled' } | { kind: 'failed'; message: string };
export type VerifyStatus = 'confirmed' | 'refunded' | 'failed' | 'processing' | 'unknown_order';
export type HeldReservation = { id: string; reference: string; status: string; hold_expires_at: string | null; booking_fee_paise: number; total_paise: number };

export class PaymentError extends Error {
  constructor(message: string, readonly status?: string) {
    super(message);
  }
}

const endpoint = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/payments`;

// `asGuest: false` sends no sign-in at all: the pay page may run in a browser that has its own,
// different guest session, and verifying needs only Razorpay's signature.
export async function callPayments<T>(body: Record<string, unknown>, { asGuest = true } = {}): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY! };
  if (asGuest) {
    const { data } = await guest().auth.getSession();
    if (data.session) headers.Authorization = `Bearer ${data.session.access_token}`;
  }
  let response: Response;
  try {
    response = await fetch(endpoint, { method: 'POST', headers, body: JSON.stringify(body) });
  } catch {
    throw new PaymentError('Couldn’t reach payments. Check your connection and try again.');
  }
  const payload = await response.json().catch(() => null) as (T & { error?: string; status?: string }) | null;
  if (!response.ok || !payload) throw new PaymentError(payload?.error ?? 'Something went wrong with the payment. Please try again.', payload?.status);
  return payload;
}

export const verifyPayment = (result: PaidResult, options?: { asGuest?: boolean }) =>
  callPayments<{ status: VerifyStatus; reservationId?: string }>({ action: 'verify', ...result }, options);

type BrowserRazorpay = { open: () => void; on: (event: string, handler: (response: { error?: { description?: string } }) => void) => void };
let scriptLoading: Promise<void> | null = null;
function loadCheckoutScript() {
  scriptLoading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve();
    script.onerror = () => { scriptLoading = null; script.remove(); reject(new PaymentError('Couldn’t load the payment page. Check your connection and try again.')); };
    document.body.appendChild(script);
  });
  return scriptLoading;
}

// Opens Razorpay's standard payment screen: UPI apps, cards, net banking and wallets.
export async function openCheckout(checkout: CheckoutOptions, secondsLeft: number): Promise<CheckoutOutcome> {
  await loadCheckoutScript();
  return new Promise<CheckoutOutcome>((resolve) => {
    let lastError: string | null = null;
    const Razorpay = (window as unknown as { Razorpay: new (options: Record<string, unknown>) => BrowserRazorpay }).Razorpay;
    const instance = new Razorpay({
      ...checkout,
      timeout: Math.max(60, Math.floor(secondsLeft)),
      retry: { enabled: true, max_count: 4 },
      handler: (response: PaidResult) => resolve({ kind: 'paid', result: response }),
      modal: { confirm_close: true, ondismiss: () => resolve(lastError ? { kind: 'failed', message: lastError } : { kind: 'cancelled' }) },
    });
    instance.on('payment.failed', (response) => { lastError = response.error?.description ?? 'Payment failed.'; });
    instance.open();
  });
}

export const secondsUntil = (time: string | null, now = Date.now()) => time ? Math.max(0, Math.floor((new Date(time).getTime() - now) / 1000)) : 0;
export const clockText = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

const methodLabels: Record<string, string> = { upi: 'UPI', card: 'Card', netbanking: 'Net banking', wallet: 'Wallet', emi: 'EMI', paylater: 'Pay later' };
export const paymentMethodLabel = (method: string | null | undefined) => (method ? methodLabels[method] ?? method : null);
