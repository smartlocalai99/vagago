import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Icon } from '@/components/icon';
import { Reveal } from '@/components/motion';
import { AppText, Button, Heading, Page } from '@/components/ui';
import { formatKm, nearbyAttractions, useAttractions } from '@/data/attractions';
import { money } from '@/data/stays';
import { pickupPoint, rideFare, vehicles, type RideMode, type Vehicle } from '@/data/rides';
import { colors, fonts } from '@/theme';

const pagePadding = 20;

function Where({ query, onQuery, onClear }: { query: string; onQuery: (text: string) => void; onClear: () => void }) {
  return <View style={{ borderRadius: 18, borderCurve: 'continuous', backgroundColor: colors.white, boxShadow: '0 2px 14px rgba(0,0,0,0.09)', paddingHorizontal: 14 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, height: 52 }}>
      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.ok }} />
      <AppText style={{ flex: 1, fontFamily: fonts.semibold, fontSize: 15 }}>Your stay in Vagamon</AppText>
    </View>
    <View style={{ position: 'absolute', left: 18.5, top: 34, height: 36, width: 1, backgroundColor: colors.stone }} />
    <View style={{ height: 1, backgroundColor: colors.stone, marginLeft: 22 }} />
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, height: 52 }}>
      <View style={{ width: 10, height: 10, backgroundColor: colors.action }} />
      <TextInput value={query} onChangeText={onQuery} placeholder="Where to?" placeholderTextColor={colors.fern} autoCorrect={false}
        accessibilityLabel="Where to?" returnKeyType="search"
        style={{ flex: 1, fontFamily: fonts.semibold, fontSize: 15, color: colors.ink, paddingVertical: 0 }} />
      {query ? <Pressable accessibilityRole="button" accessibilityLabel="Clear destination" onPress={onClear} hitSlop={10}>
        <Icon name="close" size={18} color={colors.fern} />
      </Pressable> : <Icon name="search" size={19} color={colors.fern} />}
    </View>
  </View>;
}

function ModeSwitch({ mode, onChange }: { mode: RideMode; onChange: (mode: RideMode) => void }) {
  return <View style={{ flexDirection: 'row', padding: 4, borderRadius: 14, backgroundColor: colors.canvas }}>
    {([['ride', 'Book a ride'], ['rent', 'Rent for the day']] as const).map(([value, label]) => {
      const active = mode === value;
      return <Pressable key={value} accessibilityRole="tab" accessibilityState={{ selected: active }} onPress={() => onChange(value)}
        style={{ flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 11, backgroundColor: active ? colors.white : 'transparent', boxShadow: active ? '0 1px 4px rgba(0,0,0,0.1)' : undefined }}>
        <Text style={{ fontFamily: active ? fonts.bold : fonts.medium, fontSize: 13, color: active ? colors.pine : colors.fern }}>{label}</Text>
      </Pressable>;
    })}
  </View>;
}

