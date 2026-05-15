import { useRouter } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  RecentRoutesCard,
  SearchCard,
  SegmentedControl,
  UpcomingTripCard,
  UserGreeting,
} from '@car/ui';

import { useCurrentUser } from '../../../src/lib/user';
import { useTripsUpcoming } from '../../../src/lib/trips';
import { useState } from 'react';

export default function HomeTab(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState('search');
  const { data: userData } = useCurrentUser();
  const { data: upcomingData } = useTripsUpcoming();

  const user = userData?.user;
  const upcomingTrips =
    upcomingData?.items.map((trip) => ({
      id: trip.id,
      title: `Viaje a ${trip.destination}`,
      subtitle: `${trip.date} · ${trip.departureTime}`,
      detail: `${trip.driverName ?? 'Conductor'} · ${trip.origin} → ${trip.destination}`,
      price: `${trip.currency} ${trip.price.toLocaleString('es-AR')}`,
      status: trip.status === 'upcoming' ? 'CONFIRMADO' : trip.status.toUpperCase(),
      statusVariant: 'success' as const,
    })) ?? [];

  const recentRoutes =
    upcomingData?.items.slice(0, 2).map((trip) => ({
      id: trip.id,
      from: trip.origin,
      to: trip.destination,
      subtitle: `${trip.date} · ${trip.departureTime}`,
      price: `${trip.currency} ${trip.price.toLocaleString('es-AR')}`,
    })) ?? [];

  return (
    <ScrollView
      testID="home-screen"
      className="flex-1 bg-cream-50"
      contentContainerStyle={{
        paddingTop: insets.top + 24,
        paddingBottom: Math.max(insets.bottom, 16) + 32,
      }}
    >
      <View className="gap-section px-screen">
        <UserGreeting
          initials={user?.initials ?? '—'}
          greeting="Buen día,"
          name={user?.name?.split(' ')[0] ?? 'Viajero'}
          status="online"
        />

        <SegmentedControl
          options={[
            { label: 'Buscar', value: 'search' },
            { label: 'Ofrecer', value: 'offer' },
          ]}
          value={mode}
          onChange={(value) => {
            setMode(value);
            if (value === 'offer') {
              router.push('/offer');
            }
          }}
        />

        <SearchCard
          origin={recentRoutes[0]?.from ?? 'Origen'}
          destination={recentRoutes[0]?.to ?? 'Destino'}
        />

        <RecentRoutesCard routes={recentRoutes} />

        {upcomingTrips.length > 0 ? <UpcomingTripCard trips={upcomingTrips} /> : null}
      </View>
    </ScrollView>
  );
}
