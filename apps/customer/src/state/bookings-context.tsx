import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { readCache, writeCache } from '@/lib/cache';
import { supabase } from '@/lib/supabase';
import { callPayments, PaymentError, type CheckoutOptions } from '@/lib/payments';
import type { BookingGuest } from './escape-context';

// pending_payment: rooms held while the guest pays; expired: the hold ran out unpaid.
export type BookingStatus = 'pending_payment' | 'expired' | 'confirmed' | 'checked_in' | 'completed' | 'cancelled' | 'no_show';
export type Payment = {
  status: 'none' | 'pending' | 'succeeded' | 'failed' | 'refunded';
  method: string | null;
  paymentId: string | null;
  paidAt: string | null;
  error: string | null;
};
export type Booking = {
  id: string;
  reference: string;
  stayId: string;
  roomOptionId: string;
  // Every room in the booking (the first is roomOptionId).
  roomOptionIds: string[];
  checkIn: string;
  checkOut: string;
  guests: number;
  nights: number;
  total: number;
  discount: number;
  fee: number;
  offerCode: string | null;
  guest: BookingGuest;
  status: BookingStatus;
  createdAt: string;
  // While pending_payment: when the held rooms are released.
  holdExpiresAt: string | null;
  cancellationReason: string | null;
  // The online booking-fee payment (Razorpay).
  payment: Payment;
};
export type NewBooking = {
  roomOptionIds: string[];
  checkIn: string;
  checkOut: string;
  guests: number;
  guest: BookingGuest;
  offerCode?: string | null;
};
export type ExactAddress = {
  addressLine: string;
  city: string;
  state: string;
  postalCode: string;
  latitude: number;
  longitude: number;
  arrivalInstructions: string | null;
  contactPhone: string | null;
};

type BookingsState = {
  ready: boolean;
  bookings: Booking[];
  // Holds the rooms and opens a payment order. The booking is confirmed once the payment succeeds.
  startBooking: (booking: NewBooking) => Promise<{ booking: Booking; checkout: CheckoutOptions }>;
  // Payment details for a booking that is still held.
  resumePayment: (id: string) => Promise<{ booking: Booking; checkout: CheckoutOptions | null }>;
  // One booking, fresh from the server (used while a payment is being confirmed).
  refreshBooking: (id: string) => Promise<Booking | null>;
  cancelBooking: (id: string) => Promise<void>;
  refresh: () => Promise<void>;
  getAddress: (id: string) => Promise<ExactAddress | null>;
};

const BookingsContext = createContext<BookingsState | null>(null);
const cacheKey = '@vagago/reservations:v5';
const addressKey = '@vagago/addresses:v1';
// Bookings only change when the guest or the property acts, so refetch at most once a minute.
const minRefreshMs = 60 * 1000;
const columns = 'id, reference, property_id, room_type_id, check_in, check_out, guests, nights, total_paise, discount_paise, booking_fee_paise, offer_code, guest_name, guest_phone, guest_email, status, created_at, hold_expires_at, cancellation_reason, reservation_rooms (room_type_id), payments (provider, status, provider_reference, method, paid_at, error_description, created_at)';

type ReservationRow = {
  id: string; reference: string; property_id: string; room_type_id: string; check_in: string; check_out: string;
  guests: number; nights: number | null; total_paise: number; discount_paise: number | null; booking_fee_paise: number | null; offer_code: string | null; guest_name: string; guest_phone: string; guest_email: string | null;
  status: BookingStatus; created_at: string; hold_expires_at?: string | null; cancellation_reason?: string | null;
  reservation_rooms?: { room_type_id: string }[];
  payments?: { provider: string; status: Exclude<Payment['status'], 'none'>; provider_reference: string | null; method: string | null; paid_at: string | null; error_description: string | null; created_at: string }[];
};

