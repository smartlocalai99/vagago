import { useEffect, useRef, useState } from 'react';
import { AppState, Keyboard, Pressable, Text, TextInput, View } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { AppText, Button } from '@/components/ui';
import { Icon } from '@/components/icon';
import { ease } from '@/components/motion';
import { money } from '@/data/stays';
import { openUpiPayment, useUpiPayee, type UpiApp } from '@/lib/upi';
import { useBookings, type Booking } from '@/state/bookings-context';
import { colors, fonts } from '@/theme';

const iosApps: { app: UpiApp; label: string }[] = [
  { app: 'gpay', label: 'GPay' },
  { app: 'phonepe', label: 'PhonePe' },
  { app: 'paytm', label: 'Paytm' },
  { app: 'any', label: 'Other' },
];

// The ₹249 booking fee, paid by UPI straight to VagaGo.
// Pay in a UPI app, come back, tap "I've paid". We check the money arrived and mark it received.
export function FeePayment({ booking, autoOpen }: { booking: Booking; autoOpen: boolean }) {
  const payee = useUpiPayee();
  const { submitFeePayment } = useBookings();
  const [reference, setReference] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [opened, setOpened] = useState(false);
  const [returned, setReturned] = useState(false);
  const autoOpened = useRef(false);
  const status = booking.feePayment.status;
  const note = `VagaGo ${booking.reference}`;

  const pay = async (app: UpiApp) => {
    if (!payee) return;
    setError(null);
    const ok = await openUpiPayment(app, payee, booking.fee, note);
    if (ok) setOpened(true);
    else setError(app === 'any' ? 'No UPI app found on this phone. Pay to the UPI ID above from any app.' : 'That app isn’t installed. Try another, or pay to the UPI ID above.');
  };

  // Coming back from the UPI app is the moment to confirm, so the "I've paid" step is highlighted.
  useEffect(() => {
    if (!opened) return;
    const subscription = AppState.addEventListener('change', (state) => { if (state === 'active') setReturned(true); });
    return () => subscription.remove();
  }, [opened]);

  // Android opens its UPI app chooser straight after booking; iPhone needs the guest to pick an app.
  useEffect(() => {
    if (!autoOpen || autoOpened.current || !payee || status !== 'none' || process.env.EXPO_OS !== 'android') return;
    autoOpened.current = true;
    void pay('any');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoOpen, payee, status]);

  const confirmPaid = async () => {
    Keyboard.dismiss();
    setSending(true);
    setError(null);
    try {
      await submitFeePayment(booking.id, reference);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Couldn’t save your payment. Please try again.');
    }
    setSending(false);
  };

  if (booking.status !== 'confirmed' || booking.fee <= 0 || payee === undefined) return null;

  if (status === 'succeeded') return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: 14, borderCurve: 'continuous', backgroundColor: colors.softOk }}>
    <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: colors.ok, alignItems: 'center', justifyContent: 'center' }}><Icon name="check" size={16} color={colors.white} /></View>
    <AppText style={{ flex: 1, fontSize: 13, fontFamily: fonts.semibold, color: colors.ok }}>{money(booking.fee)} booking fee received. Thank you!</AppText>
  </View>;

  if (status === 'pending') return <Animated.View entering={FadeIn.duration(260)} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 14, borderRadius: 14, borderCurve: 'continuous', borderWidth: 1, borderColor: '#F3D98A', backgroundColor: colors.softSave }}>
    <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' }}><Icon name="check" size={16} color={colors.white} /></View>
    <View style={{ flex: 1, gap: 3 }}>
      <AppText style={{ fontSize: 14, fontFamily: fonts.bold, color: colors.ink }}>Payment sent, we’re checking it</AppText>
      <AppText style={{ fontSize: 12, lineHeight: 18, color: colors.save }}>We confirm every UPI payment by hand, usually within a few hours. Your booking stays held meanwhile.{booking.feePayment.reference ? ` UPI ref ${booking.feePayment.reference}.` : ''}</AppText>
    </View>
  </Animated.View>;

  // No UPI ID set up yet: the fee is collected with the rest at the stay.
  if (!payee) return null;

  return <Animated.View layout={LinearTransition.duration(260).easing(ease)} style={{ borderRadius: 18, borderCurve: 'continuous', borderWidth: 1, borderColor: '#F6CDD3', backgroundColor: colors.softAction, overflow: 'hidden' }}>
    <View style={{ padding: 16, gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 46, height: 46, borderRadius: 12, borderCurve: 'continuous', backgroundColor: colors.action, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: fonts.bold, fontSize: 8, lineHeight: 10, letterSpacing: 0.4, color: 'rgba(255,255,255,0.85)' }}>UPI</Text>
          <Text adjustsFontSizeToFit numberOfLines={1} style={{ fontFamily: fonts.bold, fontSize: 14, lineHeight: 18, color: colors.white, paddingHorizontal: 3 }}>₹{booking.fee}</Text>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText style={{ fontSize: 16, fontFamily: fonts.bold, color: colors.ink }}>{status === 'failed' ? 'Payment not found, pay again' : `Pay ${money(booking.fee)} to lock your stay`}</AppText>
          <AppText selectable style={{ fontSize: 12, color: colors.action, fontFamily: fonts.semibold }}>To {payee.name} · {payee.id}</AppText>
        </View>
      </View>

      {process.env.EXPO_OS === 'ios'
        ? <View style={{ flexDirection: 'row', gap: 8 }}>
          {iosApps.map((item) => <Pressable key={item.app} accessibilityRole="button" accessibilityLabel={`Pay ${money(booking.fee)} with ${item.label === 'Other' ? 'another UPI app' : item.label}`} onPress={() => void pay(item.app)}
            style={({ pressed }) => ({ flex: 1, minHeight: 48, borderRadius: 12, borderCurve: 'continuous', backgroundColor: colors.white, borderWidth: 1, borderColor: '#F6CDD3', alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
            <AppText style={{ fontSize: 13, fontFamily: fonts.bold, color: colors.ink }}>{item.label}</AppText>
          </Pressable>)}
        </View>
        : <Button label={`Pay ${money(booking.fee)} with UPI`} tone="book" icon={null} onPress={() => void pay('any')} />}
    </View>

    <View style={{ padding: 16, gap: 10, backgroundColor: returned ? colors.white : 'rgba(255,255,255,0.55)', borderTopWidth: 1, borderColor: '#F6CDD3' }}>
      <AppText style={{ fontSize: 13, fontFamily: fonts.bold, color: colors.ink }}>{returned ? 'Did it show Success? Confirm below' : 'Paid already?'}</AppText>
      <TextInput value={reference} onChangeText={setReference} placeholder="UPI reference no. (optional)" placeholderTextColor={colors.fern}
        accessibilityLabel="UPI reference number, optional" keyboardType="default" autoCapitalize="characters" autoCorrect={false} maxLength={35} returnKeyType="done" onSubmitEditing={() => void confirmPaid()}
        style={{ minHeight: 48, borderWidth: 1, borderColor: colors.stone, borderRadius: 11, paddingHorizontal: 14, backgroundColor: colors.white, color: colors.ink, fontFamily: fonts.regular, fontSize: 14 }} />
      {error ? <AppText selectable style={{ fontSize: 12, lineHeight: 18, color: colors.error }}>{error}</AppText> : null}
      <Button label={sending ? 'Saving…' : `I’ve paid ${money(booking.fee)}`} secondary={!returned} tone="book" icon={sending ? null : 'check'} disabled={sending} onPress={() => void confirmPaid()} />
    </View>
  </Animated.View>;
}
