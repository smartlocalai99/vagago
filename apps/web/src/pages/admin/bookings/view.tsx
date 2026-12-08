import { useRouter } from 'next/router';
import { useState, type ReactNode } from 'react';
import { Shell } from '@/components/admin/shell';
import { Icon } from '@/components/icons';
import { Button, Empty, Loading, StatusPill } from '@/components/admin/ui';
import { bookingPaymentOf, cancelReservation, refundBookingFee, setReservationStatus, useProperties, useReservations, type ReservationStatus } from '@/lib/data';
import { paymentMethodLabel } from '@/lib/payments';
import { fullDate, money, todayInIndia } from '@/lib/format';

function Line({ label, children }: { label: string; children: ReactNode }) {
  return <div className="flex justify-between gap-4 border-b border-line px-4 py-3 text-[14px]">
    <span className="text-muted">{label}</span><span className="text-right font-semibold">{children}</span>
  </div>;
}

// The ₹249 booking fee, paid online through Razorpay before the booking was confirmed.
function FeePayment({ fee, payment, cancelled, busy, onRefund }: { fee: number; payment: ReturnType<typeof bookingPaymentOf>; cancelled: boolean; busy: boolean; onRefund: () => void }) {
  const state = payment?.status ?? 'none';
  const refundDue = cancelled && state === 'succeeded';
  const tone = refundDue ? 'bg-warn-soft text-warn' : state === 'succeeded' ? 'bg-ok-soft text-ok' : state === 'refunded' ? 'bg-surface text-muted' : 'bg-surface text-muted';
  const label = refundDue ? 'Refund due' : { none: 'Not paid online', pending: 'Not paid', failed: 'Not paid', succeeded: 'Paid', refunded: 'Refunded' }[state];
  const method = payment?.method ? paymentMethodLabel(payment.method) : null;
  const when = (time: string) => new Date(time).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
  return <section className="mx-4 mb-4 rounded-2xl border border-line p-4">
    <div className="flex items-center justify-between gap-3">
      <p className="text-[15px] font-bold">Booking fee {money(fee)}</p>
      <span className={`rounded-full px-2.5 py-1 text-[12px] font-bold ${tone}`}>{label}</span>
    </div>
    {payment?.paid_at ? <p className="mt-1.5 text-[13px] text-muted">{method ? `${method} · ` : ''}paid {when(payment.paid_at)}{payment.provider_reference ? ` · ${payment.provider_reference}` : ''}</p> : null}
    {payment?.refunded_at ? <p className="mt-1 text-[13px] text-muted">Refunded {when(payment.refunded_at)}{payment.refund_id ? ` · ${payment.refund_id}` : ''}. Reaches the guest in 5–7 working days.</p> : null}
    {!payment ? <p className="mt-1.5 text-[13px] text-muted">Booked before online payments; the guest pays everything at the stay.</p> : null}
    {state === 'succeeded' ? <Button className="mt-3 w-full" variant={refundDue ? 'primary' : 'secondary'} disabled={busy} onClick={onRefund}>Refund {money(fee)} to the guest</Button> : null}
  </section>;
}

