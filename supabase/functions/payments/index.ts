// Booking payments for the app and website.
//   start   – hold the rooms (15 minutes) and open a Razorpay order for the ₹249 booking fee
//   resume  – reopen payment for a booking that is still held
//   checkout – the payment details for an order, for the website's pay page (the order id is the key)
//   verify  – check Checkout's signature with Razorpay and confirm the booking
//   cancel  – cancel a confirmed booking; the booking fee is refunded (free cancellation)
//   refund  – admins refund a paid booking fee
// The booking is confirmed only by a verified, captured payment (here or in razorpay-webhook).
import { withSupabase } from 'npm:@supabase/server@1';
import {
  createOrder, fetchPayment, GatewayError, keyId, paymentsConfigured, recordRefund, refundPayment, settlePayment, validPaymentSignature,
} from '../_shared/razorpay.ts';

type Reservation = {
  id: string; reference: string; status: string; hold_expires_at: string | null; booking_fee_paise: number;
  guest_name: string; guest_phone: string; guest_email: string | null; property_id: string;
};

const logo = 'https://www.vagago.in/icons/icon-192.png';

const reply = (body: unknown, status = 200) => Response.json(body, { status });
const fail = (message: string, status = 400, extra: Record<string, unknown> = {}) => reply({ error: message, ...extra }, status);

// What Razorpay Checkout needs to open, the same for the native SDK and checkout.js.
function checkoutFor(reservation: Reservation, order: { id: string; amount: number; currency: string }, stayName: string) {
  const phone = reservation.guest_phone.replace(/\D/g, '').slice(-10);
  return {
    key: keyId(),
    order_id: order.id,
    amount: order.amount,
    currency: order.currency,
    name: 'VagaGo',
    description: `Booking fee · ${stayName}`.slice(0, 250),
    image: logo,
    prefill: { name: reservation.guest_name, contact: `+91${phone}`, ...(reservation.guest_email ? { email: reservation.guest_email } : {}) },
    notes: { reservation_id: reservation.id, reference: reservation.reference },
    theme: { color: '#D7263D' },
  };
}

const live = (reservation: Reservation) =>
  reservation.status === 'pending_payment' && reservation.hold_expires_at !== null && new Date(reservation.hold_expires_at).getTime() > Date.now();

