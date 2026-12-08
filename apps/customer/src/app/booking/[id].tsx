import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, View } from 'react-native';
import { StayGallery } from '@/components/stay-gallery';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Button, EmptyState, Heading, Page } from '@/components/ui';
import { formatDate } from '@/components/escape-summary';
import { ExactLocation } from '@/components/exact-location';
import { NearbyPlaces } from '@/components/nearby-places';
import { BookingConfirmed } from '@/components/booking-moments';
import { Icon } from '@/components/icon';
import { ReviewForm } from '@/components/review-form';
import { money } from '@/data/stays';
import { clockText, paymentMethodLabel } from '@/lib/payments';
import { useNow } from '@/lib/use-now';
import { holdSecondsLeft, useBookings, type Booking, type ExactAddress } from '@/state/bookings-context';
import { useStays } from '@/state/catalog-context';
import { colors, fonts } from '@/theme';

const statusLabels: Record<Booking['status'], string> = {
  pending_payment: 'Payment pending', expired: 'Not booked', confirmed: 'Confirmed', checked_in: 'Checked in',
  completed: 'Completed', cancelled: 'Cancelled', no_show: 'Marked as no-show',
};

function Row({ label, value, tone, strong = false }: { label: string; value: string; tone?: string; strong?: boolean }) {
  return <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
    <View style={{ flexShrink: 0 }}><AppText style={{ fontSize: 13, color: tone ?? colors.fern, fontFamily: strong ? fonts.semibold : fonts.regular }}>{label}</AppText></View>
    <AppText selectable style={{ fontSize: 13, fontFamily: strong ? fonts.bold : fonts.semibold, flexShrink: 1, textAlign: 'right', color: tone ?? colors.ink }}>{value}</AppText>
  </View>;
}

