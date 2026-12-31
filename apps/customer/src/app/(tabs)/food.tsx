import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Icon } from '@/components/icon';
import { PressScale, Reveal } from '@/components/motion';
import { AppText, Heading, Page } from '@/components/ui';
import { money } from '@/data/stays';
import { foodBanners, foodCategories, matchesSearch, openState, restaurants, type FoodCategoryId, type Restaurant } from '@/data/restaurants';
import { colors, fonts } from '@/theme';

const pagePadding = 20;

function SearchBox({ value, onChange }: { value: string; onChange: (text: string) => void }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 50, paddingHorizontal: 14, borderRadius: 16, borderCurve: 'continuous', backgroundColor: colors.canvas, borderWidth: 1, borderColor: colors.stone }}>
    <Icon name="search" size={20} color={colors.fern} />
    <TextInput value={value} onChangeText={onChange} placeholder="Search restaurants or dishes" placeholderTextColor={colors.fern}
      returnKeyType="search" autoCorrect={false} accessibilityLabel="Search restaurants or dishes"
      style={{ flex: 1, fontFamily: fonts.medium, fontSize: 15, color: colors.ink, paddingVertical: 0 }} />
    {value ? <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => onChange('')} hitSlop={10}>
      <Icon name="close" size={18} color={colors.fern} />
    </Pressable> : null}
  </View>;
}

// Full-width photo banners that page sideways, as on the reference home screen.
function Banners({ onPick }: { onPick: (category: FoodCategoryId) => void }) {
  const { width } = useWindowDimensions();
  // The app is at most 480 wide on the web.
  const cardWidth = Math.min(width, 480) - pagePadding * 2;
  const [index, setIndex] = useState(0);
  return <View style={{ gap: 10 }}>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} decelerationRate="fast" snapToInterval={cardWidth + 12} snapToAlignment="start"
      contentContainerStyle={{ paddingHorizontal: pagePadding, gap: 12 }} style={{ marginHorizontal: -pagePadding }}
      onScroll={(event) => setIndex(Math.round(event.nativeEvent.contentOffset.x / (cardWidth + 12)))} scrollEventThrottle={32}>
      {foodBanners.map((banner) => <PressScale key={banner.id} scaleTo={0.98} accessibilityRole="button" accessibilityLabel={`${banner.title}. ${banner.line}`}
        onPress={() => onPick(banner.category)} style={{ width: cardWidth, height: 172, borderRadius: 22, borderCurve: 'continuous', overflow: 'hidden', backgroundColor: colors.pine }}>
        <Image source={banner.photo} contentFit="cover" transition={200} style={{ position: 'absolute', inset: 0 }} />
        <LinearGradient colors={['rgba(7,55,40,0)', 'rgba(7,55,40,0.35)', 'rgba(7,55,40,0.92)']} locations={[0.25, 0.55, 1]} style={{ position: 'absolute', inset: 0 }} />
        <View style={{ flex: 1, justifyContent: 'flex-end', padding: 18, gap: 4 }}>
          <Text style={{ fontFamily: fonts.bold, fontSize: 21, lineHeight: 26, color: colors.white, letterSpacing: -0.3 }}>{banner.title}</Text>
          <Text numberOfLines={2} style={{ fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, color: 'rgba(255,255,255,0.88)' }}>{banner.line}</Text>
        </View>
      </PressScale>)}
    </ScrollView>
    <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6 }}>
      {foodBanners.map((banner, dot) => <View key={banner.id} style={{ width: dot === index ? 18 : 6, height: 6, borderRadius: 3, backgroundColor: dot === index ? colors.pine : colors.stone }} />)}
    </View>
  </View>;
}

function Categories({ selected, onSelect }: { selected: FoodCategoryId | null; onSelect: (category: FoodCategoryId | null) => void }) {
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -pagePadding }} contentContainerStyle={{ paddingHorizontal: pagePadding, gap: 14 }}>
    {foodCategories.map((category) => {
      const active = category.id === selected;
      return <Pressable key={category.id} accessibilityRole="button" accessibilityState={{ selected: active }} accessibilityLabel={`${category.label}${active ? ', selected' : ''}`}
        onPress={() => onSelect(active ? null : category.id)} style={{ width: 74, alignItems: 'center', gap: 7 }}>
        <View style={{ width: 70, height: 70, borderRadius: 35, padding: 3, borderWidth: 2, borderColor: active ? colors.pine : 'transparent' }}>
          <Image source={category.photo} contentFit="cover" transition={150} style={{ flex: 1, borderRadius: 32, backgroundColor: colors.meadow }} />
        </View>
        <Text numberOfLines={1} style={{ fontFamily: active ? fonts.bold : fonts.semibold, fontSize: 12, color: active ? colors.pine : colors.ink }}>{category.label}</Text>
      </Pressable>;
    })}
  </ScrollView>;
}

