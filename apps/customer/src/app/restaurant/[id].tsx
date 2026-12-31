import { useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, Share, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/icon';
import { AppText, EmptyState, Heading, IconButton, Page } from '@/components/ui';
import { money } from '@/data/stays';
import { openState, restaurantById, type Dish, type MenuSection } from '@/data/restaurants';
import { colors, fonts } from '@/theme';

type DishFilter = 'veg' | 'nonveg' | 'bestseller';
const dishFilters: { id: DishFilter; label: string; test: (dish: Dish) => boolean }[] = [
  { id: 'veg', label: 'Veg', test: (dish) => dish.veg },
  { id: 'nonveg', label: 'Non-veg', test: (dish) => !dish.veg },
  { id: 'bestseller', label: 'Bestseller', test: (dish) => Boolean(dish.bestseller) },
];

// The Indian food mark: a green square for vegetarian, red for non-vegetarian.
function FoodMark({ veg }: { veg: boolean }) {
  const tone = veg ? colors.ok : colors.error;
  return <View accessibilityLabel={veg ? 'Vegetarian' : 'Non-vegetarian'}
    style={{ width: 14, height: 14, borderWidth: 1.5, borderColor: tone, borderRadius: 3, alignItems: 'center', justifyContent: 'center' }}>
    <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: tone }} />
  </View>;
}

