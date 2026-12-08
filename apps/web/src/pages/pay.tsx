import Head from 'next/head';
import { useRouter } from 'next/router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/icons';
import { SiteLayout } from '@/components/site/layout';
import { money } from '@/lib/format';
import { clockText, callPayments, openCheckout, PaymentError, secondsUntil, verifyPayment, type CheckoutOptions } from '@/lib/payments';

// The VagaGo app opens this page to take the booking fee when its own payment sheet isn't
// available. Only the order id is in the link; the details come from the server.
type Loaded = { status: 'pending' | 'confirmed' | 'expired' | 'cancelled'; reservationId: string; holdExpiresAt?: string; checkout?: CheckoutOptions };
type Phase = 'loading' | 'opening' | 'ready' | 'verifying' | 'paid' | 'processing' | 'refunded' | 'failed' | 'expired' | 'cancelled' | 'invalid';

function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [active]);
  return now;
}

export default function Pay() {
  const router = useRouter();
  const orderId = typeof router.query.order === 'string' ? router.query.order : '';
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [state, setPhase] = useState<Phase>('loading');
  // A link without an order can't be paid.
  const phase: Phase = router.isReady && !orderId ? 'invalid' : state;
  const [message, setMessage] = useState<string | null>(null);
  const opened = useRef(false);
  const now = useNow(phase === 'ready' || phase === 'opening' || phase === 'failed');
  const left = secondsUntil(loaded?.holdExpiresAt ?? null, now);
  const backToApp = loaded ? `vagago://payment/${loaded.reservationId}` : 'vagago://';

  const pay = useCallback(async (details: Loaded) => {
    if (!details.checkout) return;
    setPhase('opening');
    setMessage(null);
    try {
      const outcome = await openCheckout(details.checkout, secondsUntil(details.holdExpiresAt ?? null));
      if (outcome.kind === 'cancelled') { setPhase('ready'); return; }
      if (outcome.kind === 'failed') { setPhase('failed'); setMessage(outcome.message); return; }
      setPhase('verifying');
      const { status } = await verifyPayment(outcome.result, { asGuest: false });
      setPhase(status === 'confirmed' ? 'paid' : status === 'refunded' ? 'refunded' : status === 'failed' ? 'failed' : 'processing');
    } catch (caught) {
      // The payment may still have gone through; the webhook confirms it either way.
      setPhase(caught instanceof PaymentError && /load the payment page/.test(caught.message) ? 'failed' : 'processing');
      setMessage(caught instanceof Error ? caught.message : null);
    }
  }, []);

  useEffect(() => {
    if (!router.isReady || !orderId) return;
    let live = true;
    void callPayments<Loaded>({ action: 'checkout', orderId }, { asGuest: false }).then((details) => {
      if (!live) return;
      setLoaded(details);
      if (details.status === 'confirmed') setPhase('paid');
      else if (details.status === 'expired') setPhase('expired');
      else if (details.status === 'cancelled') setPhase('cancelled');
      else if (!opened.current) {
        // Straight to Razorpay's payment screen, like tapping Pay in the app.
        opened.current = true;
        void pay(details);
      }
    }).catch((caught) => {
      if (!live) return;
      setPhase('invalid');
      setMessage(caught instanceof Error ? caught.message : null);
    });
    return () => { live = false; };
  }, [router.isReady, orderId, pay]);

  // Back in the app the booking updates on its own, but a successful payment hands over straight away.
  useEffect(() => {
    if (phase !== 'paid' || !loaded) return;
    const timer = setTimeout(() => { window.location.href = `vagago://payment/${loaded.reservationId}`; }, 1200);
    return () => clearTimeout(timer);
  }, [phase, loaded]);

  const fee = loaded?.checkout?.amount ?? null;
  const done = phase === 'paid' || phase === 'refunded' || phase === 'processing' || phase === 'expired' || phase === 'cancelled';
  const heldOut = (phase === 'ready' || phase === 'failed') && loaded?.status === 'pending' && left === 0;

  return <SiteLayout title="Pay booking fee" description="Pay your VagaGo booking fee securely." bare header={false}>
    <Head><meta name="robots" content="noindex" /></Head>
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-10">
      <div className="flex items-center gap-3">
        <img src="/icons/icon-192.png" alt="" className="size-11 rounded-xl" />
        <div><p className="text-[17px] font-extrabold">VagaGo</p><p className="text-[13px] text-muted">Stays in Vagamon</p></div>
      </div>

      <section aria-live="polite" className="mt-6 rounded-3xl border border-line p-6">
        {phase === 'loading' || phase === 'opening' || phase === 'verifying' ? <div className="flex flex-col items-center gap-4 py-8 text-center">
          <div className="size-9 animate-spin rounded-full border-2 border-action border-t-transparent" />
          <p className="text-[17px] font-bold">{phase === 'verifying' ? 'Confirming your payment…' : 'Opening secure payment…'}</p>
          {phase === 'opening' ? <p className="text-[14px] text-muted">Razorpay’s payment screen opens in a moment.</p> : null}
        </div> : null}

        {phase === 'paid' ? <div className="flex flex-col items-center gap-3 py-4 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-save text-white"><Icon name="check" size={28} /></span>
          <p className="text-[22px] font-extrabold">Booking confirmed</p>
          <p className="text-[15px] leading-6 text-muted">Your payment was successful. Open the VagaGo app to see your booking, the exact address and directions.</p>
        </div> : null}

        {phase === 'processing' ? <div className="flex flex-col items-center gap-3 py-4 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-warn-soft text-warn"><Icon name="clock" size={28} /></span>
          <p className="text-[22px] font-extrabold">Payment being confirmed</p>
          <p className="text-[15px] leading-6 text-muted">Your bank is still confirming the payment. Go back to the app: your booking updates there by itself, usually within a minute.</p>
        </div> : null}

        {phase === 'refunded' ? <div className="flex flex-col items-center gap-3 py-4 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-surface text-ink"><Icon name="cash" size={28} /></span>
          <p className="text-[22px] font-extrabold">Payment refunded</p>
          <p className="text-[15px] leading-6 text-muted">The rooms were booked by someone else just before your payment arrived, so we refunded it in full. It reaches your account in 5–7 working days.</p>
        </div> : null}

        {phase === 'expired' || heldOut ? <div className="flex flex-col items-center gap-3 py-4 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-surface text-ink"><Icon name="calendar" size={28} /></span>
          <p className="text-[22px] font-extrabold">Your rooms were released</p>
          <p className="text-[15px] leading-6 text-muted">The 15-minute hold ended before a payment came through. No money was taken. Go back to the app to book again.</p>
        </div> : null}

        {phase === 'cancelled' ? <div className="flex flex-col items-center gap-3 py-4 text-center">
          <p className="text-[22px] font-extrabold">This booking was cancelled</p>
          <p className="text-[15px] leading-6 text-muted">Open the VagaGo app for the details.</p>
        </div> : null}

        {phase === 'invalid' ? <div className="flex flex-col items-center gap-3 py-4 text-center">
          <p className="text-[22px] font-extrabold">This payment link isn’t valid</p>
          <p className="text-[15px] leading-6 text-muted">{message && !/valid/.test(message) ? message : 'Go back to the VagaGo app and tap Pay again.'}</p>
        </div> : null}

        {(phase === 'ready' || phase === 'failed') && !heldOut && loaded?.checkout ? <div>
          <p className="text-[14px] text-muted">{loaded.checkout.description}</p>
          <p className="mt-1 text-[40px] leading-none font-extrabold tracking-[-0.02em] text-action tabular-nums">{fee !== null ? money(fee) : ''}</p>
          <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-warn-soft px-3 py-1.5 text-[13px] font-bold text-warn tabular-nums"><Icon name="lock" size={14} />Rooms held for {clockText(left)}</p>
          {phase === 'failed' ? <p role="alert" className="mt-4 rounded-xl bg-danger-soft p-4 text-[14px] leading-6 text-danger"><strong>Payment didn’t go through.</strong> {message ? `${message} ` : ''}No money was taken. If any amount was debited, it is refunded automatically.</p>
            : <p className="mt-4 text-[14px] leading-6 text-muted">Payment cancelled. Your rooms are still held, so you can pay now.</p>}
          <button onClick={() => void pay(loaded)} className="mt-5 inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-action text-[16px] font-bold text-white hover:opacity-90"><Icon name="lock" size={18} />{phase === 'failed' ? 'Try again' : `Pay ${fee !== null ? money(fee) : ''}`}</button>
        </div> : null}
      </section>

      {done || phase === 'invalid' || heldOut ? <a href={backToApp} className="mt-5 inline-flex min-h-14 w-full items-center justify-center rounded-xl bg-forest text-[16px] font-bold text-white">Open the VagaGo app</a> : null}
      <p className="mt-6 flex items-center justify-center gap-2 text-center text-[13px] text-muted"><Icon name="shield" size={15} />Secure payment by Razorpay. VagaGo never sees your card details or UPI PIN.</p>
    </main>
  </SiteLayout>;
}
