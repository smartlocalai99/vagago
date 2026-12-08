import { Row, StatusPill } from '@/components/admin/ui';
import { bookingPaymentOf, type Reservation } from '@/lib/data';
import { dayMonth, money } from '@/lib/format';

export function BookingRow({ booking, hotel }: { booking: Reservation; hotel?: string }) {
  return <Row href={`/admin/bookings/view/?id=${booking.id}`}>
    <div className="min-w-0 flex-1">
      <div className="flex items-center gap-2">
        <p className="truncate text-[15px] font-semibold">{booking.guest_name}</p>
        <StatusPill reservation={booking.status} />
        {booking.status === 'cancelled' && bookingPaymentOf(booking)?.status === 'succeeded' ? <span className="shrink-0 rounded-full bg-warn-soft px-2 py-0.5 text-[11px] font-bold text-warn">Refund due</span> : null}
      </div>
      <p className="truncate text-[13px] text-muted">{hotel ?? 'Hotel'} · {dayMonth(booking.check_in)} – {dayMonth(booking.check_out)} · {booking.guests} guests</p>
    </div>
    <p className="shrink-0 text-[14px] font-bold tabular-nums">{money(booking.total_paise)}</p>
  </Row>;
}
