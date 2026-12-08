-- Online payment of the booking fee through Razorpay.
-- A booking starts as 'pending_payment' and holds its rooms for 15 minutes. It becomes
-- 'confirmed' only when the payment gateway reports a successful payment (the app's
-- signature check or the webhook, whichever arrives first). Unpaid holds expire.

-- 1. Holds -------------------------------------------------------------------
alter table public.reservations add column hold_expires_at timestamptz;
create index reservations_pending_hold_idx on public.reservations (hold_expires_at) where status = 'pending_payment';
comment on column public.reservations.hold_expires_at is 'While pending_payment: the rooms are held for the guest until this time.';

-- 2. Payments: one row per gateway order, written only by the server -----------
alter table public.payments
  add column order_id text unique,
  add column method text,
  add column error_description text,
  add column paid_at timestamptz,
  add column refund_id text,
  add column refunded_at timestamptz,
  add column updated_at timestamptz not null default now();
drop policy "Admins record payments (delete)" on public.payments;
drop policy "Admins record payments (insert)" on public.payments;
drop policy "Admins record payments (update)" on public.payments;
revoke insert, update, delete on public.payments from authenticated;

-- Each webhook delivery is stored once; Razorpay may deliver an event more than once.
create table public.payment_events (
  id text primary key,
  event text not null,
  payload jsonb not null,
  received_at timestamptz not null default now()
);
alter table public.payment_events enable row level security;
revoke all on public.payment_events from anon, authenticated;

-- 3. Live holds count as taken rooms ---------------------------------------------
create or replace function public.room_availability(p_room_type_id uuid, p_check_in date, p_check_out date)
returns smallint
language plpgsql stable security definer set search_path = '' as $$
declare
  v_room public.room_types;
  v_free integer;
begin
  select * into v_room from public.room_types where id = p_room_type_id;
  if v_room.id is null or not v_room.is_active
     or not (private.is_published(v_room.property_id) or private.is_admin() or private.is_property_member(v_room.property_id)) then
    return 0;
  end if;
  if p_check_out <= p_check_in or p_check_out - p_check_in > 30 then
    raise exception 'Choose a stay of 1 to 30 nights' using errcode = '22023';
  end if;
  select min(v_room.total_units - coalesce(b.blocked_units, 0) - coalesce(booked.units, 0))
    into v_free
  from generate_series(p_check_in, p_check_out - 1, interval '1 day') as d(day)
  left join public.inventory_blocks b on b.room_type_id = p_room_type_id and b.stay_date = d.day::date
  left join lateral (
    select count(*) as units from public.reservation_rooms rr
    join public.reservations r on r.id = rr.reservation_id
    where rr.room_type_id = p_room_type_id
      and (r.status in ('confirmed', 'checked_in') or (r.status = 'pending_payment' and r.hold_expires_at > now()))
      and r.check_in <= d.day::date and r.check_out > d.day::date
  ) booked on true;
  return greatest(coalesce(v_free, 0), 0);
end;
$$;

-- 4. Starting a booking places a 15-minute hold -------------------------------------
create or replace function public.create_booking(
  p_room_type_ids uuid[],
  p_check_in date,
  p_check_out date,
  p_guests smallint,
  p_guest_name text,
  p_guest_phone text,
  p_guest_email text default null,
  p_special_requests text default null,
  p_offer_code text default null
) returns public.reservations
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_ids uuid[] := array(select distinct unnest(p_room_type_ids));
  v_room public.room_types;
  v_property uuid;
  v_capacity integer := 0;
  v_found integer := 0;
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_subtotal integer;
  v_offer text := nullif(upper(trim(p_offer_code)), '');
  v_percent integer := 0;
  v_discount integer := 0;
  -- Flat booking fee on every booking, in paise. Paid online to confirm the booking.
  v_fee integer := 24900;
  v_reservation public.reservations;
  v_reference text;