// The top of the page while a booking isn't confirmed: pay now, or what happened instead.
function StatusBanner({ booking, secondsLeft, onPay, onBookAgain }: { booking: Booking; secondsLeft: number; onPay: () => void; onBookAgain?: () => void }) {
  if (booking.status === 'pending_payment' && secondsLeft > 0) {
    const urgent = secondsLeft < 120;
    return <View style={{ margin: 20, marginBottom: 0, padding: 16, gap: 12, borderRadius: 18, borderCurve: 'continuous', backgroundColor: urgent ? colors.softAction : colors.softSave }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Icon name="lock" size={20} color={urgent ? colors.action : colors.save} />
        <View style={{ flex: 1, gap: 2 }}>
          <AppText style={{ fontSize: 15, fontFamily: fonts.bold, color: urgent ? colors.action : colors.save }}>Complete your payment</AppText>
          <AppText style={{ fontSize: 12, lineHeight: 17, color: colors.ink }}>Your rooms are held until the timer ends. The booking is confirmed once you pay.</AppText>
        </View>
        <View accessible accessibilityLabel={`${Math.floor(secondsLeft / 60)} minutes ${secondsLeft % 60} seconds left`}>
          <AppText style={{ fontSize: 18, fontFamily: fonts.bold, color: urgent ? colors.action : colors.save, fontVariant: ['tabular-nums'] }}>{clockText(secondsLeft)}</AppText>
        </View>
      </View>
      <Button label={`Pay ${money(booking.fee)}`} tone="book" icon="lock" onPress={onPay} />
    </View>;
  }
  if (booking.status === 'pending_payment' || booking.status === 'expired') {
    return <View style={{ margin: 20, marginBottom: 0, padding: 16, gap: 12, borderRadius: 18, borderCurve: 'continuous', backgroundColor: colors.canvas }}>
      <View style={{ gap: 4 }}>
        <AppText style={{ fontSize: 15, fontFamily: fonts.bold }}>Not booked</AppText>
        <AppText style={{ fontSize: 12, lineHeight: 18, color: colors.ink }}>The payment wasn’t completed within 15 minutes, so the rooms were released. No money was taken.</AppText>
      </View>
      {onBookAgain ? <Button label="Book again" secondary icon={null} onPress={onBookAgain} /> : null}
    </View>;
  }
  if (booking.status === 'cancelled') {
    const refund = booking.payment.status === 'refunded'
      ? `${money(booking.fee)} booking fee refunded. It reaches your account in 5–7 working days.`
      : booking.payment.status === 'succeeded' ? `Your ${money(booking.fee)} refund is being processed.` : null;
    return <View style={{ margin: 20, marginBottom: 0, padding: 16, gap: 4, borderRadius: 18, borderCurve: 'continuous', backgroundColor: colors.softError }}>
      <AppText style={{ fontSize: 15, fontFamily: fonts.bold, color: colors.error }}>Booking cancelled</AppText>
      {booking.cancellationReason ? <AppText style={{ fontSize: 12, lineHeight: 18, color: colors.error }}>{booking.cancellationReason}</AppText> : null}
      {refund && !booking.cancellationReason?.includes('refunded') ? <AppText style={{ fontSize: 12, lineHeight: 18, color: colors.error }}>{refund}</AppText> : null}
    </View>;
  }
  if (booking.status === 'completed' || booking.status === 'no_show') {
    return <View style={{ backgroundColor: booking.status === 'completed' ? colors.canvas : colors.softError, paddingHorizontal: 20, paddingVertical: 14 }}>
      <AppText style={{ color: booking.status === 'completed' ? colors.ink : colors.error, fontFamily: fonts.semibold, fontSize: 13 }}>{statusLabels[booking.status]}</AppText>
    </View>;
  }
  return null;
}

export default function BookingDetails() {
  const { id, confirmed } = useLocalSearchParams<{ id: string; confirmed?: string }>();
  const { bookings, cancelBooking, getAddress, refreshBooking } = useBookings();
  const stays = useStays();
  const insets = useSafeAreaInsets();
  const booking = bookings.find((item) => item.id === id);
  const stay = booking ? stays.find((item) => item.id === booking.stayId) : undefined;
  const active = booking?.status === 'confirmed' || booking?.status === 'checked_in';
  const held = booking?.status === 'pending_payment';
  const now = useNow(held);
  const secondsLeft = booking ? holdSecondsLeft(booking, now) : 0;
  const [address, setAddress] = useState<ExactAddress | null | undefined>(undefined);
  const [cancelling, setCancelling] = useState(false);
  const [missing, setMissing] = useState(false);

  // A booking opened from a link may not be on this phone yet.
  useEffect(() => {
    if (booking) return;
    let live = true;
    void refreshBooking(id).then((found) => { if (live && !found) setMissing(true); });
    return () => { live = false; };
  }, [booking, id, refreshBooking]);

  // Keep a held booking current: the payment may have been completed in the browser.
  const lastHeldCheck = useRef(0);
  useEffect(() => {
    if (!held || now - lastHeldCheck.current < 5000) return;
    lastHeldCheck.current = now;
    void refreshBooking(id);
  }, [held, id, now, refreshBooking]);

  useEffect(() => {
    if (!booking || !active) return;
    let mounted = true;
    void getAddress(booking.id).then((result) => { if (mounted) setAddress(result); });
    return () => { mounted = false; };
  }, [active, booking, getAddress]);

  if (!booking) return <Page>
    <Stack.Screen options={{ title: 'Your booking' }} />
    {missing
      ? <EmptyState icon="ticket" title="Booking not found" body="This booking is no longer on this phone." action="View bookings" onAction={() => router.replace('/bookings')} />
      : <View style={{ paddingTop: 80, alignItems: 'center' }}><ActivityIndicator color={colors.pine} /></View>}
  </Page>;

  const rooms = stay ? stay.rooms.filter((option) => booking.roomOptionIds.includes(option.id)) : [];
  const feePaid = booking.payment.status === 'succeeded';
  const settled = booking.status !== 'cancelled' && booking.status !== 'expired' && !(held && secondsLeft === 0);
  const method = paymentMethodLabel(booking.payment.method);
  const pay = () => router.push({ pathname: '/payment/[id]', params: { id: booking.id } });
  const bookAgain = stay ? () => router.push({ pathname: '/stay/[id]', params: { id: stay.id } }) : undefined;
  const cancel = async () => {
    setCancelling(true);
    try {
      await cancelBooking(booking.id);
    } catch (error) {
      Alert.alert('Booking not cancelled', error instanceof Error ? error.message : 'Please try again.');
    }
    setCancelling(false);
  };
  const refundNote = feePaid ? ` Your ${money(booking.fee)} booking fee is refunded to how you paid.` : '';
  const confirmCancel = () => process.env.EXPO_OS === 'web'
    ? globalThis.confirm?.(`Cancel this booking?${refundNote}`) && void cancel()
    : Alert.alert('Cancel this booking?', `${stay?.name ?? 'Your stay'}, ${formatDate(booking.checkIn)}.${refundNote}`, [
      { text: 'Keep booking', style: 'cancel' },
      { text: 'Cancel booking', style: 'destructive', onPress: () => void cancel() },
    ]);

  return <ScrollView style={{ flex: 1, backgroundColor: colors.white }} contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingBottom: 32 + insets.bottom }}>
    <Stack.Screen options={{ title: 'Your booking' }} />
    {confirmed && booking.status === 'confirmed' ? <BookingConfirmed reference={booking.reference} /> : null}
    <StatusBanner booking={booking} secondsLeft={secondsLeft} onPay={pay} onBookAgain={bookAgain} />
    {stay ? <View style={{ marginTop: booking.status === 'confirmed' || booking.status === 'checked_in' || booking.status === 'completed' || booking.status === 'no_show' ? 0 : 18 }}><StayGallery stay={stay} compact aspectRatio={1.6} /></View> : null}
    <View style={{ paddingHorizontal: 20, paddingTop: 18, gap: 26 }}>
      <View style={{ gap: 4 }}>
        <Heading size={24}>{stay?.name ?? 'Your stay'}</Heading>
        <AppText style={{ fontSize: 12, color: colors.fern }}>Booking {booking.reference} · {held && secondsLeft === 0 ? statusLabels.expired : statusLabels[booking.status]}</AppText>
      </View>
      <View style={{ gap: 11 }}>
        <Row label="Check-in" value={formatDate(booking.checkIn)} />
        <Row label="Check-out" value={formatDate(booking.checkOut)} />
        <Row label="Guests" value={`${booking.guests} ${booking.guests === 1 ? 'guest' : 'guests'} · ${booking.nights} ${booking.nights === 1 ? 'night' : 'nights'}`} />
        {rooms.length ? <Row label={rooms.length === 1 ? 'Room' : `${rooms.length} rooms`} value={rooms.map((option) => option.name).join(' + ')} /> : null}
        <Row label="Booked by" value={booking.guest.fullName} />
        <View style={{ gap: 9, borderTopWidth: 1, borderColor: colors.stone, paddingTop: 12 }}>
          <Row label="Stay" value={money(booking.total + booking.discount - booking.fee)} />
          {booking.discount > 0 ? <Row label={`Offer ${booking.offerCode ?? ''}`.trim()} value={`− ${money(booking.discount)}`} /> : null}
          {booking.fee > 0 ? <Row label="Booking fee (flat)" value={money(booking.fee)} /> : null}
          <Row label="Total" value={money(booking.total)} strong tone={colors.ink} />
        </View>
        {booking.fee > 0 && (feePaid || booking.payment.status === 'refunded') ? <View style={{ gap: 6, borderTopWidth: 1, borderColor: colors.stone, paddingTop: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Icon name={feePaid ? 'check' : 'cash'} size={16} color={colors.ok} />
              <AppText style={{ fontSize: 13, fontFamily: fonts.semibold, color: colors.ok }}>{feePaid ? `Paid${method ? ` by ${method}` : ''}` : 'Booking fee refunded'}</AppText>
            </View>
            <AppText selectable style={{ fontSize: 13, fontFamily: fonts.bold, color: colors.ok }}>{money(booking.fee)}</AppText>
          </View>
          {booking.payment.paymentId ? <AppText selectable style={{ fontSize: 11, color: colors.fern }}>Payment ID {booking.payment.paymentId}{booking.payment.paidAt ? ` · ${new Date(booking.payment.paidAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}` : ''}</AppText> : null}
        </View> : null}
        {settled ? <>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, borderTopWidth: 1, borderColor: colors.stone, paddingTop: 12 }}>
            <AppText style={{ fontSize: 13, fontFamily: fonts.bold }}>Pay at check-in</AppText>
            <AppText selectable style={{ fontSize: 17, fontFamily: fonts.bold }}>{money(feePaid || held ? booking.total - booking.fee : booking.total)}</AppText>
          </View>
          <AppText style={{ fontSize: 11, color: colors.fern }}>UPI, card or cash at the property. Plus taxes and fees charged by the property.</AppText>
        </> : null}
      </View>
      {booking.status === 'completed' ? <ReviewForm booking={booking} /> : null}
      {active ? <ExactLocation address={address} /> : null}
      {stay ? <NearbyPlaces stay={stay} directions={active} /> : null}
      {booking.status === 'confirmed' ? <Pressable accessibilityRole="button" disabled={cancelling} onPress={confirmCancel} style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center', opacity: cancelling ? 0.5 : 1 }}>
        <AppText style={{ fontFamily: fonts.semibold, fontSize: 13, color: colors.error, textDecorationLine: 'underline' }}>{cancelling ? 'Cancelling…' : 'Cancel booking'}</AppText>
      </Pressable> : null}
    </View>
  </ScrollView>;
}