export default {
  fetch: withSupabase({ auth: ['user', 'none'] }, async (req, ctx) => {
    if (req.method !== 'POST') return fail('Use POST', 405);
    const body = await req.json().catch(() => ({})) as Record<string, unknown>;
    const action = String(body.action ?? '');
    const admin = ctx.supabaseAdmin;
    const userId = ctx.authMode === 'user' ? ctx.userClaims?.id ?? null : null;

    const stayName = async (propertyId: string) =>
      (await admin.from('properties').select('name').eq('id', propertyId).maybeSingle()).data?.name ?? 'your stay';

    // A fresh order for a held booking, recorded so the webhook can find the booking later.
    const openOrder = async (reservation: Reservation) => {
      const order = await createOrder(reservation.booking_fee_paise, `${reservation.reference}-${Date.now().toString(36)}`,
        { reservation_id: reservation.id, reference: reservation.reference });
      const { error } = await admin.from('payments').insert({
        reservation_id: reservation.id, provider: 'razorpay', order_id: order.id, amount_paise: order.amount, status: 'pending',
      });
      if (error) throw new Error(error.message);
      return order;
    };

    // Refunds the booking's paid fee, if it has one. Razorpay returns the same refund if asked twice.
    const refundBookingFee = async (reservationId: string, reason: string) => {
      const { data: payment } = await admin.from('payments').select('provider_reference').eq('reservation_id', reservationId)
        .eq('provider', 'razorpay').eq('status', 'succeeded').order('paid_at', { ascending: false }).limit(1).maybeSingle();
      if (!payment?.provider_reference) return null;
      const refund = await refundPayment(payment.provider_reference as string, { reservation_id: reservationId, reason });
      await recordRefund(admin, payment.provider_reference as string, refund.id);
      return refund.id;
    };

    try {
      // The app calls this when the booking screen opens so the function is awake before "Pay" is tapped.
      if (action === 'ping') return reply({ ok: true });

      if (action === 'start') {
        if (!userId) return fail('Sign in to book', 401);
        if (!paymentsConfigured()) return fail('Online payment is being set up. Please try again in a little while.', 503);
        const guest = (body.guest ?? {}) as Record<string, string>;
        const { data, error } = await ctx.supabase.rpc('create_booking', {
          p_room_type_ids: body.roomTypeIds, p_check_in: body.checkIn, p_check_out: body.checkOut, p_guests: body.guests,
          p_guest_name: guest.name, p_guest_phone: guest.phone, p_guest_email: guest.email || null,
          p_special_requests: (body.specialRequests as string) || null, p_offer_code: (body.offerCode as string) || null,
        });
        if (error || !data) return fail(error?.message ?? 'Couldn’t hold these rooms. Please try again.');
        const reservation = data as Reservation;
        try {
          const [order, name] = await Promise.all([openOrder(reservation), stayName(reservation.property_id)]);
          return reply({ reservation, checkout: checkoutFor(reservation, order, name) });
        } catch (caught) {
          // No payment can happen without an order: release the hold straight away.
          await admin.from('reservations').update({ status: 'expired' }).eq('id', reservation.id).eq('status', 'pending_payment');
          console.error('order failed', caught);
          return fail('Couldn’t start the payment. Please try again.', 502);
        }
      }

      if (action === 'resume') {
        if (!userId) return fail('Sign in to continue', 401);
        if (!paymentsConfigured()) return fail('Online payment is being set up. Please try again in a little while.', 503);
        // RLS: guests can only read their own bookings.
        const { data } = await ctx.supabase.from('reservations').select('*').eq('id', String(body.reservationId ?? '')).maybeSingle();
        const reservation = data as Reservation | null;
        if (!reservation) return fail('Booking not found', 404);
        if (['confirmed', 'checked_in', 'completed'].includes(reservation.status)) return reply({ status: 'confirmed', reservation });
        if (!live(reservation)) return fail('Your rooms are no longer held. Start the booking again.', 409, { status: 'expired' });
        const { data: payment } = await admin.from('payments').select('order_id, amount_paise').eq('reservation_id', reservation.id)
          .eq('provider', 'razorpay').not('order_id', 'is', null).order('created_at', { ascending: false }).limit(1).maybeSingle();
        const [order, name] = await Promise.all([
          payment?.order_id ? { id: payment.order_id as string, amount: payment.amount_paise as number, currency: 'INR' } : openOrder(reservation),
          stayName(reservation.property_id),
        ]);
        return reply({ reservation, checkout: checkoutFor(reservation, order, name) });
      }

      if (action === 'checkout') {
        // The app opens the website's pay page with only the order id; everything shown there comes
        // from here, so a crafted link can't point a guest at someone else's payment.
        const { data: record } = await admin.from('payments').select('reservation_id, order_id, amount_paise')
          .eq('order_id', String(body.orderId ?? '')).maybeSingle();
        if (!record) return fail('This payment link isn’t valid.', 404);
        const { data } = await admin.from('reservations').select('*').eq('id', record.reservation_id).maybeSingle();
        const reservation = data as Reservation | null;
        if (!reservation) return fail('This payment link isn’t valid.', 404);
        if (['confirmed', 'checked_in', 'completed'].includes(reservation.status)) return reply({ status: 'confirmed', reservationId: reservation.id });
        if (reservation.status === 'cancelled') return reply({ status: 'cancelled', reservationId: reservation.id });
        if (!live(reservation)) return reply({ status: 'expired', reservationId: reservation.id });
        if (!paymentsConfigured()) return fail('Online payment is being set up. Please try again in a little while.', 503);
        const order = { id: record.order_id as string, amount: record.amount_paise as number, currency: 'INR' };
        return reply({
          status: 'pending', reservationId: reservation.id, holdExpiresAt: reservation.hold_expires_at,
          checkout: checkoutFor(reservation, order, await stayName(reservation.property_id)),
        });
      }

      if (action === 'verify') {
        const paymentId = String(body.razorpay_payment_id ?? '');
        const orderId = String(body.razorpay_order_id ?? '');
        const signature = String(body.razorpay_signature ?? '');
        const { data: record } = await admin.from('payments').select('order_id, reservation_id').eq('order_id', orderId).maybeSingle();
        if (!record) return fail('Payment not found', 404);
        // The signature proves Checkout saw this payment; Razorpay's own record is the final word.
        // The three checks are independent, so they run together.
        const [own, signed, payment] = await Promise.all([
          userId ? ctx.supabase.from('reservations').select('id').eq('id', record.reservation_id).maybeSingle().then((result) => result.data) : true,
          validPaymentSignature(record.order_id as string, paymentId, signature),
          fetchPayment(paymentId).catch(() => null),
        ]);
        if (!own) return fail('Payment not found', 404);
        if (!signed || !payment || payment.order_id !== record.order_id) return fail('This payment could not be verified.', 400);
        const settled = await settlePayment(admin, payment);
        return reply({ status: settled.outcome, reservationId: record.reservation_id });
      }

      if (action === 'cancel') {
        if (!userId) return fail('Sign in again to cancel this booking.', 401);
        const reservationId = String(body.reservationId ?? '');
        // The database decides who may cancel and until when (guests: until the stay starts).
        const { data, error } = await ctx.supabase.rpc('cancel_reservation', {
          p_reservation_id: reservationId, p_reason: (body.reason as string) || null,
        });
        if (error || !data) return fail(error?.message ?? 'Couldn’t cancel this booking. Please try again.');
        // Free cancellation: the booking fee goes back to the guest. If Razorpay is unreachable the
        // booking stays cancelled and an admin can refund it from the booking page.
        let refundId: string | null = null;
        try {
          refundId = await refundBookingFee(reservationId, 'cancelled');
        } catch (caught) {
          console.error('cancel refund failed', reservationId, caught);
        }
        return reply({ reservation: data, refunded: Boolean(refundId) });
      }

      if (action === 'refund') {
        if (!userId) return fail('Sign in as an admin', 401);
        const { data: isAdmin } = await admin.from('platform_admins').select('user_id').eq('user_id', userId).maybeSingle();
        if (!isAdmin) return fail('Only admins can refund', 403);
        const refundId = await refundBookingFee(String(body.reservationId ?? ''), 'admin');
        if (!refundId) return fail('This booking has no paid booking fee to refund.', 404);
        return reply({ status: 'refunded', refundId });
      }

      return fail('Unknown action');
    } catch (caught) {
      console.error(action, caught);
      if (caught instanceof GatewayError) return fail(caught.message, 502);
      return fail('Something went wrong with the payment. Please try again.', 500);
    }
  }),
};