export default function BookingView() {
  const router = useRouter();
  const id = typeof router.query.id === 'string' ? router.query.id : undefined;
  const { data: bookings, isLoading } = useReservations();
  const { data: hotels } = useProperties();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const booking = bookings?.find((item) => item.id === id);

  if (!router.isReady || isLoading) return <Shell title="Booking" back="/admin/bookings/"><Loading /></Shell>;
  if (!booking) return <Shell title="Booking" back="/admin/bookings/"><Empty icon="calendar" title="Booking not found" body="It may be older than two months." /></Shell>;

  const hotel = hotels?.find((item) => item.id === booking.property_id);
  const phone = booking.guest_phone.replace(/\D/g, '').slice(-10);
  const today = todayInIndia();
  const rooms = (booking.reservation_rooms ?? []).flatMap((room) => room.room_types ? [room.room_types.name] : []);
  const payment = bookingPaymentOf(booking);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try { await action(); } catch (caught) { setError(caught instanceof Error ? caught.message : 'Something went wrong.'); }
    setBusy(false);
  }
  const move = (status: ReservationStatus) => run(() => setReservationStatus(booking.id, status));
  const cancel = () => {
    const paid = payment?.status === 'succeeded';
    const reason = window.prompt(`Reason for cancelling (the guest sees it).${paid ? ` The ${money(booking.booking_fee_paise)} booking fee is refunded to the guest.` : ''}`, '');
    if (reason !== null) void run(() => cancelReservation(booking.id, reason));
  };
  const refund = () => {
    if (window.confirm(`Refund ${money(booking.booking_fee_paise)} to ${booking.guest_name}? The booking itself stays as it is.`)) void run(() => refundBookingFee(booking.id));
  };

  const actions = booking.status === 'confirmed'
    ? <div className="grid gap-2">
      <Button disabled={busy || booking.check_in > today} onClick={() => void move('checked_in')}>{booking.check_in > today ? `Check-in opens ${fullDate(booking.check_in)}` : 'Check in guest'}</Button>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" disabled={busy || booking.check_in > today} onClick={() => void move('no_show')}>No-show</Button>
        <Button variant="danger" disabled={busy} onClick={cancel}>Cancel</Button>
      </div>
    </div>
    : booking.status === 'checked_in' ? <Button disabled={busy} onClick={() => void move('completed')}>Check out guest</Button> : null;

  return <Shell title={booking.reference} back="/admin/bookings/" footer={actions}>
    <div className="px-4 pt-5 pb-4">
      <StatusPill reservation={booking.status} />
      <h2 className="mt-2 text-[24px] leading-tight font-bold">{booking.guest_name}</h2>
      <p className="mt-1 text-[14px] text-muted">{hotel?.name ?? 'Hotel'}{hotel?.area ? ` · ${hotel.area}` : ''}</p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <a href={`tel:+91${phone}`} className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-forest-soft font-bold text-forest"><Icon name="phone" size={18} />Call</a>
        <a href={`https://wa.me/91${phone}`} target="_blank" rel="noreferrer" className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-forest-soft font-bold text-forest"><Icon name="message" size={18} />WhatsApp</a>
      </div>
    </div>
    {booking.booking_fee_paise ? <FeePayment fee={booking.booking_fee_paise} payment={payment} cancelled={booking.status === 'cancelled'} busy={busy} onRefund={refund} /> : null}
    {error ? <p className="mx-4 mb-3 rounded-xl bg-danger-soft px-4 py-3 text-[13px] text-danger">{error}</p> : null}
    <div className="border-t border-line">
      <Line label="Check-in">{fullDate(booking.check_in)}</Line>
      <Line label="Check-out">{fullDate(booking.check_out)}</Line>
      <Line label="Stay">{booking.nights} {booking.nights === 1 ? 'night' : 'nights'} · {booking.guests} {booking.guests === 1 ? 'guest' : 'guests'}</Line>
      {rooms.length ? <Line label={rooms.length === 1 ? 'Room' : `${rooms.length} rooms`}>{rooms.join(' + ')}</Line> : null}
      <Line label="Total">{money(booking.total_paise)}</Line>
      <Line label="Pay at the stay">{money(payment?.status === 'succeeded' || payment?.status === 'refunded' ? booking.total_paise - booking.booking_fee_paise : booking.total_paise)}</Line>
      <Line label="Phone">+91 {phone}</Line>
      {booking.guest_email ? <Line label="Email">{booking.guest_email}</Line> : null}
      <Line label="Booked on">{new Date(booking.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</Line>
      {booking.special_requests ? <Line label="Requests">{booking.special_requests}</Line> : null}
      {booking.cancellation_reason ? <Line label="Cancel reason">{booking.cancellation_reason}</Line> : null}
    </div>
  </Shell>;
}
