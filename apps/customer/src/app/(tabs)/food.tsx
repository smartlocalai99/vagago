import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Icon } from '@/components/icon';
import { PressScale, Reveal } from '@/components/motion';
import { AppText, Heading, Page } from '@/components/ui';
import { money } from '@/data/stays';
import { foodBanners, foodCategories, matchesSearch, openState, restaurants, type FoodCategory, type FoodCategoryId, type Restaurant } from '@/data/restaurants';
import { colors, fonts } from '@/theme';

const pagePadding = 20;
const bannerSeconds = 3.5;
const hints = ['biryani', 'masala dosa', 'fish curry', 'cake', 'chai'];

type FilterId = 'open' | 'rating' | 'fast' | 'budget';
const filters: { id: FilterId; label: string; test: (restaurant: Restaurant) => boolean }[] = [
  { id: 'open', label: 'Open now', test: (restaurant) => openState(restaurant).open },
  { id: 'rating', label: 'Rating 4.5+', test: (restaurant) => restaurant.rating >= 4.5 },
  { id: 'fast', label: 'Under 35 min', test: (restaurant) => restaurant.prepMinutes[1] <= 35 },
  { id: 'budget', label: 'Under ₹400 for two', test: (restaurant) => restaurant.costForTwo < 400 },
];

function SearchBox({ value, onChange }: { value: string; onChange: (text: string) => void }) {
  const [hint, setHint] = useState(0);
  // The suggested dish in the placeholder changes every few seconds.
  useEffect(() => {
    if (value) return;
    const timer = setInterval(() => setHint((current) => (current + 1) % hints.length), 2600);
    return () => clearInterval(timer);
  }, [value]);
  return <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, height: 50, paddingHorizontal: 14, borderRadius: 14, borderCurve: 'continuous', backgroundColor: colors.white, borderWidth: 1, borderColor: colors.stone, boxShadow: '0 1px 6px rgba(0,0,0,0.06)' }}>
    <Icon name="search" size={20} color={colors.pine} />
    <TextInput value={value} onChangeText={onChange} placeholder={`Search “${hints[hint]}”`} placeholderTextColor={colors.fern}
      returnKeyType="search" autoCorrect={false} accessibilityLabel="Search restaurants or dishes"
      style={{ flex: 1, fontFamily: fonts.medium, fontSize: 15, color: colors.ink, paddingVertical: 0 }} />
    {value ? <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => onChange('')} hitSlop={10}>
      <Icon name="close" size={18} color={colors.fern} />
    </Pressable> : null}
  </View>;
}

// Shows only vegetarian kitchens and dishes while on.
function VegSwitch({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  return <Pressable accessibilityRole="switch" accessibilityLabel="Veg only" accessibilityState={{ checked: on }} onPress={() => onChange(!on)}
    style={{ height: 50, width: 58, borderRadius: 14, borderCurve: 'continuous', borderWidth: 1, borderColor: on ? colors.ok : colors.stone, alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: on ? colors.softOk : colors.white }}>
    <Text style={{ fontFamily: fonts.bold, fontSize: 10, color: on ? colors.ok : colors.ink }}>Veg</Text>
    <View style={{ width: 30, height: 16, borderRadius: 8, padding: 2, backgroundColor: on ? colors.ok : colors.stone, alignItems: on ? 'flex-end' : 'flex-start' }}>
      <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: colors.white }} />
    </View>
  </Pressable>;
}

