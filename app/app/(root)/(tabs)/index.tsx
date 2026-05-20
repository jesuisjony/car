import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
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

import { useAuthSession } from '../../../src/lib/auth';
import {
  isIdentityVerified,
  triggerDiditIdentityVerification,
} from '../../../src/lib/identityVerification';
import { useTripsHistory, useTripsUpcoming } from '../../../src/lib/trips';
import { useCurrentUser } from '../../../src/lib/user';
import { getDiditKycStatus } from '../../../src/lib/verification';
import { VerificationPromptBanner } from '../../../src/components/request/PaperRequestFlow';
import { useFlowProgressStore } from '../../../src/store/flowProgress';

export default function HomeTab(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState('search');
  const [isStartingVerification, setIsStartingVerification] = useState(false);
  const { isAuthenticated, user: sessionUser } = useAuthSession();
  const { data: userData } = useCurrentUser({ enabled: isAuthenticated });
  const { data: upcomingData } = useTripsUpcoming({ enabled: isAuthenticated });
  const { data: historyData } = useTripsHistory({ enabled: isAuthenticated });
  const incompleteDiditUserIds = useFlowProgressStore((state) => state.incompleteDiditUserIds);
  const sessionUserId = sessionUser?.id ?? null;
  const sessionVerificationStatus = sessionUser?.verificationStatus ?? null;
  const diditStatusQuery = useQuery({
    queryKey: ['verification', 'kyc-status', sessionUserId],
    queryFn: () => getDiditKycStatus(sessionUserId ?? ''),
    enabled: Boolean(sessionUserId),
  });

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
    historyData?.items.slice(0, 2).map((trip) => ({
      id: trip.id,
      from: trip.origin,
      to: trip.destination,
      subtitle: `${trip.date} · ${trip.departureTime}`,
      price: `${trip.currency} ${trip.price.toLocaleString('es-AR')}`,
    })) ?? [];
  const diditStatus = diditStatusQuery.data?.localStatus ?? null;
  const diditIncomplete =
    Boolean(sessionUserId && incompleteDiditUserIds.includes(sessionUserId)) ||
    diditStatus === 'abandoned';
  const shouldVerifyIdentity =
    isAuthenticated &&
    Boolean(sessionUserId) &&
    !isIdentityVerified(sessionVerificationStatus) &&
    diditStatus !== 'dni_verified' &&
    diditStatus !== 'in_review';

  const handleVerificationPress = async (): Promise<void> => {
    if (!sessionUserId || isStartingVerification) {
      return;
    }

    setIsStartingVerification(true);
    try {
      await triggerDiditIdentityVerification(sessionUserId);
      await diditStatusQuery.refetch();
    } finally {
      setIsStartingVerification(false);
    }
  };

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

        {shouldVerifyIdentity ? (
          <VerificationPromptBanner
            title={diditIncomplete ? 'Termina tu verificación' : 'Verifica tu identidad'}
            description={
              diditIncomplete
                ? 'Te faltaron unos pasos por completar para que te verifiquemos'
                : 'Sube tus documentos, de esta forma hacemos que los viajes sean seguros'
            }
            onPress={() => {
              void handleVerificationPress();
            }}
          />
        ) : null}

        {recentRoutes.length > 0 ? <RecentRoutesCard routes={recentRoutes} /> : null}

        {upcomingTrips.length > 0 ? <UpcomingTripCard trips={upcomingTrips} /> : null}
      </View>
    </ScrollView>
  );
}
