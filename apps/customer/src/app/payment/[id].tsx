import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, ScrollView, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { Image } from 'expo-image';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Button, EmptyState, Heading, Page } from '@/components/ui';
import { formatDate } from '@/components/escape-summary';
import { Icon } from '@/components/icon';
import { money } from '@/data/stays';
import { clockText, openCheckout, PaymentError, takeCheckout, verifyPayment, type CheckoutOptions } from '@/lib/payments';
import { useNow } from '@/lib/use-now';
import { holdSecondsLeft, isPaidBooking, useBookings, type Booking } from '@/state/bookings-context';
import { useStays } from '@/state/catalog-context';
import { useEscape } from '@/state/escape-context';
import { colors, fonts } from '@/theme';

// ready: about to pay · opening: payment sheet on screen · verifying: checking a payment with Razorpay
// waiting: paid in the browser (or still processing), the webhook confirms · cancelled / failed: pay again
type Phase = 'ready' | 'opening' | 'verifying' | 'waiting' | 'cancelled' | 'failed';

const methods = ['UPI', 'Cards', 'Net banking', 'Wallets'];

function Line({ label, value, strong = false, tone }: { label: string; value: string; strong?: boolean; tone?: string }) {
  return <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
    <AppText style={{ fontSize: strong ? 14 : 13, fontFamily: strong ? fonts.bold : fonts.regular, color: tone ?? colors.ink }}>{label}</AppText>
    <AppText selectable style={{ fontSize: strong ? 15 : 13, fontFamily: strong ? fonts.bold : fonts.semibold, color: tone ?? colors.ink, fontVariant: ['tabular-nums'] }}>{value}</AppText>
  </View>;
}

export default function PaymentScreen() {
  const { id, auto } = useLocalSearchParams<{ id: string; auto?: string }>();
  const { bookings, refreshBooking } = useBookings();
  const booking = bookings.find((item) => item.id === id);
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    if (booking) return;
    let live = true;
    void refreshBooking(id).then((found) => { if (live && !found) setMissing(true); });
    return () => { live = false; };
  }, [booking, id, refreshBooking]);
  if (!booking) return <Page>
    <Stack.Screen options={{ title: 'Payment' }} />
    {missing
      ? <EmptyState icon="info" title="Booking not found" body="This booking isn’t on this device. Open it from the phone you booked on, or contact support." action="Go to my bookings" onAction={() => { router.dismissAll(); router.push('/bookings'); }} />
      : <View style={{ paddingTop: 80, alignItems: 'center' }}><ActivityIndicator color={colors.pine} /></View>}
  </Page>;
  return <Checkout key={booking.id} booking={booking} autoOpen={auto === '1'} />;
}