function AddButton({ count, onChange, name }: { count: number; onChange: (count: number) => void; name: string }) {
  const box = { width: 96, height: 36, borderRadius: 10, borderCurve: 'continuous' as const, borderWidth: 1, borderColor: colors.ok, backgroundColor: count ? colors.ok : colors.white, boxShadow: '0 2px 8px rgba(0,0,0,0.12)' };
  if (!count) return <Pressable accessibilityRole="button" accessibilityLabel={`Add ${name}`} onPress={() => onChange(1)} style={({ pressed }) => [box, { alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1 }]}>
    <Text style={{ fontFamily: fonts.bold, fontSize: 14, color: colors.ok }}>Add</Text>
  </Pressable>;
  return <View style={[box, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}>
    <Pressable accessibilityRole="button" accessibilityLabel={`Remove one ${name}`} onPress={() => onChange(count - 1)} style={{ width: 32, height: 36, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name="minus" size={16} color={colors.white} />
    </Pressable>
    <Text style={{ fontFamily: fonts.bold, fontSize: 14, color: colors.white, fontVariant: ['tabular-nums'] }}>{count}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={`Add one more ${name}`} onPress={() => onChange(count + 1)} style={{ width: 32, height: 36, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name="plus" size={16} color={colors.white} />
    </Pressable>
  </View>;
}

function DishRow({ dish, count, onChange, last }: { dish: Dish; count: number; onChange: (count: number) => void; last: boolean }) {
  return <View style={{ flexDirection: 'row', gap: 14, paddingVertical: 18, borderBottomWidth: last ? 0 : 1, borderColor: colors.stone, borderStyle: 'dashed' }}>
    <View style={{ flex: 1, gap: 5 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <FoodMark veg={dish.veg} />
        {dish.bestseller ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: colors.softSave, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5 }}>
          <Icon name="star" size={10} color={colors.save} filled />
          <Text style={{ fontFamily: fonts.bold, fontSize: 11, color: colors.save }}>Bestseller</Text>
        </View> : null}
      </View>
      <AppText style={{ fontFamily: fonts.bold, fontSize: 16, lineHeight: 22 }}>{dish.name}</AppText>
      <AppText style={{ fontFamily: fonts.semibold, fontSize: 15, fontVariant: ['tabular-nums'] }}>{money(dish.price)}</AppText>
      <AppText numberOfLines={2} style={{ color: colors.fern, fontSize: 13, lineHeight: 19 }}>{dish.description}</AppText>
    </View>
    <View style={{ width: 120, alignItems: 'center' }}>
      {dish.photo ? <Image source={dish.photo} contentFit="cover" transition={150} accessible={false}
        style={{ width: 120, height: 120, borderRadius: 16, backgroundColor: colors.meadow }} /> : <View style={{ height: 24 }} />}
      <View style={{ marginTop: dish.photo ? -18 : 0 }}>
        <AddButton count={count} onChange={onChange} name={dish.name} />
      </View>
    </View>
  </View>;
}

export default function RestaurantScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const scroller = useRef<ScrollView>(null);
  const menuTop = useRef(0);
  const sectionTops = useRef<Record<string, number>>({});
  const [filter, setFilter] = useState<DishFilter | null>(null);
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  const [closed, setClosed] = useState<string[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [cart, setCart] = useState<Record<string, number>>({});
  // Past the photo, a white bar with the name sits behind the top buttons.
  const [scrolled, setScrolled] = useState(false);
  const restaurant = restaurantById(id);
  const back = () => router.canGoBack() ? router.back() : router.replace('/food');
  if (!restaurant) return <Page style={{ paddingTop: insets.top + 24 }}>
    <EmptyState icon="utensils" title="Restaurant not found" body="This kitchen isn’t on VagaGo right now." action="See all restaurants" onAction={back} />
  </Page>;

  const state = openState(restaurant);
  const [from, to] = restaurant.prepMinutes;
  const text = query.trim().toLowerCase();
  const sections: MenuSection[] = restaurant.menu.map((section) => ({
    ...section,
    dishes: section.dishes.filter((dish) => (!filter || dishFilters.find((item) => item.id === filter)!.test(dish))
      && (!text || `${dish.name} ${dish.description}`.toLowerCase().includes(text))),
  })).filter((section) => section.dishes.length);
  const dishes = restaurant.menu.flatMap((section) => section.dishes);
  const items = Object.values(cart).reduce((sum, count) => sum + count, 0);
  const total = dishes.reduce((sum, dish) => sum + (cart[dish.name] ?? 0) * dish.price, 0);
  const share = () => { void Share.share({ message: `${restaurant.name} in ${restaurant.area}, on VagaGo` }).catch(() => undefined); };
  const jumpTo = (title: string) => {
    setMenuOpen(false);
    setClosed((current) => current.filter((item) => item !== title));
    scroller.current?.scrollTo({ y: Math.max(0, menuTop.current + (sectionTops.current[title] ?? 0) - insets.top - 64), animated: true });
  };
  const menuBottom = insets.bottom + 18 + (items ? 70 : 0);

  return <View style={{ flex: 1, backgroundColor: colors.white }}>
    <ScrollView ref={scroller} keyboardShouldPersistTaps="handled" scrollEventThrottle={32}
      onScroll={(event) => { const past = event.nativeEvent.contentOffset.y > 170; if (past !== scrolled) setScrolled(past); }} contentContainerStyle={{ paddingBottom: insets.bottom + 110 + (items ? 70 : 0) }}>
      <View style={{ height: 220 + insets.top, backgroundColor: colors.meadow }}>
        <Image source={restaurant.photo} contentFit="cover" transition={200} style={{ flex: 1 }} />
        <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0.35)', 'rgba(0,0,0,0)']} locations={[0, 0.5]} style={{ position: 'absolute', inset: 0 }} />
      </View>

      <View style={{ marginTop: -56, marginHorizontal: 16, padding: 18, gap: 8, alignItems: 'center', borderRadius: 22, borderCurve: 'continuous', backgroundColor: colors.white, boxShadow: '0 4px 20px rgba(0,0,0,0.12)' }}>
        {restaurant.pureVeg ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <Icon name="leaf" size={13} color={colors.ok} />
          <Text style={{ fontFamily: fonts.bold, fontSize: 12, color: colors.ok }}>Pure veg</Text>
        </View> : null}
        <Heading size={24} style={{ textAlign: 'center' }}>{restaurant.name}</Heading>
        <AppText style={{ color: colors.fern, fontSize: 14, textAlign: 'center' }}>{restaurant.cuisine}</AppText>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: colors.ok, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 }}>
            <Text style={{ fontFamily: fonts.bold, fontSize: 13, color: colors.white }}>{restaurant.rating.toFixed(1)}</Text>
            <Icon name="star" size={11} color={colors.white} filled />
          </View>
          <AppText style={{ fontSize: 12, color: colors.fern, textDecorationLine: 'underline' }}>{restaurant.ratings} ratings</AppText>
        </View>
        <View style={{ alignSelf: 'stretch', height: 1, backgroundColor: colors.stone, marginVertical: 4 }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
          <Icon name="clock" size={14} color={colors.ok} />
          <AppText style={{ fontFamily: fonts.semibold, fontSize: 13 }}>{from}–{to} min</AppText>
          <AppText style={{ fontSize: 13, color: colors.fern }}>· {restaurant.distanceKm} km · {restaurant.area}</AppText>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: state.open ? colors.ok : colors.fern }} />
          <AppText style={{ fontFamily: fonts.semibold, fontSize: 13, color: state.open ? colors.ok : colors.fern }}>{state.label}</AppText>
          <AppText style={{ fontSize: 13, color: colors.fern }}>· {money(restaurant.costForTwo)} for two</AppText>
        </View>
      </View>

      <View style={{ paddingHorizontal: 20, paddingTop: 18, gap: 14 }}>
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center', paddingHorizontal: 14, paddingVertical: 11, borderRadius: 14, borderCurve: 'continuous', backgroundColor: colors.meadow }}>
          <Icon name="info" size={17} color={colors.pine} />
          <AppText style={{ flex: 1, fontSize: 13, lineHeight: 19, color: colors.pine }}>Ordering food in the app is coming soon.</AppText>
        </View>

        {searching ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 46, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, borderColor: colors.stone }}>
          <Icon name="search" size={18} color={colors.pine} />
          <TextInput autoFocus value={query} onChangeText={setQuery} placeholder={`Search in ${restaurant.name}`} placeholderTextColor={colors.fern} autoCorrect={false}
            accessibilityLabel="Search the menu" style={{ flex: 1, fontFamily: fonts.medium, fontSize: 14, color: colors.ink, paddingVertical: 0 }} />
          <Pressable accessibilityRole="button" accessibilityLabel="Close menu search" onPress={() => { setSearching(false); setQuery(''); }} hitSlop={10}>
            <Icon name="close" size={17} color={colors.fern} />
          </Pressable>
        </View> : null}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
          {dishFilters.map((item) => {
            const on = filter === item.id;
            return <Pressable key={item.id} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => setFilter(on ? null : item.id)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: on ? colors.pine : colors.stone, backgroundColor: on ? colors.meadow : colors.white }}>
              {item.id === 'bestseller' ? <Icon name="star" size={12} color={colors.save} filled /> : <FoodMark veg={item.id === 'veg'} />}
              <Text style={{ fontFamily: on ? fonts.bold : fonts.medium, fontSize: 13, color: on ? colors.pine : colors.ink }}>{item.label}</Text>
              {on ? <Icon name="close" size={12} color={colors.pine} /> : null}
            </Pressable>;
          })}
        </ScrollView>
      </View>

      <View onLayout={(event) => { menuTop.current = event.nativeEvent.layout.y; }} style={{ paddingHorizontal: 20, paddingTop: 8 }}>
        {sections.length ? sections.map((section) => {
          const open = !closed.includes(section.title);
          return <View key={section.title} onLayout={(event) => { sectionTops.current[section.title] = event.nativeEvent.layout.y; }}
            style={{ borderBottomWidth: 8, borderColor: colors.canvas, marginHorizontal: -20, paddingHorizontal: 20 }}>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setClosed((current) => open ? [...current, section.title] : current.filter((item) => item !== section.title))}
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 18, paddingBottom: open ? 0 : 18 }}>
              <Heading size={19}>{section.title} <Text style={{ fontFamily: fonts.medium, fontSize: 15, color: colors.fern }}>({section.dishes.length})</Text></Heading>
              <View style={{ transform: [{ rotate: open ? '-90deg' : '90deg' }] }}><Icon name="chevron" size={18} color={colors.ink} /></View>
            </Pressable>
            {open ? section.dishes.map((dish, index) => <DishRow key={dish.name} dish={dish} last={index === section.dishes.length - 1} count={cart[dish.name] ?? 0}
              onChange={(count) => setCart((current) => ({ ...current, [dish.name]: Math.max(0, count) }))} />) : null}
          </View>;
        }) : <View style={{ alignItems: 'center', gap: 6, paddingVertical: 30 }}>
          <Icon name="search" size={24} color={colors.fern} />
          <AppText style={{ fontFamily: fonts.semibold }}>No dishes match</AppText>
          <AppText style={{ fontSize: 13, color: colors.fern }}>Try another word or clear the filters.</AppText>
        </View>}
      </View>
    </ScrollView>

    {scrolled ? <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top + 64, backgroundColor: colors.white, boxShadow: '0 2px 10px rgba(0,0,0,0.08)' }}>
      <View style={{ position: 'absolute', left: 72, right: 120, top: insets.top + 10, height: 44, justifyContent: 'center' }}>
        <AppText numberOfLines={1} style={{ fontFamily: fonts.bold, fontSize: 16 }}>{restaurant.name}</AppText>
      </View>
    </View> : null}
    <View style={{ position: 'absolute', top: insets.top + 10, left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between' }}>
      <IconButton name="back" label="Back" light onPress={back} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <IconButton name="search" label="Search the menu" light onPress={() => setSearching(true)} />
        <IconButton name="share" label={`Share ${restaurant.name}`} light onPress={share} />
      </View>
    </View>

    {menuOpen ? null : <Pressable accessibilityRole="button" accessibilityLabel="Menu sections" onPress={() => setMenuOpen(true)}
      style={({ pressed }) => ({ position: 'absolute', right: 20, bottom: menuBottom, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 18, height: 48, borderRadius: 24,
        backgroundColor: colors.pine, boxShadow: '0 6px 18px rgba(0,0,0,0.25)', opacity: pressed ? 0.85 : 1 })}>
      <Icon name="menu" size={18} color={colors.white} />
      <Text style={{ fontFamily: fonts.bold, fontSize: 14, color: colors.white }}>Menu</Text>
    </Pressable>}

    {items ? <View accessibilityRole="summary" style={{ position: 'absolute', left: 16, right: 16, bottom: insets.bottom + 12, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, height: 58, borderRadius: 16, borderCurve: 'continuous', backgroundColor: colors.ok, boxShadow: '0 6px 18px rgba(0,0,0,0.2)' }}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: fonts.bold, fontSize: 15, color: colors.white }}>{items} {items === 1 ? 'item' : 'items'} · {money(total)}</Text>
        <Text style={{ fontFamily: fonts.medium, fontSize: 12, color: 'rgba(255,255,255,0.85)' }}>Ordering in the app is coming soon</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Clear the items" onPress={() => setCart({})} hitSlop={8}>
        <Text style={{ fontFamily: fonts.bold, fontSize: 13, color: colors.white, textDecorationLine: 'underline' }}>Clear</Text>
      </Pressable>
    </View> : null}

    <Modal visible={menuOpen} transparent animationType="fade" onRequestClose={() => setMenuOpen(false)}>
      <View style={{ flex: 1, alignItems: 'center' }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close the menu" onPress={() => setMenuOpen(false)} style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.45)' }} />
        <View pointerEvents="box-none" style={{ flex: 1, width: '100%', maxWidth: process.env.EXPO_OS === 'web' ? 480 : undefined }}>
          <View style={{ position: 'absolute', right: 20, bottom: menuBottom, width: 260, gap: 12, alignItems: 'flex-end' }}>
            <View style={{ alignSelf: 'stretch', paddingVertical: 10, borderRadius: 18, borderCurve: 'continuous', backgroundColor: colors.pine }}>
              {restaurant.menu.map((section) => <Pressable key={section.title} accessibilityRole="button" onPress={() => jumpTo(section.title)}
                style={({ pressed }) => ({ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 12, backgroundColor: pressed ? 'rgba(255,255,255,0.08)' : 'transparent' })}>
                <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: colors.white }}>{section.title}</Text>
                <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: 'rgba(255,255,255,0.7)' }}>{section.dishes.length}</Text>
              </Pressable>)}
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Close the menu" onPress={() => setMenuOpen(false)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 18, height: 48, borderRadius: 24, backgroundColor: colors.white }}>
              <Icon name="close" size={18} color={colors.pine} />
              <Text style={{ fontFamily: fonts.bold, fontSize: 14, color: colors.pine }}>Close</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  </View>;
}