begin
  if v_user is null then
    raise exception 'Sign in to book' using errcode = '42501';
  end if;
  if coalesce(cardinality(v_ids), 0) not between 1 and 6 then
    raise exception 'Choose 1 to 6 rooms' using errcode = '22023';
  end if;
  if p_check_in < v_today then
    raise exception 'Check-in cannot be in the past' using errcode = '22023';
  end if;
  if p_check_in > v_today + 365 then
    raise exception 'Bookings open up to one year ahead' using errcode = '22023';
  end if;

  -- One checkout at a time: starting again releases this guest's earlier unpaid holds.
  update public.reservations set status = 'expired'
  where customer_id = v_user and status = 'pending_payment';

  if v_offer = 'WELCOME12' then
    if exists (select 1 from public.reservations where customer_id = v_user and status not in ('cancelled', 'pending_payment', 'expired')) then
      raise exception 'The first-stay offer is only for your first booking' using errcode = '22023';
    end if;
    v_percent := 12;
  elsif v_offer is not null then
    if v_offer <> upper(to_char(v_today, 'FMMon')) || '10' then
      raise exception 'This offer is not available' using errcode = '22023';
    end if;
    v_percent := 10;
  end if;

  -- Lock the rooms (in a fixed order) so two guests cannot take the last unit at the same time.
  for v_room in select * from public.room_types where id = any(v_ids) order by id for update loop
    if not v_room.is_active or not private.is_published(v_room.property_id) then
      raise exception 'This stay is not available' using errcode = 'P0002';
    end if;
    if v_property is null then
      v_property := v_room.property_id;
    elsif v_property <> v_room.property_id then
      raise exception 'Choose rooms from one stay' using errcode = '22023';
    end if;
    if public.room_availability(v_room.id, p_check_in, p_check_out) < 1 then
      raise exception 'Sold out for these dates' using errcode = 'P0001';
    end if;
    v_capacity := v_capacity + v_room.max_guests;
    v_found := v_found + 1;
  end loop;
  if v_found <> cardinality(v_ids) then
    raise exception 'This stay is not available' using errcode = 'P0002';
  end if;
  if not exists (select 1 from public.properties where id = v_property and accepts_bookings) then
    raise exception 'This stay is not taking bookings yet' using errcode = 'P0002';
  end if;
  if p_guests < 1 or p_guests > v_capacity then
    raise exception 'These rooms fit up to % guests. Add another room.', v_capacity using errcode = '22023';
  end if;

  select sum(coalesce(dr.rate_paise, rt.base_rate_paise)) into v_subtotal
  from public.room_types rt
  cross join generate_series(p_check_in, p_check_out - 1, interval '1 day') as d(day)
  left join public.daily_rates dr on dr.room_type_id = rt.id and dr.stay_date = d.day::date
  where rt.id = any(v_ids);
  v_discount := round(v_subtotal * v_percent / 100.0);

  loop
    v_reference := 'VG-' || upper(substr(translate(encode(extensions.gen_random_bytes(6), 'base64'), '+/=0O1Il', ''), 1, 6));
    exit when char_length(v_reference) = 9 and not exists (select 1 from public.reservations where reference = v_reference);
  end loop;

  insert into public.reservations (reference, customer_id, property_id, room_type_id, units, check_in, check_out, guests,
    subtotal_paise, taxes_paise, discount_paise, booking_fee_paise, total_paise, offer_code, guest_name, guest_phone, guest_email,
    special_requests, status, hold_expires_at)
  values (v_reference, v_user, v_property, p_room_type_ids[1], cardinality(v_ids), p_check_in, p_check_out, p_guests,
    v_subtotal, 0, v_discount, v_fee, v_subtotal - v_discount + v_fee, case when v_percent > 0 then v_offer end,
    trim(p_guest_name), regexp_replace(p_guest_phone, '[\s-]', '', 'g'),
    nullif(trim(p_guest_email), ''), nullif(trim(p_special_requests), ''), 'pending_payment', now() + interval '15 minutes')
  returning * into v_reservation;

  insert into public.reservation_rooms (reservation_id, room_type_id, subtotal_paise)
  select v_reservation.id, rt.id, sum(coalesce(dr.rate_paise, rt.base_rate_paise))
  from public.room_types rt
  cross join generate_series(p_check_in, p_check_out - 1, interval '1 day') as d(day)
  left join public.daily_rates dr on dr.room_type_id = rt.id and dr.stay_date = d.day::date
  where rt.id = any(v_ids)
  group by rt.id;

  insert into public.reservation_nights (reservation_id, stay_date, rate_paise)
  select v_reservation.id, d.day::date, sum(coalesce(dr.rate_paise, rt.base_rate_paise))
  from public.room_types rt
  cross join generate_series(p_check_in, p_check_out - 1, interval '1 day') as d(day)
  left join public.daily_rates dr on dr.room_type_id = rt.id and dr.stay_date = d.day::date
  where rt.id = any(v_ids)
  group by d.day;

  return v_reservation;
end;
$$;

-- 5. Payment outcomes, recorded by the server only ------------------------------------

