import { useEffect } from 'react';
import { isBooking, isListedReservation, refreshReservation, type Reservation } from './data';
import { supabase } from './supabase';

// One subscription for the whole dashboard. Bookings are patched into the cached list as they
// change, so they appear without polling. A booking counts once its payment confirms it: holds
// waiting for payment never show, and the "new booking" alert fires on confirmation.
export function useReservationStream(enabled: boolean, onNewBooking: (booking: Reservation) => void) {
  useEffect(() => {
    if (!enabled) return;
    const channel = supabase.channel('admin-reservations')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reservations' }, (payload) => {
        if (payload.eventType === 'DELETE') return;
        const row = payload.new as Reservation;
        if (!isBooking(row.status)) return;
        void (async () => {
          const listed = await isListedReservation(row.id);
          // Fetch the rooms and payments too (realtime events carry only the bare row).
          const booking = await refreshReservation(row.id);
          if (!listed && row.status === 'confirmed') onNewBooking(booking ?? row);
        })();
      })
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [enabled, onNewBooking]);
}