// Photo banners that page sideways on their own, and pause while you swipe.
function Banners({ onPick }: { onPick: (category: FoodCategoryId) => void }) {
  const { width } = useWindowDimensions();
  // The app is at most 480 wide on the web.
  const cardWidth = Math.min(width, 480) - pagePadding * 2;
  const step = cardWidth + 12;
  const scroller = useRef<ScrollView>(null);
  const dragging = useRef(false);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (dragging.current) return;
      const next = (index + 1) % foodBanners.length;
      scroller.current?.scrollTo({ x: next * step, animated: true });
      setIndex(next);
    }, bannerSeconds * 1000);
    return () => clearTimeout(timer);
  }, [index, step]);

  return <View style={{ gap: 10 }}>
    <ScrollView ref={scroller} horizontal showsHorizontalScrollIndicator={false} decelerationRate="fast" snapToInterval={step} snapToAlignment="start"
      contentContainerStyle={{ paddingHorizontal: pagePadding, gap: 12 }} style={{ marginHorizontal: -pagePadding }}
      onScrollBeginDrag={() => { dragging.current = true; }}
      onScrollEndDrag={() => { dragging.current = false; }}
      onMomentumScrollEnd={(event) => setIndex(Math.round(event.nativeEvent.contentOffset.x / step))}>
      {foodBanners.map((banner) => <PressScale key={banner.id} scaleTo={0.98} accessibilityRole="button" accessibilityLabel={`${banner.title}. ${banner.line}`}
        onPress={() => onPick(banner.category)} style={{ width: cardWidth, height: 180, borderRadius: 20, borderCurve: 'continuous', overflow: 'hidden', backgroundColor: colors.pine }}>
        <Image source={banner.photo} contentFit="cover" transition={200} style={{ position: 'absolute', inset: 0 }} />
        <LinearGradient colors={['rgba(7,55,40,0)', 'rgba(7,55,40,0.3)', 'rgba(7,55,40,0.92)']} locations={[0.2, 0.5, 1]} style={{ position: 'absolute', inset: 0 }} />
        <View style={{ flex: 1, justifyContent: 'flex-end', padding: 18, gap: 4 }}>
          <Text style={{ fontFamily: fonts.bold, fontSize: 21, lineHeight: 26, color: colors.white, letterSpacing: -0.3 }}>{banner.title}</Text>
          <Text numberOfLines={2} style={{ fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, color: 'rgba(255,255,255,0.88)' }}>{banner.line}</Text>
          <View style={{ alignSelf: 'flex-start', marginTop: 8, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.white, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 }}>
            <Text style={{ fontFamily: fonts.bold, fontSize: 12, color: colors.pine }}>See restaurants</Text>
            <Icon name="chevron" size={12} color={colors.pine} />
          </View>
        </View>
      </PressScale>)}
    </ScrollView>
    <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6 }}>
      {foodBanners.map((banner, dot) => <View key={banner.id} style={{ width: dot === index ? 18 : 6, height: 6, borderRadius: 3, backgroundColor: dot === index ? colors.pine : colors.stone }} />)}
    </View>
  </View>;
}

// Dish photos in two rows that scroll sideways together.
function Categories({ selected, onSelect }: { selected: FoodCategoryId | null; onSelect: (category: FoodCategoryId | null) => void }) {
  const columns: FoodCategory[][] = [];
  for (let at = 0; at < foodCategories.length; at += 2) columns.push(foodCategories.slice(at, at + 2));
  return <View style={{ gap: 12 }}>
    <Heading size={18}>What are you craving?</Heading>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -pagePadding }} contentContainerStyle={{ paddingHorizontal: pagePadding, gap: 14 }}>
      {columns.map((column) => <View key={column[0].id} style={{ gap: 14 }}>
        {column.map((category) => {
          const active = category.id === selected;
          return <Pressable key={category.id} accessibilityRole="button" accessibilityState={{ selected: active }} accessibilityLabel={`${category.label}${active ? ', selected' : ''}`}
            onPress={() => onSelect(active ? null : category.id)} style={{ width: 80, alignItems: 'center', gap: 6 }}>
            <View style={{ width: 76, height: 76, borderRadius: 38, padding: 3, borderWidth: 2, borderColor: active ? colors.pine : 'transparent' }}>
              <Image source={category.photo} contentFit="cover" transition={150} style={{ flex: 1, borderRadius: 35, backgroundColor: colors.meadow }} />
            </View>
            <Text numberOfLines={1} style={{ fontFamily: active ? fonts.bold : fonts.semibold, fontSize: 12, color: active ? colors.pine : colors.ink }}>{category.label}</Text>
          </Pressable>;
        })}
      </View>)}
    </ScrollView>
  </View>;
}