function paymentOf(row: ReservationRow): Payment {
  const latest = (row.payments ?? []).filter((payment) => payment.provider === 'razorpay').sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  return latest
    ? { status: latest.status, method: latest.method, paymentId: latest.provider_reference, paidAt: latest.paid_at, error: latest.error_description }
    : { status: 'none', method: null, paymentId: null, paidAt: null, error: null };
}

function toBooking(row: ReservationRow): Booking {
  return {
    id: row.id, reference: row.reference, stayId: row.property_id, roomOptionId: row.room_type_id,
    roomOptionIds: row.reservation_rooms?.length ? row.reservation_rooms.map((room) => room.room_type_id) : [row.room_type_id],
    checkIn: row.check_in, checkOut: row.check_out, guests: row.guests, nights: row.nights ?? 0, total: row.total_paise / 100,
    discount: (row.discount_paise ?? 0) / 100, fee: (row.booking_fee_paise ?? 0) / 100, offerCode: row.offer_code ?? null,
    guest: { fullName: row.guest_name, mobile: row.guest_phone, email: row.guest_email ?? '' },
    status: row.status, createdAt: row.created_at, holdExpiresAt: row.hold_expires_at ?? null,
    cancellationReason: row.cancellation_reason ?? null, payment: paymentOf(row),
  };
}

const friendlyErrors: Record<string, string> = {
  'Sold out for these dates': 'These rooms were just booked for your dates. Try different dates or rooms.',
  'This stay is not available': 'This stay is no longer available.',
};

function bookingError(message: string) {
  const known = Object.keys(friendlyErrors).find((key) => message.includes(key));
  if (known) return friendlyErrors[known];
  if (/fit up to|past|one year ahead|1 to 30 nights|offer|rooms|payment|taking bookings/i.test(message)) return message;
  return 'Couldn’t start your booking. Check your connection and try again.';
}

// Guests book without creating an account: the first booking signs this device in anonymously.
async function ensureSession() {
  const { data } = await supabase.auth.getSession();
  if (data.session) return data.session.user.id;
  const { data: signIn, error } = await supabase.auth.signInAnonymously();
  if (error || !signIn.user) throw new Error('Booking is unavailable right now. Please try again later.');
  return signIn.user.id;
}

const byCheckIn = (list: Booking[]) => [...list].sort((a, b) => a.checkIn.localeCompare(b.checkIn));

