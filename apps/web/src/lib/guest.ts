import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

let client: SupabaseClient<Database> | null = null;

// Guests book without an account, exactly like the app: the first booking signs this browser
// in anonymously. Created on first use so pages that only browse never start a session.
export function guest() {
  client ??= createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'vagago-guest-auth' },
  });
  return client;
}

export async function hasGuestSession() {
  const { data } = await guest().auth.getSession();
  return Boolean(data.session);
}

export async function ensureGuest() {
  if (await hasGuestSession()) return;
  const { error } = await guest().auth.signInAnonymously();
  if (error) throw new Error('Booking is unavailable right now. Please try again later.');
}

const friendly: Record<string, string> = {
  'Sold out for these dates': 'This stay is already booked for these dates. Try different dates.',
  'This stay is not available': 'This stay is no longer available.',
};

export function bookingError(message: string) {
  const known = Object.keys(friendly).find((text) => message.includes(text));
  if (known) return friendly[known];
  if (/unavailable right now|fits? up to|past|one year ahead|1 to 30 nights|payment|being set up|load the payment page/i.test(message)) return message;
  return 'Couldn’t start your booking. Check your connection and try again.';
}

export type TripPayment = { status: 'pending' | 'succeeded' | 'failed' | 'refunded'; method: string | null; provider_reference: string | null; paid_at: string | null; created_at: string };

export type Trip = Pick<Database['public']['Tables']['reservations']['Row'],
  'id' | 'reference' | 'property_id' | 'room_type_id' | 'check_in' | 'check_out' | 'nights' | 'guests' | 'total_paise' | 'booking_fee_paise' | 'status' | 'guest_name' | 'guest_phone' | 'created_at' | 'hold_expires_at' | 'cancellation_reason'>
  & { properties: { name: string; slug: string; area: string; property_photos: { storage_path: string; sort_order: number }[] } | null; payments: TripPayment[] };

export const tripColumns = 'id, reference, property_id, room_type_id, check_in, check_out, nights, guests, total_paise, booking_fee_paise, status, guest_name, guest_phone, created_at, hold_expires_at, cancellation_reason, properties (name, slug, area, property_photos (storage_path, sort_order)), payments (status, method, provider_reference, paid_at, created_at)';

// The latest payment attempt for a booking (one order per booking, retried on the same order).
export const tripPayment = (trip: Trip) => [...(trip.payments ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at))[0] ?? null;

// Unpaid holds that ran out were never bookings.
export const isLapsedHold = (trip: Pick<Trip, 'status' | 'hold_expires_at'>, now = Date.now()) =>
  trip.status === 'expired' || (trip.status === 'pending_payment' && (!trip.hold_expires_at || new Date(trip.hold_expires_at).getTime() <= now));