function FilterChips({ active, onToggle }: { active: FilterId[]; onToggle: (id: FilterId) => void }) {
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -pagePadding }} contentContainerStyle={{ paddingHorizontal: pagePadding, gap: 8 }}>
    {filters.map((filter) => {
      const on = active.includes(filter.id);
      return <Pressable key={filter.id} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onToggle(filter.id)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: on ? colors.pine : colors.stone, backgroundColor: on ? colors.meadow : colors.white }}>
        <Text style={{ fontFamily: on ? fonts.bold : fonts.medium, fontSize: 13, color: on ? colors.pine : colors.ink }}>{filter.label}</Text>
        {on ? <Icon name="close" size={12} color={colors.pine} /> : null}
      </Pressable>;
    })}
  </ScrollView>;
}

function RestaurantCard({ restaurant, saved, onSave }: { restaurant: Restaurant; saved: boolean; onSave: () => void }) {
  const state = openState(restaurant);
  const [from, to] = restaurant.prepMinutes;
  // The save button sits beside the card's button, not inside it.
  return <View>
  <PressScale scaleTo={0.98} accessibilityRole="button"
    accessibilityLabel={`${restaurant.name}. ${restaurant.cuisine}. Rated ${restaurant.rating}. ${from} to ${to} minutes. ${state.label}. View menu.`}
    onPress={() => router.push({ pathname: '/restaurant/[id]', params: { id: restaurant.id } })}
    style={{ borderRadius: 20, borderCurve: 'continuous', backgroundColor: colors.white, boxShadow: '0 2px 12px rgba(0,0,0,0.09)' }}>
    <View style={{ height: 190, borderTopLeftRadius: 20, borderTopRightRadius: 20, overflow: 'hidden', backgroundColor: colors.meadow }}>
      <Image source={restaurant.photo} contentFit="cover" transition={200} style={{ flex: 1 }} />
      <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.45)']} locations={[0.55, 1]} style={{ position: 'absolute', inset: 0 }} />
      {state.open ? null : <View pointerEvents="none" style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(255,255,255,0.45)' }} />}
      {restaurant.pureVeg ? <View style={{ position: 'absolute', top: 12, left: 12, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.white, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 }}>
        <Icon name="leaf" size={13} color={colors.ok} />
        <Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: colors.ok }}>Pure veg</Text>
      </View> : null}
      <View style={{ position: 'absolute', left: 12, bottom: 12, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.white, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 5 }}>
        <Icon name="clock" size={13} color={colors.ok} />
        <Text style={{ fontFamily: fonts.bold, fontSize: 12, color: colors.ink }}>{from}–{to} min</Text>
        <Text style={{ fontFamily: fonts.medium, fontSize: 12, color: colors.fern }}>· {restaurant.distanceKm} km</Text>
      </View>
    </View>
    <View style={{ paddingHorizontal: 14, paddingTop: 12, paddingBottom: 14, gap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <AppText numberOfLines={1} style={{ flex: 1, fontFamily: fonts.bold, fontSize: 18, lineHeight: 24 }}>{restaurant.name}</AppText>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: colors.ok, borderRadius: 7, paddingHorizontal: 7, paddingVertical: 3 }}>
          <Text style={{ fontFamily: fonts.bold, fontSize: 12, color: colors.white }}>{restaurant.rating.toFixed(1)}</Text>
          <Icon name="star" size={11} color={colors.white} filled />
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <AppText numberOfLines={1} style={{ flex: 1, color: colors.fern, fontSize: 13, lineHeight: 18 }}>{restaurant.cuisine}</AppText>
        <AppText style={{ color: colors.fern, fontSize: 13 }}>{money(restaurant.costForTwo)} for two</AppText>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4, paddingTop: 8, borderTopWidth: 1, borderColor: colors.stone, borderStyle: 'dashed' }}>
        <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: state.open ? colors.ok : colors.fern }} />
        <AppText style={{ fontSize: 12, fontFamily: fonts.semibold, color: state.open ? colors.ok : colors.fern }}>{state.label}</AppText>
        <AppText numberOfLines={1} style={{ flex: 1, fontSize: 12, color: colors.fern }}>· {restaurant.area}</AppText>
      </View>
    </View>
  </PressScale>
  <Pressable accessibilityRole="button" accessibilityLabel={saved ? `Remove ${restaurant.name} from saved` : `Save ${restaurant.name}`} onPress={onSave} hitSlop={8}
    style={{ position: 'absolute', top: 12, right: 12, width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.95)' }}>
    <Icon name="heart" size={18} color={saved ? colors.action : colors.ink} filled={saved} />
  </Pressable>
  </View>;
}