-- A verified, captured payment for an order. Confirms the booking when its rooms are still
-- held (or still free); otherwise cancels it and asks the caller to refund the payment.
-- Safe to call more than once for the same payment.
create function public.confirm_booking_payment(p_order_id text, p_payment_id text, p_method text, p_amount integer)
returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_payment public.payments;
  v_reservation public.reservations;
  v_free boolean := true;
  v_room uuid;
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
begin
  select * into v_payment from public.payments where order_id = p_order_id for update;
  if v_payment.id is null then
    return jsonb_build_object('outcome', 'unknown_order');
  end if;
  select * into v_reservation from public.reservations where id = v_payment.reservation_id for update;

  -- This payment is already recorded: report the booking as it stands. A cancelled booking whose
  -- fee was not refunded yet (say the refund call failed) asks for the refund again.
  if v_payment.provider_reference = p_payment_id and v_payment.status in ('succeeded', 'refunded') then
    if v_payment.status = 'succeeded' and v_reservation.status = 'cancelled' then
      return jsonb_build_object('outcome', 'refund_needed', 'reason', 'cancelled', 'reservation_id', v_reservation.id);
    end if;
    return jsonb_build_object('outcome', case when v_payment.status = 'refunded' then 'refunded' else 'confirmed' end,
      'reservation_id', v_reservation.id);
  end if;
  -- A second, different payment on an order that is already settled: refund that one and leave
  -- the booking as it is.
  if v_payment.status in ('succeeded', 'refunded') then
    return jsonb_build_object('outcome', 'refund_needed', 'reason', 'duplicate', 'reservation_id', v_reservation.id,
      'booking_kept', v_payment.status = 'succeeded' and v_reservation.status in ('confirmed', 'checked_in', 'completed', 'no_show'));
  end if;
  -- The booking was already paid through another order.
  if exists (select 1 from public.payments where reservation_id = v_reservation.id and id <> v_payment.id and status = 'succeeded') then
    return jsonb_build_object('outcome', 'refund_needed', 'reason', 'duplicate', 'reservation_id', v_reservation.id,
      'booking_kept', v_reservation.status in ('confirmed', 'checked_in', 'completed', 'no_show'));
  end if;
  if p_amount is distinct from v_payment.amount_paise then
    return jsonb_build_object('outcome', 'refund_needed', 'reason', 'amount_mismatch', 'reservation_id', v_reservation.id);
  end if;

  update public.payments
  set status = 'succeeded', provider_reference = p_payment_id, method = coalesce(p_method, method),
      paid_at = coalesce(paid_at, now()), error_description = null, updated_at = now()
  where id = v_payment.id;

  if v_reservation.status in ('confirmed', 'checked_in', 'completed', 'no_show') then
    return jsonb_build_object('outcome', 'confirmed', 'reservation_id', v_reservation.id);
  end if;

  if v_reservation.status = 'pending_payment' and v_reservation.hold_expires_at > now() then
    update public.reservations set status = 'confirmed', hold_expires_at = null where id = v_reservation.id;
    return jsonb_build_object('outcome', 'confirmed', 'reservation_id', v_reservation.id);
  end if;

  -- The hold ran out before the money arrived: confirm only if every room is still free.
  if v_reservation.status in ('pending_payment', 'expired') and v_reservation.check_in >= v_today then
    perform 1 from public.room_types
    where id in (select room_type_id from public.reservation_rooms where reservation_id = v_reservation.id)
    order by id for update;
    for v_room in select room_type_id from public.reservation_rooms where reservation_id = v_reservation.id loop
      if public.room_availability(v_room, v_reservation.check_in, v_reservation.check_out) < 1 then
        v_free := false;
      end if;
    end loop;
    if v_free then
      update public.reservations set status = 'confirmed', hold_expires_at = null where id = v_reservation.id;
      return jsonb_build_object('outcome', 'confirmed', 'reservation_id', v_reservation.id);
    end if;
  end if;

  update public.reservations
  set status = 'cancelled', cancelled_at = now(), hold_expires_at = null,
      cancellation_reason = 'The rooms were taken before your payment arrived. The booking fee is refunded in full.'
  where id = v_reservation.id and status in ('pending_payment', 'expired');
  return jsonb_build_object('outcome', 'refund_needed', 'reason', 'unavailable', 'reservation_id', v_reservation.id);
end;
$$;

-- A failed attempt. The guest can try again on the same order while the hold lasts.
create function public.fail_booking_payment(p_order_id text, p_payment_id text, p_error text)
returns void
language sql volatile security definer set search_path = '' as $$
  update public.payments
  set status = 'failed', provider_reference = coalesce(p_payment_id, provider_reference),
      error_description = left(nullif(trim(p_error), ''), 300), updated_at = now()
  where order_id = p_order_id and status in ('pending', 'failed');
$$;

create function public.record_payment_refund(p_payment_id text, p_refund_id text)
returns void
language sql volatile security definer set search_path = '' as $$
  update public.payments
  set status = 'refunded', refund_id = coalesce(p_refund_id, refund_id), refunded_at = coalesce(refunded_at, now()), updated_at = now()
  where provider = 'razorpay' and provider_reference = p_payment_id;
$$;

revoke all on function public.confirm_booking_payment(text, text, text, integer) from public, anon, authenticated;
revoke all on function public.fail_booking_payment(text, text, text) from public, anon, authenticated;
revoke all on function public.record_payment_refund(text, text) from public, anon, authenticated;
grant execute on function public.confirm_booking_payment(text, text, text, integer) to service_role;
grant execute on function public.fail_booking_payment(text, text, text) to service_role;
grant execute on function public.record_payment_refund(text, text) to service_role;

-- 6. Unpaid holds expire on their own, checked every minute -------------------------
create extension if not exists pg_cron with schema pg_catalog;
grant usage on schema cron to postgres;
grant all privileges on all tables in schema cron to postgres;
select cron.schedule('vagago-expire-unpaid-holds', '* * * * *',
  $$update public.reservations set status = 'expired' where status = 'pending_payment' and hold_expires_at < now()$$);

-- 7. The gateway replaces the manual "I've paid by UPI" flow --------------------------
drop function if exists public.submit_booking_fee_payment(uuid, text);
drop table if exists public.app_settings;