function Checkout({ booking, autoOpen }: { booking: Booking; autoOpen: boolean }) {
  const { refreshBooking, resumePayment } = useBookings();
  const { draft, updateDraft } = useEscape();
  const stays = useStays();
  const stay = stays.find((item) => item.id === booking.stayId);
  const rooms = stay ? stay.rooms.filter((room) => booking.roomOptionIds.includes(room.id)) : [];
  const insets = useSafeAreaInsets();
  const now = useNow();
  const [phase, setPhase] = useState<Phase>('ready');
  const [message, setMessage] = useState<string | null>(null);
  const checkout = useRef<CheckoutOptions | null>(takeCheckout(booking.id));
  const autoOpened = useRef(false);
  const left = holdSecondsLeft(booking, now);
  const confirmed = isPaidBooking(booking) && booking.status !== 'cancelled';  // paid, or already past check-in
  const refunded = booking.status === 'cancelled' && booking.payment.status === 'refunded';
  const cancelled = booking.status === 'cancelled' && !refunded;
  const expired = booking.status === 'expired' || (booking.status === 'pending_payment' && left === 0 && phase !== 'verifying' && phase !== 'waiting');

  // Paid: straight to the confirmed booking.
  const done = useRef(false);
  useEffect(() => {
    if (!confirmed || done.current) return;
    done.current = true;
    // The rooms picked for this stay are booked now, so the next visit starts fresh.
    if (draft.stayId === booking.stayId) updateDraft({ stayId: null, roomOptionId: null, roomOptionIds: [] });
    router.dismissAll();
    router.push({ pathname: '/booking/[id]', params: { id: booking.id, confirmed: '1' } });
  }, [booking.id, booking.stayId, confirmed, draft.stayId, updateDraft]);

  const pay = useCallback(async () => {
    if (phase === 'opening' || phase === 'verifying') return;
    setPhase('opening');
    setMessage(null);
    let options = checkout.current;
    if (!options) {
      try {
        const resumed = await resumePayment(booking.id);
        if (!resumed.checkout) return;
        options = resumed.checkout;
        checkout.current = options;
      } catch (error) {
        setPhase('failed');
        setMessage(error instanceof PaymentError && error.status === 'expired' ? null : error instanceof Error ? error.message : 'Couldn’t open the payment. Try again.');
        return;
      }
    }
    const result = await openCheckout(options, holdSecondsLeft(booking));
    if (result.kind === 'cancelled') { setPhase('cancelled'); return; }
    if (result.kind === 'failed') { setPhase('failed'); setMessage(result.message); return; }
    if (result.kind === 'browser') { setPhase('waiting'); return; }
    setPhase('verifying');
    try {
      const { status } = await verifyPayment(result);
      await refreshBooking(booking.id);
      if (status === 'failed') { setPhase('failed'); setMessage('Your bank declined the payment.'); }
      else if (status !== 'confirmed' && status !== 'refunded') setPhase('waiting');
    } catch {
      // The webhook still confirms the payment; keep checking.
      setPhase('waiting');
    }
  }, [booking, phase, refreshBooking, resumePayment]);

  // "Pay & book" lands here and the payment sheet opens on its own.
  useEffect(() => {
    if (!autoOpen || autoOpened.current || booking.status !== 'pending_payment' || left === 0) return;
    autoOpened.current = true;
    void pay();
  }, [autoOpen, booking.status, left, pay]);

  // While a payment is being confirmed, check every few seconds, and whenever the guest comes back to the app.
  useEffect(() => {
    if (phase !== 'waiting' && phase !== 'verifying') return;
    const timer = setInterval(() => void refreshBooking(booking.id), 3000);
    return () => clearInterval(timer);
  }, [booking.id, phase, refreshBooking]);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => { if (state === 'active') void refreshBooking(booking.id); });
    return () => subscription.remove();
  }, [booking.id, refreshBooking]);

  const atStay = booking.total - booking.fee;
  const leaveToStay = () => { router.dismissAll(); if (stay) router.push({ pathname: '/stay/[id]', params: { id: stay.id } }); };

  if (refunded || expired || cancelled) return <Page>
    <Stack.Screen options={{ title: 'Payment' }} />
    <EmptyState icon={refunded ? 'cash' : 'calendar'}
      title={refunded ? 'Payment refunded' : cancelled ? 'Booking cancelled' : 'Your rooms were released'}
      body={refunded
        ? booking.cancellationReason ?? `We refunded ${money(booking.fee)} in full. It reaches your account in 5–7 working days.`
        : cancelled
          ? booking.cancellationReason ?? 'This booking was cancelled.'
          : 'The 15-minute hold ended before a payment came through. No money was taken. You can book again if the rooms are still free.'}
      action={stay ? 'Book again' : 'Find a stay'} onAction={leaveToStay} />
  </Page>;

  const urgent = left > 0 && left < 120;
  return <View style={{ flex: 1, backgroundColor: colors.white }}>
    <Stack.Screen options={{ title: 'Payment' }} />
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: 20, paddingTop: 12, gap: 20 }}>
      <View accessible accessibilityLabel={`Rooms held for ${Math.floor(left / 60)} minutes ${left % 60} seconds`} accessibilityLiveRegion="polite"
        style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 14, borderCurve: 'continuous', backgroundColor: urgent ? colors.softAction : colors.softSave }}>
        <Icon name="lock" size={18} color={urgent ? colors.action : colors.save} />
        <AppText style={{ flex: 1, fontSize: 13, lineHeight: 18, fontFamily: fonts.semibold, color: urgent ? colors.action : colors.save }}>
          {phase === 'waiting' || phase === 'verifying' ? 'Your rooms stay held while we confirm the payment' : 'Rooms held for you. Pay before the timer ends.'}
        </AppText>
        <AppText style={{ fontSize: 17, fontFamily: fonts.bold, color: urgent ? colors.action : colors.save, fontVariant: ['tabular-nums'] }}>{clockText(left)}</AppText>
      </View>

      <View style={{ flexDirection: 'row', gap: 13, alignItems: 'center' }}>
        {stay ? <Image source={stay.thumbnail} cachePolicy="memory-disk" contentFit="cover" style={{ width: 64, height: 64, borderRadius: 12 }} accessible={false} /> : null}
        <View style={{ flex: 1, gap: 3 }}>
          <Heading size={17}>{stay?.name ?? 'Your stay'}</Heading>
          <AppText style={{ fontSize: 12, color: colors.fern }}>{formatDate(booking.checkIn)} – {formatDate(booking.checkOut)} · {booking.guests} {booking.guests === 1 ? 'guest' : 'guests'}</AppText>
          {rooms.length ? <AppText numberOfLines={1} style={{ fontSize: 12, color: colors.fern }}>{rooms.map((room) => room.name).join(' + ')}</AppText> : null}
        </View>
      </View>

      <View style={{ borderRadius: 18, borderCurve: 'continuous', borderWidth: 1, borderColor: colors.stone, overflow: 'hidden' }}>
        <View style={{ padding: 18, gap: 4, backgroundColor: colors.softAction }}>
          <AppText style={{ fontSize: 12, fontFamily: fonts.semibold, color: colors.action }}>Amount to pay now</AppText>
          <AppText style={{ fontSize: 34, lineHeight: 42, fontFamily: fonts.bold, color: colors.action, fontVariant: ['tabular-nums'] }}>{money(booking.fee)}</AppText>
          <AppText style={{ fontSize: 12, color: colors.ink }}>Booking fee · confirms booking {booking.reference}</AppText>
        </View>
        <View style={{ padding: 18, gap: 10 }}>
          <Line label="Pay at the stay" value={money(atStay)} tone={colors.save} />
          <Line label="Total" value={money(booking.total)} strong />
        </View>
      </View>

      <View style={{ gap: 10 }}>
        <AppText style={{ fontSize: 13, fontFamily: fonts.bold }}>Pay with</AppText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {methods.map((method) => <View key={method} style={{ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, backgroundColor: colors.canvas }}>
            <AppText style={{ fontSize: 12, fontFamily: fonts.semibold }}>{method}</AppText>
          </View>)}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icon name="shield" size={16} color={colors.ok} />
          <AppText style={{ flex: 1, fontSize: 12, lineHeight: 17, color: colors.fern }}>Secure payment by Razorpay. VagaGo never sees your card details or UPI PIN.</AppText>
        </View>
      </View>

      {phase === 'failed' ? <Animated.View entering={FadeInDown.duration(260)} style={{ gap: 4, padding: 14, borderRadius: 14, backgroundColor: colors.softError }}>
        <AppText style={{ fontSize: 14, fontFamily: fonts.bold, color: colors.error }}>Payment didn’t go through</AppText>
        <AppText style={{ fontSize: 12, lineHeight: 18, color: colors.error }}>{message ? `${message} ` : ''}No money was taken. If any amount was debited, it is refunded to you automatically.</AppText>
      </Animated.View> : null}
      {phase === 'cancelled' ? <Animated.View entering={FadeInDown.duration(260)} style={{ padding: 14, borderRadius: 14, backgroundColor: colors.canvas }}>
        <AppText style={{ fontSize: 13, lineHeight: 19 }}>Payment cancelled. Your rooms are still held, so you can pay now or within the time left.</AppText>
      </Animated.View> : null}
    </ScrollView>

    <View style={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: Math.max(insets.bottom, 16), borderTopWidth: 1, borderColor: colors.stone, gap: 10 }}>
      {phase === 'verifying' || phase === 'waiting'
        ? <Animated.View entering={FadeIn.duration(220)} style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, minHeight: 52 }}>
            <ActivityIndicator color={colors.action} />
            <AppText style={{ fontSize: 14, fontFamily: fonts.bold }}>{phase === 'verifying' ? 'Confirming your payment…' : 'Waiting for payment confirmation…'}</AppText>
          </View>
          {phase === 'waiting' ? <Button label="Open payment again" secondary icon={null} onPress={() => void pay()} /> : null}
        </Animated.View>
        : <Button label={phase === 'opening' ? 'Opening payment…' : phase === 'failed' ? `Try again · ${money(booking.fee)}` : `Pay ${money(booking.fee)}`}
          tone="book" icon={phase === 'opening' ? null : 'lock'} disabled={phase === 'opening'} onPress={() => void pay()} />}
    </View>
  </View>;
}
