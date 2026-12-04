import { Text, useWindowDimensions, View } from 'react-native';
import { useCallback, useRef } from 'react';
import { router } from 'expo-router';
import Animated, { Extrapolation, interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { PressScale, useLeaveList } from '@/components/motion';
import { Icon } from '@/components/icon';
import { StayGallery } from '@/components/stay-gallery';
import { money } from '@/data/stays';
import { discountPercent } from '@/data/search';
import { colors, fonts } from '@/theme';
import type { Stay } from '@/types';

function DealCard({ stay, offsets, index, scrollX, width }: { stay: Stay; offsets: number[]; index: number; scrollX: SharedValue<number>; width: number }) {
  const leaveList = useLeaveList();
  const discount = discountPercent(stay.nightlyRate, stay.compareAtRate);
  const photoIndex = useRef(0);
  const onIndexChange = useCallback((index: number) => { photoIndex.current = index; }, []);
  // The centred card is full size; neighbours shrink and dim as they move away.
  const style = useAnimatedStyle(() => {
    const at = offsets[index];
    const before = offsets[index - 1] ?? at - width;
    const after = offsets[index + 1] ?? at + width;
    const scale = interpolate(scrollX.get(), [before, at, after], [0.88, 1, 0.88], Extrapolation.CLAMP);
    return { transform: [{ scale }], opacity: interpolate(scale, [0.88, 1], [0.7, 1]) };
  });
  return <Animated.View style={[{ width }, style]}>
    <PressScale accessibilityRole="button" accessibilityLabel={`${stay.name}, ${money(stay.nightlyRate)} per night${discount ? `, ${discount}% off` : ''}`}
      onPress={() => { leaveList(); router.push(`/stay/${stay.id}?photo=${photoIndex.current}`); }}
      style={{ backgroundColor: colors.white, borderRadius: 24, borderCurve: 'continuous', padding: 10, boxShadow: '0 6px 22px rgba(0,0,0,0.10)' }}>
      <View>
        {/* Swipe the photo to see more; past the last photo the swipe moves to the next card. */}
        <StayGallery stay={stay} compact aspectRatio={1.25} radius={18} onIndexChange={onIndexChange} />
        {discount ? <View pointerEvents="none" style={{ position: 'absolute', top: 10, right: 10, backgroundColor: colors.save, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 5 }}>
          <Text style={{ fontFamily: fonts.bold, fontSize: 12, color: colors.white }}>{discount}% off</Text>
        </View> : null}
      </View>
      <View style={{ paddingHorizontal: 6, paddingTop: 12, paddingBottom: 4, gap: 3 }}>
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
      </View>
    </PressScale>
  </Animated.View>;
}

// Snapping carousel: the first card lines up with the page margin (no empty space before it),
// later cards stop centred, and the centred card is full size.
export function DealCarousel({ stays }: { stays: Stay[] }) {
  const { width: screenWidth } = useWindowDimensions();
  const width = Math.min(320, Math.round(screenWidth * 0.74));
  const gap = 12;
  const margin = 16;
  const side = (screenWidth - width) / 2;
  const lastOffset = margin + (stays.length - 1) * (width + gap) + width + side - screenWidth;
  const offsets = stays.map((_, index) => Math.min(Math.max(0, margin + index * (width + gap) - side), Math.max(0, lastOffset)));
  const scrollX = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => { scrollX.set(event.contentOffset.x); });
  return <Animated.ScrollView horizontal onScroll={onScroll} scrollEventThrottle={16} snapToOffsets={offsets} decelerationRate="fast" disableIntervalMomentum
    showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingLeft: margin, paddingRight: side, gap, paddingVertical: 8 }}>
    {stays.map((stay, index) => <DealCard key={stay.id} stay={stay} offsets={offsets} index={index} scrollX={scrollX} width={width} />)}
  </Animated.ScrollView>;
}
