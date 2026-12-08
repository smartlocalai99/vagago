-- A booking now waits for its online payment: 'pending_payment' holds the rooms for a few
-- minutes while the guest pays; 'expired' is a hold whose payment never arrived.
alter type public.reservation_status add value if not exists 'pending_payment';
alter type public.reservation_status add value if not exists 'expired';
