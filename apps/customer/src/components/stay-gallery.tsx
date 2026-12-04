import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AccessibilityInfo, AppState, Pressable, ScrollView, Text, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { Image } from 'expo-image';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useIsFocused } from 'expo-router';
import { Icon } from '@/components/icon';
import { colors, fonts } from '@/theme';
import type { Stay } from '@/types';

// compact: a card gallery with dots. aspectRatio sets its shape (default 1.7); radius rounds it.
type GalleryProps = { stay: Stay; compact?: boolean; aspectRatio?: number; radius?: number; topInset?: number; onOpen?: () => void; onPressIn?: () => void; onPressOut?: () => void; initialIndex?: number; onIndexChange?: (index: number) => void };

function Gallery({ stay, compact = false, aspectRatio = 1.7, radius = 0, topInset = 0, onOpen, onPressIn, onPressOut, initialIndex = 0, onIndexChange }: GalleryProps) {
  const photos = stay.gallery.length ? stay.gallery : [stay.image];
  const startIndex = Math.min(Math.max(initialIndex, 0), photos.length - 1);
  const gallery = useRef<ScrollView>(null);
  const selectedRef = useRef(startIndex);
  const targetRef = useRef<number | null>(null);
  const [selected, setSelected] = useState(startIndex);
  useEffect(() => { onIndexChange?.(selected); }, [onIndexChange, selected]);
  const [width, setWidth] = useState(0);
  const [interacted, setInteracted] = useState(false);
  const [advances, setAdvances] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(true);
  const [appActive, setAppActive] = useState(AppState.currentState === 'active');
  const focused = useIsFocused();
  const hasSlides = photos.length > 1;
  // A single brief preview introduces the next photo, then stays still.
  const autoPlaying = hasSlides && advances < 1 && !interacted && !reducedMotion && appActive && focused;

  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted) setReducedMotion(enabled);
    }).catch(() => {
      // Keep automatic motion off when the system preference is unavailable.
    });
    const motion = AccessibilityInfo.addEventListener('reduceMotionChanged', setReducedMotion);
    const activity = AppState.addEventListener('change', (state) => setAppActive(state === 'active'));
    return () => {
      mounted = false;
      motion?.remove();
      activity?.remove();
    };
  }, []);

  const goToPhoto = useCallback((index: number, animated = true) => {
    targetRef.current = index;
    selectedRef.current = index;
    setSelected(index);
    gallery.current?.scrollTo({ x: width * index, animated: animated && !reducedMotion });
  }, [reducedMotion, width]);

  useLayoutEffect(() => {
    targetRef.current = selectedRef.current;
    gallery.current?.scrollTo({ x: width * selectedRef.current, animated: false });
  }, [width]);

  useEffect(() => {
    if (!autoPlaying || width === 0) return;
    const timer = setTimeout(() => {
      goToPhoto((selectedRef.current + 1) % photos.length);
      setAdvances((count) => count + 1);
    }, 4000);
    return () => clearTimeout(timer);
  }, [advances, autoPlaying, goToPhoto, photos.length, width]);

  const pause = () => {
    targetRef.current = null;
    setInteracted(true);
  };
  const selectPhoto = (index: number) => {
    pause();
    goToPhoto(index);
  };
  const trackScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!width) return;
    const offset = event.nativeEvent.contentOffset.x;
    // Intermediate smooth-scroll frames must not replace a chosen destination,
    // particularly when a device rotates before the animation has finished.
    if (targetRef.current !== null) {
      if (Math.abs(offset - targetRef.current * width) > 2) return;
      targetRef.current = null;
    }
    const index = Math.max(0, Math.min(photos.length - 1, Math.round(offset / width)));
    if (index !== selectedRef.current) {
      selectedRef.current = index;
      setSelected(index);
    }
  };
  const webInteractionProps = process.env.EXPO_OS === 'web' ? { onWheel: pause } : {};

  const thumbWidth = (width - 24 - 3 * 8) / 4;
  const showThumbs = !compact && hasSlides;

  // Compact galleries sit inside listing cards with dots; the hero fills the top of the stay
  // page, under the status bar, with a counter and a row of thumbnails.
  return <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    style={[{ overflow: 'hidden', backgroundColor: colors.stone, borderRadius: radius, borderCurve: 'continuous' }, compact ? { aspectRatio } : { height: width * 0.92 + topInset }]}>
    {width > 0 ? <ScrollView {...webInteractionProps} ref={gallery} horizontal pagingEnabled showsHorizontalScrollIndicator={false} bounces={!compact} nestedScrollEnabled
      onScroll={trackScroll} scrollEventThrottle={16} onMomentumScrollEnd={trackScroll}
      onScrollBeginDrag={pause} onTouchStart={pause} onPointerDown={pause}
      style={{ flex: 1 }}>
      {photos.map((photo, index) => onOpen ? <Pressable key={index} onPress={onOpen} onPressIn={() => { pause(); onPressIn?.(); }} onPressOut={onPressOut} unstable_pressDelay={90}
        accessibilityRole="button" accessibilityLabel={`View ${stay.name}, photo ${index + 1} of ${photos.length}`}
        style={{ width, height: '100%' }}>
        <Image source={photo} contentFit="cover" cachePolicy="memory-disk" transition={150} recyclingKey={`${stay.id}-${index}`} style={{ width: '100%', height: '100%' }} accessible={false} />
      </Pressable> : <Image key={index} source={photo} contentFit="cover" cachePolicy="memory-disk" transition={150} style={{ width, height: '100%' }}
        accessibilityLabel={`${stay.name}, photo ${index + 1} of ${photos.length}`} />)}
    </ScrollView> : null}

    {!compact ? <>
      <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0.38)', 'rgba(0,0,0,0)']} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: topInset + 72 }} />
      {showThumbs ? <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.42)']} style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 120 }} /> : null}
      <View pointerEvents="none" style={{ position: 'absolute', right: 14, bottom: showThumbs ? 86 : 14, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(0,0,0,0.72)', borderRadius: 9, borderCurve: 'continuous', paddingHorizontal: 10, paddingVertical: 6 }}>
        <Icon name="image" size={14} color={colors.white} />
        <Text accessibilityLabel={`Photo ${selected + 1} of ${photos.length}`} style={{ fontFamily: fonts.semibold, color: colors.white, fontSize: 13, fontVariant: ['tabular-nums'] }}>{selected + 1}/{photos.length}</Text>
      </View>
      {showThumbs && width > 0 ? <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ position: 'absolute', left: 0, right: 0, bottom: 12 }} contentContainerStyle={{ paddingHorizontal: 12, gap: 8 }}>
        {photos.map((photo, index) => <Pressable key={index} accessibilityRole="button" accessibilityLabel={`Show photo ${index + 1} of ${stay.name}`}
          accessibilityState={{ selected: selected === index }} onPress={() => selectPhoto(index)}
          style={({ pressed }) => ({ width: thumbWidth, height: 62, borderRadius: 10, borderCurve: 'continuous', overflow: 'hidden', borderWidth: 2, borderColor: selected === index ? colors.white : 'rgba(255,255,255,0.25)', opacity: pressed ? 0.75 : 1 })}>
          <Image source={photo} contentFit="cover" cachePolicy="memory-disk" style={{ width: '100%', height: '100%' }} accessible={false} />
        </Pressable>)}
      </ScrollView> : null}
    </> : null}

    {compact && hasSlides ? <Dots count={photos.length} selected={selected} /> : null}
  </View>;
}

