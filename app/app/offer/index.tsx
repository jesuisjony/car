import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCurrentUser } from '../../src/lib/user';
import { useDriverStats, useDriverUpcoming } from '../../src/lib/driver';

export default function OfferDashboardScreen(): JSX.Element {
  const insets = useSafeAreaInsets();
  const { data: userData } = useCurrentUser();
  const { data: statsData } = useDriverStats();
  const { data: upcomingData } = useDriverUpcoming();

  const user = userData?.user;
  const stats = statsData?.stats;
  const upcomingTrips = upcomingData?.items ?? [];

  return (
    <ScrollView
      className="flex-1 bg-cream-50"
      contentContainerStyle={{
        paddingTop: insets.top + 24,
        paddingBottom: Math.max(insets.bottom, 16) + 32,
        paddingHorizontal: 24,
        gap: 24,
      }}
    >
      <View className="flex-row items-center justify-between">
        <Text
          className="text-2xl font-black text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        >
          {user?.name?.split(' ')[0] ?? 'Conductor'}
        </Text>
        <View className="flex size-10 items-center justify-center rounded-full border-2 border-primary-600 bg-primary-100">
          <Text
            className="text-sm font-black text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            {user?.initials ?? '—'}
          </Text>
        </View>
      </View>

      <View className="relative rounded-3xl bg-primary-600 p-5">
        <Text className="text-xs font-semibold uppercase tracking-wide text-white/80">
          GANASTE ESTA SEMANA
        </Text>
        <Text
          className="mt-2 text-3xl font-bold text-white"
          style={{ fontFamily: 'PlusJakartaSans-Black' }}
        >
          ARS {stats?.weeklyEarnings.toLocaleString('es-AR') ?? '0'}
        </Text>
        <Text className="mt-1 text-sm text-white/70">
          +{stats?.weeklyChangePercent ?? 0}% vs. semana pasada
        </Text>
      </View>

      <View className="flex-row" style={{ gap: 12 }}>
        <View className="flex-1 rounded-2xl border border-warm-200 bg-white p-4">
          <Text
            className="text-2xl font-black text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            {stats?.weeklyTrips ?? 0}
          </Text>
          <Text
            className="mt-1 text-sm text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-Regular' }}
          >
            Viajes esta semana
          </Text>
        </View>
        <View className="flex-1 rounded-2xl border border-warm-200 bg-white p-4">
          <Text
            className="text-2xl font-black text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            {stats?.co2SavedKg ?? 0} kg
          </Text>
          <Text
            className="mt-1 text-sm text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-Regular' }}
          >
            CO₂ evitado
          </Text>
        </View>
      </View>

      <View style={{ gap: 8 }}>
        <Text
          className="text-xl font-black text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        >
          Próximo viaje
        </Text>
        {upcomingTrips.map((trip) => (
          <View
            key={trip.id}
            className="rounded-2xl border border-warm-200 bg-white p-4"
            style={{ gap: 8 }}
          >
            <Text
              className="text-base font-extrabold text-primary-600"
              style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
            >
              {trip.origin} → {trip.destination}
            </Text>
            <Text
              className="text-sm text-warm-600"
              style={{ fontFamily: 'PlusJakartaSans-Regular' }}
            >
              {trip.date} · {trip.departureTime} · {trip.availableSeats} asientos disponibles
            </Text>
          </View>
        ))}
        {upcomingTrips.length === 0 ? (
          <Text className="text-sm text-warm-500" style={{ fontFamily: 'PlusJakartaSans-Regular' }}>
            No tenés viajes programados.
          </Text>
        ) : null}
      </View>
    </ScrollView>
  );
}
