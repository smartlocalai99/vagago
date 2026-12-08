import Link from 'next/link';
import { useRouter } from 'next/router';
import { useCallback, useEffect, useState } from 'react';
import { Icon } from '@/components/icons';
import { SiteLayout } from '@/components/site/layout';
import { ReviewForm } from '@/components/site/review-form';
import { TripStatus } from '@/components/site/trip-status';
import { fullDate, money, todayInIndia } from '@/lib/format';
import { guest, hasGuestSession, isLapsedHold, tripColumns, tripPayment, type Trip } from '@/lib/guest';
import { callPayments, clockText, openCheckout, paymentMethodLabel, secondsUntil, verifyPayment, type CheckoutOptions } from '@/lib/payments';
import { photoUrl, type Place } from '@/lib/listings';
import { placePhoto } from '@/lib/places';
import { formatDrive, formatKm, nearby } from '@/lib/trip';

type Address = { address_line: string; city: string; state: string; postal_code: string; latitude: number; longitude: number; arrival_instructions: string | null; contact_phone: string | null };

export default function TripPage() {
  const router = useRouter();
  const id = typeof router.query.id === 'string' ? router.query.id : '';
  const justBooked = router.query.new === '1';
  const [trip, setTrip] = useState<Trip | null | undefined>(undefined);
  const [address, setAddress] = useState<Address | null>(null);
  const [places, setPlaces] = useState<Place[]>([]);
  const [cancelling, setCancelling] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const held = trip?.status === 'pending_payment';

  const reload = useCallback(async () => {
    if (!id) return null;
    const { data } = await guest().from('reservations').select(tripColumns).eq('id', id).maybeSingle();
    const next = (data as unknown as Trip | null) ?? null;
    if (next) setTrip(next);
    return next;
  }, [id]);

  // While the rooms are held: a live countdown, and a check every few seconds in case the
  // payment was completed elsewhere (the webhook confirms it).
  useEffect(() => {
    if (!held) return;
    const tick = setInterval(() => setNow(Date.now()), 1000);
    const check = setInterval(() => void reload(), 5000);
    return () => { clearInterval(tick); clearInterval(check); };
  }, [held, reload]);

  useEffect(() => {
    if (!router.isReady) return;
    void (async () => {
      if (!id || !await hasGuestSession()) { setTrip(null); return; }
      const db = guest();
      // Booking, exact address and nearby places load together.
      const [booking, location, attractions] = await Promise.all([
        db.from('reservations').select(tripColumns).eq('id', id).maybeSingle(),
        db.rpc('reservation_location', { p_reservation_id: id }),
        db.from('attractions').select('slug, name, kind, latitude, longitude').eq('is_active', true).order('sort_order'),
      ]);
      setTrip((booking.data as unknown as Trip | null) ?? null);
      const row = Array.isArray(location.data) ? location.data[0] : null;
      if (row) setAddress({ ...row, latitude: Number(row.latitude), longitude: Number(row.longitude) });
      setPlaces((attractions.data ?? []).map((place) => ({ id: place.slug, name: place.name, kind: place.kind, latitude: Number(place.latitude), longitude: Number(place.longitude) })));
    })();
  }, [router.isReady, id]);

  const cancel = async () => {
    const paid = trip && tripPayment(trip)?.status === 'succeeded';
    if (!trip || !window.confirm(`Cancel this booking?${paid ? ` Your ${money(trip.booking_fee_paise)} booking fee is refunded to how you paid.` : ''}`)) return;
    setCancelling(true);
    setFailure(null);
    try {
      // Through the payments server, which refunds the booking fee (free cancellation).
      await callPayments({ action: 'cancel', reservationId: trip.id });
    } catch (caught) {
      setFailure(caught instanceof Error && /started/.test(caught.message) ? caught.message : 'Couldn’t cancel this booking. Please try again.');
    }
    await reload();
    setCancelling(false);
  };

  // Reopens Razorpay for a booking whose rooms are still held.
  const pay = async () => {
    if (!trip) return;
    setPaying(true);
    setFailure(null);
    try {
      const resumed = await callPayments<{ status?: string; checkout?: CheckoutOptions }>({ action: 'resume', reservationId: trip.id });
      if (resumed.checkout) {
        const outcome = await openCheckout(resumed.checkout, secondsUntil(trip.hold_expires_at));
        if (outcome.kind === 'failed') setFailure(`Payment didn’t go through. ${outcome.message} No money was taken.`);
        if (outcome.kind === 'paid') await verifyPayment(outcome.result).catch(() => null);
      }
    } catch (caught) {
      setFailure(caught instanceof Error ? caught.message : 'Couldn’t open the payment. Please try again.');
    }
    const next = await reload();
    if (next?.status === 'confirmed') void router.replace(`/trips/${next.id}/?new=1`, undefined, { shallow: true });
    setPaying(false);
  };

  if (trip === undefined) return <SiteLayout title="Your booking" description="Your VagaGo booking."><div className="grid min-h-[50vh] place-items-center"><div className="size-8 animate-spin rounded-full border-2 border-forest border-t-transparent" /></div></SiteLayout>;
  if (!trip) return <SiteLayout title="Booking not found" description="This booking isn’t on this device.">
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <h1 className="text-[26px] font-extrabold">Booking not found</h1>
      <p className="mt-2 text-[15px] text-muted">Bookings can be opened from the browser they were made in.</p>
      <Link href="/trips/" className="mt-6 inline-block rounded-full bg-forest px-5 py-3 font-bold text-white">My bookings</Link>
    </div>
  </SiteLayout>;

  const active = trip.status === 'confirmed' || trip.status === 'checked_in';
  const payment = tripPayment(trip);
  const feePaid = payment?.status === 'succeeded';
  const lapsed = isLapsedHold(trip, now);
  const holdLeft = held ? secondsUntil(trip.hold_expires_at, now) : 0;
  const method = paymentMethodLabel(payment?.method);
  const cover = [...(trip.properties?.property_photos ?? [])].sort((a, b) => a.sort_order - b.sort_order)[0];
  const destination = address ? `${address.latitude},${address.longitude}` : '';
  const near = address ? nearby(address, places) : [];

  return <SiteLayout title={`Booking ${trip.reference}`} description="Your VagaGo booking.">
    <div className="mx-auto max-w-[900px] px-4 py-8 sm:px-6">
      <Link href="/trips/" className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-muted hover:text-ink"><Icon name="back" size={18} />My bookings</Link>
      {justBooked && trip.status === 'confirmed' ? <div role="status" className="mt-5 flex items-center gap-4 rounded-2xl bg-save-soft p-5 text-save">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-save text-white"><Icon name="check" /></span>
        <div><p className="text-[18px] font-bold">Booking confirmed</p><p className="text-[15px]">Your exact address and directions are below. Pay the rest at the stay when you check in.</p></div>
      </div> : null}

      {held && !lapsed ? <div className="mt-5 rounded-2xl bg-warn-soft p-5 text-warn">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><p className="text-[18px] font-bold">Complete your payment</p><p className="text-[15px] text-ink">Your room is held until the timer ends. The booking is confirmed once you pay.</p></div>
          <p className="text-[26px] font-extrabold tabular-nums" aria-label={`${Math.floor(holdLeft / 60)} minutes ${holdLeft % 60} seconds left`}>{clockText(holdLeft)}</p>
        </div>
        <button onClick={() => void pay()} disabled={paying} className="mt-4 inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-xl bg-action px-5 text-[16px] font-bold text-white hover:opacity-90 disabled:opacity-50"><Icon name="lock" size={18} />{paying ? 'Opening payment…' : `Pay ${money(trip.booking_fee_paise)}`}</button>
        {failure ? <p role="alert" className="mt-3 rounded-xl bg-white p-3 text-[15px] text-danger">{failure}</p> : null}
      </div> : null}
      {lapsed ? <div className="mt-5 rounded-2xl bg-surface p-5">
        <p className="text-[18px] font-bold">Not booked</p>
        <p className="text-[15px] text-muted">The payment wasn’t completed within 15 minutes, so the room was released. No money was taken.</p>
        {trip.properties ? <Link href={`/stays/${trip.properties.slug}/`} className="mt-4 inline-block rounded-xl bg-forest px-5 py-3 text-[15px] font-bold text-white">Book again</Link> : null}
      </div> : null}
      {trip.status === 'cancelled' ? <div className="mt-5 rounded-2xl bg-danger-soft p-5 text-danger">
        <p className="text-[18px] font-bold">Booking cancelled</p>
        {trip.cancellation_reason ? <p className="text-[15px]">{trip.cancellation_reason}</p> : null}
        {payment?.status === 'refunded' && !trip.cancellation_reason?.includes('refunded') ? <p className="text-[15px]">{money(trip.booking_fee_paise)} booking fee refunded. It reaches your account in 5–7 working days.</p> : null}
        {feePaid ? <p className="text-[15px]">Your {money(trip.booking_fee_paise)} refund is being processed.</p> : null}
      </div> : null}

      <div className="mt-6 overflow-hidden rounded-2xl border border-line">
        {cover ? <img src={photoUrl(cover.storage_path)} alt="" className="aspect-[21/9] w-full object-cover" /> : null}
        <div className="p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><h1 className="text-[26px] font-extrabold tracking-[-0.02em]">{trip.properties?.name ?? 'Your stay'}</h1><p className="text-[15px] text-muted">Booking {trip.reference}</p></div>
            <TripStatus status={lapsed ? 'expired' : trip.status} />
          </div>
          <dl className="mt-5 grid gap-4 border-t border-line pt-5 text-[15px] sm:grid-cols-3">
            <div><dt className="text-muted">Check-in</dt><dd className="font-bold">{fullDate(trip.check_in)}</dd></div>
            <div><dt className="text-muted">Check-out</dt><dd className="font-bold">{fullDate(trip.check_out)}</dd></div>
            <div><dt className="text-muted">Guests</dt><dd className="font-bold">{trip.guests}, booked by {trip.guest_name}</dd></div>
          </dl>
          {feePaid || payment?.status === 'refunded' ? <div className="mt-5 border-t border-line pt-5 text-[15px]">
            <div className="flex items-center justify-between gap-3 font-semibold text-ok"><span className="inline-flex items-center gap-2"><Icon name={feePaid ? 'check' : 'cash'} size={18} />{feePaid ? `Booking fee paid${method ? ` by ${method}` : ''}` : 'Booking fee refunded'}</span><span className="tabular-nums">{money(trip.booking_fee_paise)}</span></div>
            {payment?.provider_reference ? <p className="mt-1 text-[13px] text-muted">Payment ID {payment.provider_reference}</p> : null}
          </div> : null}
          {!lapsed && trip.status !== 'cancelled' ? <>
            <div className="mt-5 flex items-baseline justify-between border-t border-line pt-5"><span className="font-bold">Pay at check-in</span><span className="text-[22px] font-extrabold tabular-nums">{money(feePaid || held ? trip.total_paise - trip.booking_fee_paise : trip.total_paise)}</span></div>
            <p className="text-[13px] text-muted">UPI, card or cash at the property. Plus taxes and fees charged by the property.</p>
          </> : null}
        </div>
      </div>

      {active && address ? <section className="mt-8 rounded-2xl border border-line p-5 sm:p-6">
        <h2 className="text-[20px] font-bold">Exact address</h2>
        <p className="mt-2 text-[16px] leading-7">{address.address_line}<br />{address.city}, {address.state} {address.postal_code}</p>
        {address.arrival_instructions ? <p className="mt-3 rounded-xl bg-surface p-4 text-[15px] leading-6">{address.arrival_instructions}</p> : null}
        <div className="mt-4 flex flex-wrap gap-3">
          <a href={`https://www.google.com/maps/dir/?api=1&destination=${destination}&travelmode=driving`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-forest px-5 py-3 text-[15px] font-bold text-white"><Icon name="navigation" size={18} />Get directions</a>
          {address.contact_phone ? <a href={`tel:${address.contact_phone.startsWith('+') ? address.contact_phone : `+91${address.contact_phone}`}`} className="inline-flex items-center gap-2 rounded-xl border border-line px-5 py-3 text-[15px] font-bold"><Icon name="phone" size={18} />Call the property</a> : null}
        </div>
      </section> : null}

      {active && near.length ? <section className="mt-8">
        <h2 className="text-[20px] font-bold">Places to visit nearby</h2>
        <p className="mt-1 text-[15px] text-muted">Approximate road distance and drive time from your stay.</p>
        <ul className="mt-3 grid gap-x-8 sm:grid-cols-2">
          {near.map((place) => <li key={place.id}><a href={`https://www.google.com/maps/dir/?api=1&origin=${destination}&destination=${place.latitude},${place.longitude}&travelmode=driving`} target="_blank" rel="noreferrer" className="flex items-center gap-3 border-b border-line py-3 hover:bg-surface">
            {placePhoto(place.id) ? <img src={placePhoto(place.id)!} alt="" loading="lazy" className="size-12 shrink-0 rounded-xl object-cover" />
              : <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-forest-soft text-forest"><Icon name="pin" size={18} /></span>}
            <div className="min-w-0 flex-1"><p className="text-[15px] font-bold">{place.name}</p><p className="text-[13px] text-muted">{place.kind}</p></div>
            <div className="text-right tabular-nums"><p className="text-[15px] font-bold">{formatKm(place.roadKm)}</p><p className="text-[13px] text-muted">about {formatDrive(place.driveMinutes)}</p></div>
          </a></li>)}
        </ul>
      </section> : null}

      {trip.status === 'completed' ? <ReviewForm trip={trip} /> : null}

      {trip.status === 'confirmed' && trip.check_in >= todayInIndia() ? <div className="mt-10 text-center">
        {failure ? <p role="alert" className="mb-3 text-[15px] text-danger">{failure}</p> : null}
        <button onClick={() => void cancel()} disabled={cancelling} className="text-[15px] font-bold text-danger underline underline-offset-4 disabled:opacity-50">{cancelling ? 'Cancelling…' : 'Cancel booking'}</button>
      </div> : null}
    </div>
  </SiteLayout>;
}
