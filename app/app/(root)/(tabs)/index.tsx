import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  RecentRoutesCard,
  SearchCard,
  SegmentedControl,
  UpcomingTripCard,
  UserGreeting,
} from '@car/ui';

const recentRoutes = [
  {
    id: '1',
    from: 'Buenos Aires',
    to: 'Santa Fe',
    subtitle: 'Hoy · 2 opciones cerca',
    price: 'ARS 3.200',
  },
  {
    id: '2',
    from: 'Rosario',
    to: 'Paraná',
    subtitle: '',
    price: 'ARS 2.000',
  },
];

const upcomingTrips = [
  {
    id: '1',
    title: 'Viaje a Pinamar',
    subtitle: 'Hoy · 18:45',
    detail: 'Cecilia · Buenos Aires → Pinamar',
    price: 'ARS 2.500',
    status: 'CONFIRMADO',
    statusVariant: 'success' as const,
  },
];

export default function HomeTab(): JSX.Element {
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState('search');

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
        <UserGreeting initials="CG" greeting="Buen día," name="Cecilia" status="online" />

        <SegmentedControl
          options={[
            { label: 'Buscar', value: 'search' },
            { label: 'Ofrecer', value: 'offer' },
          ]}
          value={mode}
          onChange={setMode}
        />

        <SearchCard origin="Buenos Aires" destination="Pinamar" />

        <RecentRoutesCard routes={recentRoutes} />

        <UpcomingTripCard trips={upcomingTrips} />
      </View>
    </ScrollView>
  );
}
