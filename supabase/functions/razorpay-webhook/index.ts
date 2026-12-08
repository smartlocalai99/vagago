// Razorpay webhook: the source of truth for payments, even when the guest closes the app mid-payment.
// Dashboard → Accounts & Settings → Webhooks → URL https://<project>.supabase.co/functions/v1/razorpay-webhook
// Events: payment.authorized, payment.captured, payment.failed, order.paid, refund.processed.
import { withSupabase } from 'npm:@supabase/server@1';
import { settlePayment, validWebhookSignature, type GatewayPayment } from '../_shared/razorpay.ts';

export default {
  fetch: withSupabase({ auth: 'none', cors: 'disabled' }, async (req, ctx) => {
    if (req.method !== 'POST') return new Response('Use POST', { status: 405 });
    const body = await req.text();
    if (!(await validWebhookSignature(body, req.headers.get('x-razorpay-signature') ?? ''))) {
      console.error('Razorpay webhook: signature did not match');
      return new Response('Invalid signature', { status: 400 });
    }

    const event = JSON.parse(body) as { event: string; created_at?: number; payload?: Record<string, { entity?: Record<string, unknown> }> };
    const payment = event.payload?.payment?.entity as GatewayPayment | undefined;
    const admin = ctx.supabaseAdmin;
    // Deliveries can repeat; each event is handled once.
    const eventId = req.headers.get('x-razorpay-event-id') ?? `${event.event}:${payment?.id ?? ''}:${event.created_at ?? ''}`;
    const { error: seen } = await admin.from('payment_events').insert({ id: eventId, event: event.event, payload: event });
    if (seen) {
      if (seen.code === '23505') return Response.json({ received: true, duplicate: true });
      console.error('Razorpay webhook: could not record event', seen.message);
      return new Response('Try again', { status: 500 });
    }

    try {
      if ((event.event === 'payment.authorized' || event.event === 'payment.captured' || event.event === 'order.paid') && payment?.order_id) {
        await settlePayment(admin, payment);
      } else if (event.event === 'payment.failed' && payment?.order_id) {
        const { error } = await admin.rpc('fail_booking_payment', {
          p_order_id: payment.order_id, p_payment_id: payment.id, p_error: payment.error_description ?? 'Payment failed',
        });
        if (error) throw new Error(error.message);
      } else if (event.event.startsWith('refund.')) {
        const refund = event.payload?.refund?.entity as { id?: string; payment_id?: string; status?: string } | undefined;
        if (refund?.payment_id && refund.status !== 'failed') {
          const { error } = await admin.rpc('record_payment_refund', { p_payment_id: refund.payment_id, p_refund_id: refund.id ?? null });
          if (error) throw new Error(error.message);
        }
      }
    } catch (caught) {
      // Forget this delivery so Razorpay's retry is processed again.
      await admin.from('payment_events').delete().eq('id', eventId);
      console.error('Razorpay webhook:', event.event, caught);
      return new Response('Try again', { status: 500 });
    }
    return Response.json({ received: true });
  }),
};
