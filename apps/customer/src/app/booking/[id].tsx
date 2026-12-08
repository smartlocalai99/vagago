import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, View } from 'react-native';
import { StayGallery } from '@/components/stay-gallery';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, EmptyState, Heading, Page } from '@/components/ui';
import { formatDate } from '@/components/escape-summary';
import { ExactLocation } from '@/components/exact-location';
import { NearbyPlaces } from '@/components/nearby-places';
import { BookingConfirmed } from '@/components/booking-moments';
import { FeePayment } from '@/components/fee-payment';
import { useUpiPayee } from '@/lib/upi';
import { ReviewForm } from '@/components/review-form';
import { money } from '@/data/stays';
import { useBookings, type ExactAddress } from '@/state/bookings-context';
import { useStays } from '@/state/catalog-context';
import { colors, fonts } from '@/theme';

const statusLabels = { confirmed: 'Confirmed', checked_in: 'Checked in', completed: 'Completed', cancelled: 'Cancelled', no_show: 'Marked as no-show' } as const;

function Row({ label, value }: { label: string; value: string }) {
  return <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
    <AppText style={{ fontSize: 13, color: colors.fern }}>{label}</AppText>
    <AppText selectable style={{ fontSize: 13, fontFamily: fonts.semibold, flexShrink: 1, textAlign: 'right' }}>{value}</AppText>
  </View>;
}

export default function BookingDetails() {
  const { id, confirmed, pay } = useLocalSearchParams<{ id: string; confirmed?: string; pay?: string }>();
  const payee = useUpiPayee();
  const { bookings, cancelBooking, getAddress } = useBookings();
  const stays = useStays();
  const insets = useSafeAreaInsets();
  const booking = bookings.find((item) => item.id === id);
  const stay = booking ? stays.find((item) => item.id === booking.stayId) : undefined;
  const active = booking?.status === 'confirmed' || booking?.status === 'checked_in';
  const [address, setAddress] = useState<ExactAddress | null | undefined>(undefined);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (!booking || !active) return;
    let mounted = true;
    void getAddress(booking.id).then((result) => { if (mounted) setAddress(result); });
    return () => { mounted = false; };
  }, [active, booking, getAddress]);

  if (!booking) return <Page><Stack.Screen options={{ title: 'Your booking' }} /><EmptyState icon="ticket" title="Booking not found" body="This booking is no longer on this phone." action="View bookings" onAction={() => router.replace('/bookings')} /></Page>;

  const rooms = stay ? stay.rooms.filter((option) => booking.roomOptionIds.includes(option.id)) : [];
  // Until the guest has paid (or there is no UPI ID to pay to), the payment card leads, not the celebration.
  const awaitingFee = Boolean(payee) && booking.status === 'confirmed' && booking.fee > 0 && (booking.feePayment.status === 'none' || booking.feePayment.status === 'failed');
  const cancel = async () => {
    setCancelling(true);
    try {
      await cancelBooking(booking.id);
    } catch (error) {
      Alert.alert('Booking not cancelled', error instanceof Error ? error.message : 'Please try again.');
    }
    setCancelling(false);
  };
  const confirmCancel = () => process.env.EXPO_OS === 'web'
    ? globalThis.confirm?.('Cancel this booking?') && void cancel()
    : Alert.alert('Cancel this booking?', `${stay?.name ?? 'Your stay'}, ${formatDate(booking.checkIn)}`, [
      { text: 'Keep booking', style: 'cancel' },
      { text: 'Cancel booking', style: 'destructive', onPress: () => void cancel() },
    ]);

  return <ScrollView style={{ flex: 1, backgroundColor: colors.white }} contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingBottom: 32 + insets.bottom }}>
    <Stack.Screen options={{ title: 'Your booking' }} />
    {confirmed && booking.status === 'confirmed' && !awaitingFee ? <BookingConfirmed reference={booking.reference} /> : null}
    {!active && !confirmed ? <View style={{ backgroundColor: booking.status === 'completed' ? colors.canvas : colors.softError, paddingHorizontal: 20, paddingVertical: 14 }}>
      <AppText style={{ color: booking.status === 'completed' ? colors.ink : colors.error, fontFamily: fonts.semibold, fontSize: 13 }}>{statusLabels[booking.status]}</AppText>
    </View> : null}
    {awaitingFee ? <View style={{ paddingHorizontal: 20, paddingTop: 16 }}><FeePayment booking={booking} autoOpen={pay === '1'} /></View> : null}
    {stay ? <View style={{ marginTop: awaitingFee ? 18 : 0 }}><StayGallery stay={stay} compact aspectRatio={1.6} /></View> : null}
    <View style={{ paddingHorizontal: 20, paddingTop: 18, gap: 26 }}>
      <View style={{ gap: 4 }}>
        <Heading size={24}>{stay?.name ?? 'Your stay'}</Heading>
        <AppText style={{ fontSize: 12, color: colors.fern }}>Booking {booking.reference} · {statusLabels[booking.status]}</AppText>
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
        </View>
        {payee && booking.fee > 0 ? <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, borderTopWidth: 1, borderColor: colors.stone, paddingTop: 12 }}>
          <AppText style={{ fontSize: 13, fontFamily: fonts.semibold, color: booking.feePayment.status === 'succeeded' ? colors.ok : colors.action }}>Booking fee by UPI</AppText>
          <AppText selectable style={{ fontSize: 13, fontFamily: fonts.bold, color: booking.feePayment.status === 'succeeded' ? colors.ok : colors.action }}>{{ none: 'To pay', failed: 'To pay', pending: 'Checking', succeeded: 'Received' }[booking.feePayment.status]} · {money(booking.fee)}</AppText>
        </View> : null}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, borderTopWidth: payee && booking.fee > 0 ? 0 : 1, borderColor: colors.stone, paddingTop: payee && booking.fee > 0 ? 0 : 12 }}>
          <AppText style={{ fontSize: 13, fontFamily: fonts.bold }}>Pay at check-in</AppText>
          <AppText selectable style={{ fontSize: 17, fontFamily: fonts.bold }}>{money(payee ? booking.total - booking.fee : booking.total)}</AppText>
        </View>
        <AppText style={{ fontSize: 11, color: colors.fern }}>Plus taxes and fees charged by the property.</AppText>
      </View>
      {!awaitingFee && booking.feePayment.status !== 'none' ? <FeePayment booking={booking} autoOpen={false} /> : null}
      {booking.status === 'completed' ? <ReviewForm booking={booking} /> : null}
      {active ? <ExactLocation address={address} /> : null}
      {stay ? <NearbyPlaces stay={stay} directions={active} /> : null}
      {booking.status === 'confirmed' ? <Pressable accessibilityRole="button" disabled={cancelling} onPress={confirmCancel} style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center', opacity: cancelling ? 0.5 : 1 }}>
        <AppText style={{ fontFamily: fonts.semibold, fontSize: 13, color: colors.error, textDecorationLine: 'underline' }}>{cancelling ? 'Cancelling…' : 'Cancel booking'}</AppText>
      </Pressable> : null}
    </View>
  </ScrollView>;
}
