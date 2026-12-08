import { Linking, NativeModules, TurboModuleRegistry } from 'react-native';
import { supabase } from '@/lib/supabase';
import { siteUrl } from '@/lib/site';

// What Razorpay Checkout needs; built by the `payments` Edge Function for each booking.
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

export type CheckoutResult =
  | { kind: 'paid'; paymentId: string; orderId: string; signature: string }
  | { kind: 'cancelled' }
  | { kind: 'failed'; message: string }
  // Paying in the browser (app builds without the in-app checkout): the result arrives by webhook.
  | { kind: 'browser' };

export type VerifyStatus = 'confirmed' | 'refunded' | 'failed' | 'processing' | 'unknown_order';

export class PaymentError extends Error {
  constructor(message: string, readonly status?: string) {
    super(message);
  }
}

// Calls the payments function and turns its error replies into readable messages.
export async function callPayments<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke('payments', { body });
  if (!error) return data as T;
  let message = 'Couldn’t reach payments. Check your connection and try again.';
  let status: string | undefined;
  const context = (error as { context?: unknown }).context;
  if (context instanceof Response) {
    const payload = await context.json().catch(() => null) as { error?: string; status?: string } | null;
    if (payload?.error) message = payload.error;
    status = payload?.status;
  }
  throw new PaymentError(message, status);
}

export const verifyPayment = (result: Extract<CheckoutResult, { kind: 'paid' }>) => callPayments<{ status: VerifyStatus }>({
  action: 'verify', razorpay_payment_id: result.paymentId, razorpay_order_id: result.orderId, razorpay_signature: result.signature,
});

// The Razorpay SDK exists only in app builds that include it. Loading it elsewhere would crash
// at import, so it is required only after its native module is found.
type NativeCheckout = { open: (options: Record<string, unknown>) => Promise<Record<string, string>> };
function nativeCheckout(): NativeCheckout | null {
  if (process.env.EXPO_OS === 'web') return null;
  const present = TurboModuleRegistry.get('RNRazorpayCheckout') ?? NativeModules.RNRazorpayCheckout;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return present ? (require('react-native-razorpay').default as NativeCheckout) : null;
}

export const hasInAppCheckout = () => process.env.EXPO_OS === 'web' || nativeCheckout() !== null;

// Razorpay reports errors as text that is sometimes JSON; keep the human part.
function errorText(raw: unknown) {
  const text = typeof raw === 'string' ? raw : '';
  try {
    const parsed = JSON.parse(text) as { error?: { description?: string } };
    return parsed.error?.description ?? text;
  } catch {
    return text;
  }
}

type BrowserRazorpay = { open: () => void; on: (event: string, handler: (response: { error?: { description?: string } }) => void) => void };
let scriptLoading: Promise<void> | null = null;
function loadCheckoutScript() {
  scriptLoading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve();
    script.onerror = () => { scriptLoading = null; reject(new Error('Couldn’t load the payment page. Check your connection.')); };
    document.body.appendChild(script);
  });
  return scriptLoading;
}

// Opens Razorpay's standard payment screen: UPI apps, cards, net banking and wallets.
export async function openCheckout(checkout: CheckoutOptions, secondsLeft: number): Promise<CheckoutResult> {
  const timeout = Math.max(60, Math.floor(secondsLeft));
  const sdk = nativeCheckout();
  if (sdk) {
    try {
      const data = await sdk.open({ ...checkout, timeout, retry: { enabled: true, max_count: 4 }, modal: { confirm_close: true } });
      return { kind: 'paid', paymentId: data.razorpay_payment_id, orderId: data.razorpay_order_id ?? checkout.order_id, signature: data.razorpay_signature ?? '' };
    } catch (caught) {
      const error = caught as { code?: number; description?: unknown };
      const message = errorText(error.description);
      // iOS reports a closed sheet as code 2, Android as code 0.
      const cancelled = /cancel/i.test(message) || error.code === (process.env.EXPO_OS === 'ios' ? 2 : 0);
      return cancelled ? { kind: 'cancelled' } : { kind: 'failed', message: message || 'Payment failed.' };
    }
  }

  if (process.env.EXPO_OS === 'web') {
    await loadCheckoutScript();
    return new Promise<CheckoutResult>((resolve) => {
      let lastError: string | null = null;
      const Razorpay = (globalThis as unknown as { Razorpay: new (options: Record<string, unknown>) => BrowserRazorpay }).Razorpay;
      const instance = new Razorpay({
        ...checkout, timeout,
        handler: (response: Record<string, string>) => resolve({
          kind: 'paid', paymentId: response.razorpay_payment_id, orderId: response.razorpay_order_id, signature: response.razorpay_signature,
        }),
        modal: { confirm_close: true, ondismiss: () => resolve(lastError ? { kind: 'failed', message: lastError } : { kind: 'cancelled' }) },
      });
      instance.on('payment.failed', (response) => { lastError = response.error?.description ?? 'Payment failed.'; });
      instance.open();
    });
  }

  // App builds without the SDK: the same Razorpay screen on the website. Only the order id goes in
  // the link; the page loads the rest from the server. The booking is confirmed by the webhook
  // (or the page's own check) and the app picks it up when the guest comes back.
  await Linking.openURL(`${siteUrl}/pay/?order=${encodeURIComponent(checkout.order_id)}`);
  return { kind: 'browser' };
}

// The order opened by "Pay & book", handed to the payment screen without putting it in the URL.
const handoff = new Map<string, CheckoutOptions>();
export const handOffCheckout = (reservationId: string, checkout: CheckoutOptions) => { handoff.set(reservationId, checkout); };
export function takeCheckout(reservationId: string) {
  const checkout = handoff.get(reservationId) ?? null;
  handoff.delete(reservationId);
  return checkout;
}

// "09:41" for a hold countdown.
export const clockText = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

// Razorpay's method names, as guests know them.
const methodLabels: Record<string, string> = { upi: 'UPI', card: 'Card', netbanking: 'Net banking', wallet: 'Wallet', emi: 'EMI', paylater: 'Pay later' };
export const paymentMethodLabel = (method: string | null) => (method ? methodLabels[method] ?? method : null);
