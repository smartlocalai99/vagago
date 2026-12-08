-- 1. A booking can hold several rooms of one stay, so a group bigger than one room can book
--    two or more rooms together. reservations.room_type_id stays as the first room.
-- 2. The ₹249 booking fee is paid by UPI. The guest pays in their UPI app and tells us;
--    an admin confirms the money arrived.

create table public.reservation_rooms (
  reservation_id uuid not null references public.reservations (id) on delete cascade,
  room_type_id uuid not null references public.room_types (id) on delete restrict,
  subtotal_paise integer not null check (subtotal_paise >= 0),
  primary key (reservation_id, room_type_id)
);
create index reservation_rooms_room_type_idx on public.reservation_rooms (room_type_id);
alter table public.reservation_rooms enable row level security;
create policy "Read reservation rooms" on public.reservation_rooms for select to authenticated
  using (exists (
    select 1 from public.reservations r where r.id = reservation_id
      and (r.customer_id = (select auth.uid()) or (select private.is_admin()) or private.is_property_member(r.property_id))
  ));
grant select on public.reservation_rooms to authenticated;

insert into public.reservation_rooms (reservation_id, room_type_id, subtotal_paise)
select id, room_type_id, subtotal_paise from public.reservations;

-- Rooms taken on a night now come from reservation_rooms: one row is one room.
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
    where rr.room_type_id = p_room_type_id and r.status in ('confirmed', 'checked_in')
      and r.check_in <= d.day::date and r.check_out > d.day::date
  ) booked on true;
  return greatest(coalesce(v_free, 0), 0);
end;
$$;

create function public.create_booking(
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
  -- Flat booking fee on every booking, in paise.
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

  if v_offer = 'WELCOME12' then
    if exists (select 1 from public.reservations where customer_id = v_user and status <> 'cancelled') then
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
    subtotal_paise, taxes_paise, discount_paise, booking_fee_paise, total_paise, offer_code, guest_name, guest_phone, guest_email, special_requests)
  values (v_reference, v_user, v_property, p_room_type_ids[1], cardinality(v_ids), p_check_in, p_check_out, p_guests,
    v_subtotal, 0, v_discount, v_fee, v_subtotal - v_discount + v_fee, case when v_percent > 0 then v_offer end,
    trim(p_guest_name), regexp_replace(p_guest_phone, '[\s-]', '', 'g'),
    nullif(trim(p_guest_email), ''), nullif(trim(p_special_requests), ''))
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

revoke all on function public.create_booking(uuid[], date, date, smallint, text, text, text, text, text) from public, anon;
grant execute on function public.create_booking(uuid[], date, date, smallint, text, text, text, text, text) to authenticated;

-- The single-room call (used by the website) now books through create_booking.
create or replace function public.create_reservation(
  p_room_type_id uuid,
  p_check_in date,
  p_check_out date,
  p_guests smallint,
  p_guest_name text,
  p_guest_phone text,
  p_guest_email text default null,
  p_special_requests text default null,
  p_offer_code text default null
) returns public.reservations
language plpgsql volatile security invoker set search_path = '' as $$
begin
  return public.create_booking(array[p_room_type_id], p_check_in, p_check_out, p_guests, p_guest_name, p_guest_phone,
    p_guest_email, p_special_requests, p_offer_code);
end;
$$;

-- Where guests send the booking fee. Public: it is shown to every guest who pays.
create table public.app_settings (
  key text primary key check (key in ('upi_id', 'upi_name')),
  value text not null check (char_length(value) between 1 and 100),
  updated_at timestamptz not null default now()
);
alter table public.app_settings enable row level security;
create policy "Anyone reads app settings" on public.app_settings for select to anon, authenticated using (true);
create policy "Admins manage app settings" on public.app_settings for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
grant select on public.app_settings to anon, authenticated;
grant insert, update, delete on public.app_settings to authenticated;

-- The guest says they paid the booking fee by UPI, with the UPI reference if they have it.
-- The payment stays 'pending' until an admin sees the money and marks it 'succeeded'.
create function public.submit_booking_fee_payment(p_reservation_id uuid, p_reference text default null)
returns public.payments
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_reservation public.reservations;
  v_reference text := nullif(regexp_replace(coalesce(p_reference, ''), '\s', '', 'g'), '');
  v_payment public.payments;
begin
  select * into v_reservation from public.reservations
  where id = p_reservation_id and customer_id = (select auth.uid());
  if v_reservation.id is null then
    raise exception 'Booking not found' using errcode = 'P0002';
  end if;
  if v_reservation.status <> 'confirmed' or coalesce(v_reservation.booking_fee_paise, 0) <= 0 then
    raise exception 'This booking has nothing to pay' using errcode = '22023';
  end if;
  if v_reference is not null and v_reference !~ '^[A-Za-z0-9]{6,35}$' then
    raise exception 'Enter the UPI reference number shown in your payment app' using errcode = '22023';
  end if;

  select * into v_payment from public.payments
  where reservation_id = v_reservation.id and provider = 'upi' order by created_at desc limit 1;
  if v_payment.id is not null and v_payment.status = 'succeeded' then
    return v_payment;
  end if;
  begin
    if v_payment.id is not null then
      update public.payments set provider_reference = coalesce(v_reference, provider_reference), status = 'pending'
      where id = v_payment.id returning * into v_payment;
    else
      insert into public.payments (reservation_id, provider, provider_reference, amount_paise, status)
      values (v_reservation.id, 'upi', v_reference, v_reservation.booking_fee_paise, 'pending')
      returning * into v_payment;
    end if;
  exception when unique_violation then
    raise exception 'This UPI reference was already used for another booking' using errcode = '22023';
  end;
  -- Touch the booking so the admin list (which listens to reservations) refreshes.
  update public.reservations set updated_at = now() where id = v_reservation.id;
  return v_payment;
end;
$$;

revoke all on function public.submit_booking_fee_payment(uuid, text) from public, anon;
grant execute on function public.submit_booking_fee_payment(uuid, text) to authenticated;