function VehicleRow({ vehicle, km, selected, onPress }: { vehicle: Vehicle; km: number | null; selected: boolean; onPress: () => void }) {
  const price = vehicle.mode === 'rent' ? money(vehicle.perDay) : km === null ? `From ${money(vehicle.baseFare)}` : money(rideFare(vehicle, km));
  const note = vehicle.mode === 'rent' ? 'per day' : `${vehicle.etaMinutes} min away`;
  return <Pressable accessibilityRole="radio" accessibilityState={{ checked: selected }} accessibilityLabel={`${vehicle.name}, ${vehicle.seats} seats, ${price} ${note}`} onPress={onPress}
    style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 16, borderCurve: 'continuous',
      borderWidth: selected ? 2 : 1, borderColor: selected ? colors.pine : colors.stone, backgroundColor: selected ? colors.meadow : colors.white, opacity: pressed ? 0.8 : 1 })}>
    <View style={{ width: 52, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: selected ? colors.white : colors.canvas }}>
      <Icon name={vehicle.icon} size={28} color={colors.pine} />
    </View>
    <View style={{ flex: 1, gap: 2 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <AppText style={{ fontFamily: fonts.bold, fontSize: 15 }}>{vehicle.name}</AppText>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
          <Icon name="user" size={12} color={colors.fern} />
          <AppText style={{ fontSize: 12, color: colors.fern }}>{vehicle.seats}</AppText>
        </View>
      </View>
      <AppText numberOfLines={1} style={{ fontSize: 12, color: colors.fern }}>{vehicle.line}</AppText>
    </View>
    <View style={{ alignItems: 'flex-end', gap: 2 }}>
      <AppText style={{ fontFamily: fonts.bold, fontSize: 15, fontVariant: ['tabular-nums'] }}>{price}</AppText>
      <AppText style={{ fontSize: 11, color: colors.fern }}>{note}</AppText>
    </View>
  </Pressable>;
}

export default function Rides() {
  const places = useAttractions();
  const [mode, setMode] = useState<RideMode>('ride');
  const [query, setQuery] = useState('');
  const [placeId, setPlaceId] = useState<string | null>(null);
  const [picked, setPicked] = useState<Record<RideMode, string>>({ ride: 'auto', rent: 'scooter' });
  const [requested, setRequested] = useState(false);
  const nearby = useMemo(() => nearbyAttractions(pickupPoint, places), [places]);
  const place = nearby.find((item) => item.id === placeId) ?? null;
  const matches = query.trim() && !place ? nearby.filter((item) => item.name.toLowerCase().includes(query.trim().toLowerCase())) : [];
  const list = vehicles.filter((vehicle) => vehicle.mode === mode);
  const chosen = list.find((vehicle) => vehicle.id === picked[mode]) ?? list[0];

  const pickPlace = (id: string, name: string) => { setPlaceId(id); setQuery(name); setRequested(false); };
  const clear = () => { setPlaceId(null); setQuery(''); setRequested(false); };

  return <Page tabs style={{ gap: 20 }}>
    <Reveal style={{ gap: 14 }}>
      <Where query={query} onQuery={(text) => { setQuery(text); setPlaceId(null); setRequested(false); }} onClear={clear} />
      {matches.length ? <View style={{ borderRadius: 16, borderWidth: 1, borderColor: colors.stone, overflow: 'hidden' }}>
        {matches.slice(0, 5).map((item, index) => <Pressable key={item.id} accessibilityRole="button" onPress={() => pickPlace(item.id, item.name)}
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderTopWidth: index ? 1 : 0, borderColor: colors.stone, backgroundColor: pressed ? colors.canvas : colors.white })}>
          <Icon name="pin" size={18} color={colors.fern} />
          <View style={{ flex: 1 }}>
            <AppText style={{ fontFamily: fonts.semibold, fontSize: 14 }}>{item.name}</AppText>
            <AppText style={{ fontSize: 12, color: colors.fern }}>{item.kind} · {formatKm(item.roadKm)}</AppText>
          </View>
        </Pressable>)}
      </View> : null}
    </Reveal>

    {mode === 'ride' && !place ? <Reveal delay={60} style={{ gap: 10 }}>
      <Heading size={17}>Popular places</Heading>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -pagePadding }} contentContainerStyle={{ paddingHorizontal: pagePadding, gap: 8 }}>
        {nearby.map((item) => <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={`Ride to ${item.name}, ${formatKm(item.roadKm)}`} onPress={() => pickPlace(item.id, item.name)}
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 20, borderWidth: 1, borderColor: colors.stone, opacity: pressed ? 0.7 : 1 })}>
          <Icon name="pin" size={14} color={colors.pine} />
          <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: colors.ink }}>{item.name}</Text>
          <Text style={{ fontFamily: fonts.medium, fontSize: 12, color: colors.fern }}>{formatKm(item.roadKm)}</Text>
        </Pressable>)}
      </ScrollView>
    </Reveal> : null}

    <Reveal delay={120} style={{ gap: 12 }}>
      <ModeSwitch mode={mode} onChange={(next) => { setMode(next); setRequested(false); }} />
      {place && mode === 'ride' ? <AppText style={{ fontSize: 13, color: colors.fern }}>About {formatKm(place.roadKm)} to {place.name}</AppText> : null}
      <View accessibilityRole="radiogroup" style={{ gap: 10 }}>
        {list.map((vehicle) => <VehicleRow key={vehicle.id} vehicle={vehicle} km={place?.roadKm ?? null} selected={vehicle.id === chosen.id}
          onPress={() => { setPicked((current) => ({ ...current, [mode]: vehicle.id })); setRequested(false); }} />)}
      </View>
    </Reveal>

    <View style={{ gap: 10 }}>
      <Button label={mode === 'rent' ? `Rent ${chosen.name.toLowerCase()}` : `Book ${chosen.name.toLowerCase()}`} onPress={() => setRequested(true)} />
      {requested ? <View accessibilityRole="alert" style={{ flexDirection: 'row', gap: 10, alignItems: 'center', padding: 14, borderRadius: 14, backgroundColor: colors.meadow }}>
        <Icon name="info" size={18} color={colors.pine} />
        <AppText style={{ flex: 1, fontSize: 13, lineHeight: 19, color: colors.pine }}>Booking rides in the app is coming soon. We’re adding ride partners in Vagamon.</AppText>
      </View> : <AppText style={{ textAlign: 'center', fontSize: 11, color: colors.fern }}>Fares are estimates. Hill roads can change the final fare.</AppText>}
    </View>
  </Page>;
}