const maxDots = 5;

// Position only (photos change by swiping). At most five dots
// show; the window slides with the photo and the dots at a cut-off edge are smaller.
function Dots({ count, selected }: { count: number; selected: number }) {
  const start = Math.max(0, Math.min(selected - Math.floor(maxDots / 2), count - maxDots));
  const visible = Array.from({ length: Math.min(count, maxDots) }, (_, offset) => start + offset);
  return <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    style={{ position: 'absolute', bottom: 10, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 7, paddingVertical: 5, borderRadius: 10, backgroundColor: 'rgba(0,0,0,0.22)' }}>
    {visible.map((index, position) => {
      const edge = (position === 0 && index > 0) || (position === visible.length - 1 && index < count - 1);
      return <Dot key={index} active={index === selected} small={edge} />;
    })}
  </View>;
}

function Dot({ active, small }: { active: boolean; small: boolean }) {
  const style = useAnimatedStyle(() => ({
    width: withTiming(active ? 16 : small ? 4 : 6, { duration: 220 }),
    height: withTiming(small && !active ? 4 : 6, { duration: 220 }),
    opacity: withTiming(active ? 1 : 0.7, { duration: 220 }),
  }));
  return <Animated.View style={[{ borderRadius: 3, backgroundColor: colors.white }, style]} />;
}

export function StayGallery(props: GalleryProps) {
  return <Gallery key={props.stay.id} {...props} />;
}