function RestaurantCard({ restaurant }: { restaurant: Restaurant }) {
  const state = openState(restaurant);
  const [from, to] = restaurant.prepMinutes;
  return <PressScale scaleTo={0.98} accessibilityRole="button"
    accessibilityLabel={`${restaurant.name}. ${restaurant.cuisine}. Rated ${restaurant.rating}. ${from} to ${to} minutes. ${state.label}. View menu.`}
    onPress={() => router.push({ pathname: '/restaurant/[id]', params: { id: restaurant.id } })}
    style={{ borderRadius: 20, borderCurve: 'continuous', backgroundColor: colors.white, boxShadow: '0 2px 12px rgba(0,0,0,0.09)' }}>
    <View style={{ height: 168, borderTopLeftRadius: 20, borderTopRightRadius: 20, overflow: 'hidden', backgroundColor: colors.meadow }}>
      <Image source={restaurant.photo} contentFit="cover" transition={200} style={{ flex: 1, opacity: state.open ? 1 : 0.6 }} />
      <View style={{ position: 'absolute', top: 12, left: 12, right: 12, flexDirection: 'row', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.white, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 }}>
          <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: state.open ? colors.ok : colors.fern }} />
          <Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: colors.ink }}>{state.label}</Text>
        </View>
        {restaurant.pureVeg ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.white, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 }}>
          <Icon name="leaf" size={13} color={colors.ok} />
          <Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: colors.ok }}>Pure veg</Text>
        </View> : null}
      </View>
    </View>
    <View style={{ paddingHorizontal: 14, paddingTop: 12, paddingBottom: 14, gap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <AppText numberOfLines={1} style={{ flex: 1, fontFamily: fonts.bold, fontSize: 17, lineHeight: 23 }}>{restaurant.name}</AppText>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: colors.ok, borderRadius: 7, paddingHorizontal: 7, paddingVertical: 3 }}>
          <Text style={{ fontFamily: fonts.bold, fontSize: 12, color: colors.white }}>{restaurant.rating.toFixed(1)}</Text>
          <Icon name="star" size={11} color={colors.white} filled />
        </View>
      </View>
      <AppText numberOfLines={1} style={{ color: colors.fern, fontSize: 13, lineHeight: 18 }}>{restaurant.cuisine} · {restaurant.area}</AppText>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <Icon name="clock" size={15} color={colors.pine} />
          <AppText style={{ fontFamily: fonts.semibold, fontSize: 13 }}>{from}–{to} min</AppText>
        </View>
        <AppText style={{ fontSize: 13, color: colors.fern }}>{money(restaurant.costForTwo)} for two</AppText>
      </View>
    </View>
  </PressScale>;
}

export default function Food() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<FoodCategoryId | null>(null);
  const shown = useMemo(() => restaurants
    .filter((item) => (!category || item.categories.includes(category)) && matchesSearch(item, query))
    // Open kitchens first, then the best rated.
    .sort((a, b) => Number(openState(b).open) - Number(openState(a).open) || b.rating - a.rating), [category, query]);
  const filtering = Boolean(category || query.trim());
  const categoryLabel = foodCategories.find((item) => item.id === category)?.label;

  return <Page tabs style={{ gap: 22 }}>
    <Reveal style={{ gap: 14 }}>
      <View style={{ gap: 4 }}>
        <Heading size={24}>Food</Heading>
        <AppText style={{ color: colors.fern, fontSize: 13, lineHeight: 19 }}>Meals from our partner kitchens in Vagamon, brought to your stay.</AppText>
      </View>
      <SearchBox value={query} onChange={setQuery} />
    </Reveal>
    {filtering ? null : <Reveal delay={80}><Banners onPick={setCategory} /></Reveal>}
    <Reveal delay={140}><Categories selected={category} onSelect={setCategory} /></Reveal>
    <View style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <Heading size={20}>{filtering ? `${shown.length} ${shown.length === 1 ? 'restaurant' : 'restaurants'}${categoryLabel ? ` for ${categoryLabel.toLowerCase()}` : ''}` : 'Partner restaurants'}</Heading>
        {filtering ? <Pressable accessibilityRole="button" onPress={() => { setCategory(null); setQuery(''); }} hitSlop={8}>
          <AppText style={{ fontFamily: fonts.bold, fontSize: 13, color: colors.pine, textDecorationLine: 'underline' }}>Show all</AppText>
        </Pressable> : null}
      </View>
      {shown.length
        ? shown.map((restaurant) => <RestaurantCard key={restaurant.id} restaurant={restaurant} />)
        : <View style={{ alignItems: 'center', gap: 8, paddingVertical: 28 }}>
          <Icon name="utensils" size={28} color={colors.fern} />
          <AppText style={{ fontFamily: fonts.semibold, fontSize: 15 }}>No restaurants match “{query.trim() || categoryLabel}”</AppText>
          <AppText style={{ color: colors.fern, fontSize: 13 }}>Try a dish like biryani, dosa or fish curry.</AppText>
        </View>}
    </View>
  </Page>;
}