export default function Food() {
  const [query, setQuery] = useState('');
  const [vegOnly, setVegOnly] = useState(false);
  const [category, setCategory] = useState<FoodCategoryId | null>(null);
  const [active, setActive] = useState<FilterId[]>([]);
  const [saved, setSaved] = useState<string[]>([]);
  const shown = useMemo(() => restaurants
    .filter((item) => (!category || item.categories.includes(category)) && matchesSearch(item, query) && (!vegOnly || item.pureVeg)
      && filters.every((filter) => !active.includes(filter.id) || filter.test(item)))
    // Open kitchens first, then the best rated.
    .sort((a, b) => Number(openState(b).open) - Number(openState(a).open) || b.rating - a.rating), [active, category, query, vegOnly]);
  const searching = Boolean(query.trim());
  const narrowed = Boolean(category || searching || vegOnly || active.length);
  const toggle = (id: FilterId) => setActive((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  const reset = () => { setCategory(null); setQuery(''); setVegOnly(false); setActive([]); };

  return <Page tabs style={{ gap: 22 }}>
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <SearchBox value={query} onChange={setQuery} />
      <VegSwitch on={vegOnly} onChange={setVegOnly} />
    </View>
    {searching ? null : <Reveal delay={60}><Banners onPick={setCategory} /></Reveal>}
    {searching ? null : <Reveal delay={120}><Categories selected={category} onSelect={setCategory} /></Reveal>}
    <View style={{ gap: 14 }}>
      <FilterChips active={active} onToggle={toggle} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <AppText style={{ fontFamily: fonts.semibold, fontSize: 13, color: colors.fern }}>
          {shown.length} {shown.length === 1 ? 'restaurant' : 'restaurants'} near your stay
        </AppText>
        {narrowed ? <Pressable accessibilityRole="button" onPress={reset} hitSlop={8}>
          <AppText style={{ fontFamily: fonts.bold, fontSize: 13, color: colors.pine, textDecorationLine: 'underline' }}>Clear all</AppText>
        </Pressable> : null}
      </View>
      {shown.length
        ? shown.map((restaurant) => <RestaurantCard key={restaurant.id} restaurant={restaurant} saved={saved.includes(restaurant.id)}
          onSave={() => setSaved((current) => current.includes(restaurant.id) ? current.filter((id) => id !== restaurant.id) : [...current, restaurant.id])} />)
        : <View style={{ alignItems: 'center', gap: 8, paddingVertical: 28 }}>
          <Icon name="utensils" size={28} color={colors.fern} />
          <AppText style={{ fontFamily: fonts.semibold, fontSize: 15 }}>No restaurants match</AppText>
          <AppText style={{ color: colors.fern, fontSize: 13 }}>Try a dish like biryani, dosa or fish curry.</AppText>
        </View>}
    </View>
  </Page>;
}