export function BookingsProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const fetchedAt = useRef(0);
  const inFlight = useRef<Promise<void> | null>(null);
  const addresses = useRef<Record<string, ExactAddress>>({});

  const save = useCallback((next: Booking[]) => {
    setBookings(next);
    writeCache(cacheKey, next);
  }, []);

  // Adds or replaces one booking in the list (and the cache).
  const upsert = useCallback((booking: Booking) => {
    setBookings((previous) => {
      const next = byCheckIn(previous.some((item) => item.id === booking.id) ? previous.map((item) => item.id === booking.id ? booking : item) : [...previous, booking]);
      writeCache(cacheKey, next);
      return next;
    });
  }, []);

  const fetchBookings = useCallback(async (force = false) => {
    if (!force && Date.now() - fetchedAt.current < minRefreshMs) return;
    inFlight.current ??= (async () => {
      const { data: session } = await supabase.auth.getSession();
      // No session means this device has never booked: nothing to fetch.
      if (!session.session) return;
      const { data, error } = await supabase.from('reservations').select(columns).order('check_in', { ascending: true });
      if (!error && data) {
        fetchedAt.current = Date.now();
        save((data as unknown as ReservationRow[]).map(toBooking));
      }
    })().finally(() => { inFlight.current = null; });
    return inFlight.current;
  }, [save]);

  useEffect(() => {
    void Promise.all([readCache<Booking[]>(cacheKey), readCache<Record<string, ExactAddress>>(addressKey)]).then(([cached, cachedAddresses]) => {
      if (cached) setBookings(cached.value);
      if (cachedAddresses) addresses.current = cachedAddresses.value;
      setReady(true);
      void fetchBookings(true);
    });
  }, [fetchBookings]);

  const startBooking = useCallback(async (input: NewBooking) => {
    await ensureSession();
    try {
      const { reservation, checkout } = await callPayments<{ reservation: ReservationRow; checkout: CheckoutOptions }>({
        action: 'start', roomTypeIds: input.roomOptionIds, checkIn: input.checkIn, checkOut: input.checkOut, guests: input.guests,
        guest: { name: input.guest.fullName, phone: input.guest.mobile, email: input.guest.email || null }, offerCode: input.offerCode ?? null,
      });
      const booking = { ...toBooking(reservation), roomOptionIds: input.roomOptionIds };
      upsert(booking);
      return { booking, checkout };
    } catch (error) {
      throw new Error(bookingError(error instanceof Error ? error.message : ''));
    }
  }, [upsert]);

  const refreshBooking = useCallback(async (id: string) => {
    const { data, error } = await supabase.from('reservations').select(columns).eq('id', id).maybeSingle();
    if (error || !data) return null;
    const booking = toBooking(data as unknown as ReservationRow);
    upsert(booking);
    return booking;
  }, [upsert]);

  const resumePayment = useCallback(async (id: string) => {
    try {
      const result = await callPayments<{ reservation: ReservationRow; checkout?: CheckoutOptions }>({ action: 'resume', reservationId: id });
      const booking = (await refreshBooking(id)) ?? toBooking(result.reservation);
      return { booking, checkout: result.checkout ?? null };
    } catch (error) {
      if (error instanceof PaymentError && error.status === 'expired') await refreshBooking(id);
      throw error;
    }
  }, [refreshBooking]);

  // Cancelling refunds the booking fee (free cancellation), so it goes through the payments server.
  const cancelBooking = useCallback(async (id: string) => {
    try {
      await callPayments<{ reservation: ReservationRow; refunded: boolean }>({ action: 'cancel', reservationId: id });
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      throw new Error(/already started|only confirmed/i.test(message) ? message.replace('Only confirmed bookings can be cancelled', 'This booking can no longer be cancelled.') : 'Couldn’t cancel this booking. Please try again.');
    } finally {
      await refreshBooking(id);
    }
  }, [refreshBooking]);

  // Exact addresses rarely change, so each is fetched once and kept on the device.
  const getAddress = useCallback(async (id: string) => {
    if (addresses.current[id]) return addresses.current[id];
    const { data, error } = await supabase.rpc('reservation_location', { p_reservation_id: id });
    const row = !error && Array.isArray(data) ? data[0] : null;
    if (!row) return null;
    const address: ExactAddress = {
      addressLine: row.address_line, city: row.city, state: row.state, postalCode: row.postal_code,
      latitude: Number(row.latitude), longitude: Number(row.longitude),
      arrivalInstructions: row.arrival_instructions, contactPhone: row.contact_phone,
    };
    addresses.current = { ...addresses.current, [id]: address };
    writeCache(addressKey, addresses.current);
    return address;
  }, []);

  const refresh = useCallback(() => fetchBookings(false), [fetchBookings]);
  const value = useMemo(() => ({ ready, bookings, startBooking, resumePayment, refreshBooking, cancelBooking, refresh, getAddress }),
    [ready, bookings, startBooking, resumePayment, refreshBooking, cancelBooking, refresh, getAddress]);
  return <BookingsContext value={value}>{children}</BookingsContext>;
}

export function useBookings(): BookingsState {
  const context = use(BookingsContext);
  if (!context) throw new Error('useBookings must be used within BookingsProvider.');
  return context;
}

// Paid and confirmed (or past that point): the bookings a guest really has.
export const isPaidBooking = (booking: Booking) => !['pending_payment', 'expired'].includes(booking.status);
// Seconds left on a held booking (0 when the hold is over).
export const holdSecondsLeft = (booking: Booking, now = Date.now()) =>
  booking.status === 'pending_payment' && booking.holdExpiresAt ? Math.max(0, Math.floor((new Date(booking.holdExpiresAt).getTime() - now) / 1000)) : 0;
