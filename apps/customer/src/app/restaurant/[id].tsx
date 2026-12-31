import { ScrollView, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/icon';
import { AppText, EmptyState, Heading, IconButton, Page } from '@/components/ui';
import { money } from '@/data/stays';
import { openState, restaurantById, type Dish } from '@/data/restaurants';
import { colors, fonts } from '@/theme';

// The Indian food mark: a green square for vegetarian, red for non-vegetarian.
function FoodMark({ veg }: { veg: boolean }) {
  const tone = veg ? colors.ok : colors.error;
  return <View accessibilityLabel={veg ? 'Vegetarian' : 'Non-vegetarian'}
    style={{ width: 14, height: 14, borderWidth: 1.5, borderColor: tone, borderRadius: 3, alignItems: 'center', justifyContent: 'center' }}>
    <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: tone }} />
  </View>;
}

function DishRow({ dish }: { dish: Dish }) {
  return <View style={{ paddingVertical: 14, gap: 5, borderBottomWidth: 1, borderColor: colors.stone }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <FoodMark veg={dish.veg} />
      {dish.bestseller ? <Text style={{ fontFamily: fonts.bold, fontSize: 11, color: colors.save, backgroundColor: colors.softSave, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5, overflow: 'hidden' }}>Bestseller</Text> : null}
    </View>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 16 }}>
      <AppText style={{ flex: 1, fontFamily: fonts.semibold, fontSize: 15, lineHeight: 21 }}>{dish.name}</AppText>
      <AppText style={{ fontFamily: fonts.bold, fontSize: 15, fontVariant: ['tabular-nums'] }}>{money(dish.price)}</AppText>
    </View>
    <AppText style={{ color: colors.fern, fontSize: 13, lineHeight: 19 }}>{dish.description}</AppText>
  </View>;
}

export default function RestaurantScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const restaurant = restaurantById(id);
  const back = () => router.canGoBack() ? router.back() : router.replace('/food');
  if (!restaurant) return <Page style={{ paddingTop: insets.top + 24 }}>
    <EmptyState icon="utensils" title="Restaurant not found" body="This kitchen isn’t on VagaGo right now." action="See all restaurants" onAction={back} />
  </Page>;
  const state = openState(restaurant);
  const [from, to] = restaurant.prepMinutes;

  return <View style={{ flex: 1, backgroundColor: colors.white }}>
    <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
      <View style={{ height: 260 + insets.top, backgroundColor: colors.meadow }}>
        <Image source={restaurant.photo} contentFit="cover" transition={200} style={{ flex: 1 }} />
      </View>
      <View style={{ marginTop: -24, borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: colors.white, paddingHorizontal: 20, paddingTop: 22, gap: 18 }}>
        <View style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
            <Heading size={24} style={{ flex: 1 }}>{restaurant.name}</Heading>
            <View style={{ alignItems: 'center', backgroundColor: colors.ok, borderRadius: 10, paddingHorizontal: 9, paddingVertical: 5 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                <Text style={{ fontFamily: fonts.bold, fontSize: 14, color: colors.white }}>{restaurant.rating.toFixed(1)}</Text>
                <Icon name="star" size={12} color={colors.white} filled />
              </View>
            </View>
          </View>
          <AppText style={{ color: colors.fern, fontSize: 14 }}>{restaurant.cuisine} · {restaurant.area}</AppText>
          <AppText style={{ color: colors.fern, fontSize: 12 }}>{restaurant.ratings} ratings</AppText>
        </View>

        <View style={{ flexDirection: 'row', borderRadius: 16, borderCurve: 'continuous', borderWidth: 1, borderColor: colors.stone }}>
          {[
            { icon: 'clock' as const, title: `${from}–${to} min`, line: 'To your stay' },
            { icon: 'cash' as const, title: money(restaurant.costForTwo), line: 'For two' },
            { icon: (restaurant.pureVeg ? 'leaf' : 'utensils') as 'leaf' | 'utensils', title: state.open ? 'Open' : 'Closed', line: state.label },
          ].map((item, index) => <View key={item.line} style={{ flex: 1, alignItems: 'center', paddingVertical: 12, gap: 3, borderLeftWidth: index ? 1 : 0, borderColor: colors.stone }}>
            <Icon name={item.icon} size={18} color={colors.pine} />
            <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }}>{item.title}</AppText>
            <AppText numberOfLines={1} style={{ color: colors.fern, fontSize: 11 }}>{item.line}</AppText>
          </View>)}
        </View>

        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center', padding: 14, borderRadius: 16, borderCurve: 'continuous', backgroundColor: colors.meadow }}>
          <Icon name="info" size={18} color={colors.pine} />
          <AppText style={{ flex: 1, fontSize: 13, lineHeight: 19, color: colors.pine }}>Ordering food in the app is coming soon.</AppText>
        </View>

        {restaurant.menu.map((section) => <View key={section.title}>
          <Heading size={19}>{section.title}</Heading>
          {section.dishes.map((dish) => <DishRow key={dish.name} dish={dish} />)}
        </View>)}
      </View>
    </ScrollView>
    <View style={{ position: 'absolute', top: insets.top + 10, left: 16 }}>
      <IconButton name="back" label="Back" light onPress={back} />
    </View>
  </View>;
}
