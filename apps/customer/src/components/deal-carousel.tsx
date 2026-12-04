import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { useCallback, useRef } from 'react';
import { router } from 'expo-router';
import Animated, { Extrapolation, interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { usePressScale, useLeaveList } from '@/components/motion';
import { Icon } from '@/components/icon';
import { StayGallery } from '@/components/stay-gallery';
import { money } from '@/data/stays';
import { discountPercent } from '@/data/search';
import { colors, fonts } from '@/theme';
import type { Stay } from '@/types';

function DealCard({ stay, step, index, scrollX, width }: { stay: Stay; step: number; index: number; scrollX: SharedValue<number>; width: number }) {
  const leaveList = useLeaveList();
  const press = usePressScale(0.96);
  const discount = discountPercent(stay.nightlyRate, stay.compareAtRate);
  const photoIndex = useRef(0);
  const onIndexChange = useCallback((index: number) => { photoIndex.current = index; }, []);
  // The centred card is full size; neighbours shrink and dim as they move away.
  const style = useAnimatedStyle(() => {
    const at = index * step;
    const before = at - step;
    const after = at + step;
    const scale = interpolate(scrollX.get(), [before, at, after], [0.88, 1, 0.88], Extrapolation.CLAMP);
    return { transform: [{ scale }], opacity: interpolate(scale, [0.88, 1], [0.7, 1]) };
  });
  const open = () => { leaveList(); router.push(`/stay/${stay.id}?photo=${photoIndex.current}`); };
  // The photo swipes on its own (tap opens the stay); past the last photo the swipe moves the carousel.
  return <Animated.View style={[{ width }, style]}>
    <Animated.View style={[{ backgroundColor: colors.white, borderRadius: 24, borderCurve: 'continuous', padding: 10, boxShadow: '0 6px 22px rgba(0,0,0,0.10)' }, press.style]}>
      <View>
        <StayGallery stay={stay} compact aspectRatio={1.25} radius={18} onOpen={open} onPressIn={press.onPressIn} onPressOut={press.onPressOut} onIndexChange={onIndexChange} />
        {discount ? <View pointerEvents="none" style={{ position: 'absolute', top: 10, right: 10, backgroundColor: colors.save, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 5 }}>
          <Text style={{ fontFamily: fonts.bold, fontSize: 12, color: colors.white }}>{discount}% off</Text>
        </View> : null}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={`${stay.name}, ${money(stay.nightlyRate)} per night${discount ? `, ${discount}% off` : ''}`}
        onPress={open} onPressIn={press.onPressIn} onPressOut={press.onPressOut} style={{ paddingHorizontal: 6, paddingTop: 12, paddingBottom: 4, gap: 3 }}>
        <Text numberOfLines={1} style={{ fontFamily: fonts.semibold, fontSize: 17, color: colors.ink }}>{stay.name}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Icon name="pin" size={13} color={colors.fern} />
          <Text numberOfLines={1} style={{ fontFamily: fonts.regular, fontSize: 12, color: colors.fern, flexShrink: 1 }}>{stay.area}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 8 }}>
          <Text style={{ fontFamily: fonts.regular, fontSize: 11, color: colors.fern }}>From <Text style={{ fontFamily: fonts.bold, fontSize: 20, color: colors.ink }}>{money(stay.nightlyRate)}</Text></Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.softSave, borderRadius: 12, paddingHorizontal: 8, paddingVertical: 4 }}>
            <Icon name="cash" size={13} color={colors.save} /><Text style={{ fontFamily: fonts.semibold, fontSize: 11, color: colors.save }}>Pay at stay</Text>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  </Animated.View>;
}

// Every card comes to rest in the middle of the screen: one card per swipe, gliding in and
// slowing to a stop, with the centred card full size and its neighbours smaller.
export function DealCarousel({ stays }: { stays: Stay[] }) {
  const { width: screenWidth } = useWindowDimensions();
  const width = Math.min(320, Math.round(screenWidth * 0.74));
  const gap = 14;
  const step = width + gap;
  const side = (screenWidth - width) / 2;
  const scrollX = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => { scrollX.set(event.contentOffset.x); });
  return <Animated.ScrollView horizontal onScroll={onScroll} scrollEventThrottle={16} snapToInterval={step} snapToAlignment="start"
    decelerationRate="normal" disableIntervalMomentum showsHorizontalScrollIndicator={false}
    contentContainerStyle={{ paddingHorizontal: side, gap, paddingVertical: 8 }}>
    {stays.map((stay, index) => <DealCard key={stay.id} stay={stay} step={step} index={index} scrollX={scrollX} width={width} />)}
  </Animated.ScrollView>;
}
