import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuthSession } from '../../lib/auth';
import {
  isIdentityInReview,
  isIdentityVerified,
  resumeDiditIdentityVerification,
  triggerDiditIdentityVerification,
} from '../../lib/identityVerification';
import { useTripsHistory, useTripsUpcoming } from '../../lib/trips';
import { getFirstName, useCurrentUser } from '../../lib/user';
import { getDiditKycStatus } from '../../lib/verification';
import { useCarBooleanFeatureFlag } from '../../lib/analytics';
import { useFlowProgressStore } from '../../store/flowProgress';
import { useRequestFormStore } from '../../store/requestForm';
import { TopGlassScrollOverlay, topGlassScrollPaddingTop } from '../GlassChrome';
import {
  RequestBottomNav,
  RequestBottomSheet,
  RequestHomeContent,
  VerificationPromptBanner,
  requestColors,
} from './PaperRequestFlow';
import { CalendarSheet, DestinationSheet, OriginSheet } from './RequestSheets';

const DEFAULT_ORIGIN = 'Buenos Aires';

type RequestHomeScreenProps = {
  showBottomNav?: boolean;
  testID?: string;
};

export function RequestHomeScreen({
  showBottomNav = true,
  testID,
}: RequestHomeScreenProps): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isAuthenticated, isPending, user: sessionUser } = useAuthSession();
  const { data: userData } = useCurrentUser({ enabled: isAuthenticated });
  const { data: upcomingData } = useTripsUpcoming({ enabled: isAuthenticated });
  const { data: historyData } = useTripsHistory({ enabled: isAuthenticated });
  const incompleteDiditUserIds = useFlowProgressStore((state) => state.incompleteDiditUserIds);
  const { origin, destination, date, setResultsMode, setOrigin, setDestination, setDate } =
    useRequestFormStore();
  const busTicketsEnabled = useCarBooleanFeatureFlag('enableBusTicketsFlow');

  const [activeSheet, setActiveSheet] = useState<'origin' | 'destination' | 'date' | null>(null);
  const [shouldContinueAfterDate, setShouldContinueAfterDate] = useState(false);
  const [isStartingVerification, setIsStartingVerification] = useState(false);
  const sessionUserId = sessionUser?.id ?? null;
  const sessionVerificationStatus = sessionUser?.verificationStatus ?? null;
  const diditStatusQuery = useQuery({
    queryKey: ['verification', 'kyc-status', sessionUserId],
    queryFn: () => getDiditKycStatus(sessionUserId ?? ''),
    enabled: Boolean(sessionUserId),
  });

  useEffect(() => {
    if (!origin) {
      setOrigin(DEFAULT_ORIGIN);
    }
  }, [origin, setOrigin]);

  const user = userData?.user;
  const accountVerificationStatus = sessionVerificationStatus;
  const greetingName =
    getFirstName(user?.name) ??
    getFirstName(sessionUser?.fullName) ??
    getFirstName(sessionUser?.name);
  const diditStatus = diditStatusQuery.data?.localStatus ?? null;
  const identityPendingReview =
    isIdentityInReview(accountVerificationStatus) || isIdentityInReview(diditStatus);
  const diditIncomplete =
    Boolean(sessionUserId && incompleteDiditUserIds.includes(sessionUserId)) ||
    diditStatus === 'abandoned';
  const shouldVerifyIdentity =
    isAuthenticated &&
    Boolean(sessionUserId) &&
    !identityPendingReview &&
    !isIdentityVerified(accountVerificationStatus) &&
    diditStatus !== 'dni_verified' &&
    !isIdentityVerified(diditStatus);

  const recentRoutes =
    historyData?.items.slice(0, 2).map((trip) => ({
      id: trip.id,
      from: trip.origin,
      to: trip.destination,
      subtitle: `${trip.date} · ${trip.departureTime}`,
      price: `${trip.currency} ${trip.price.toLocaleString('es-AR')}`,
    })) ?? [];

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

  const handleCloseSheet = (): void => {
    setActiveSheet(null);
    setShouldContinueAfterDate(false);
  };

  const handleDestinationSelect = (value: string): void => {
    setDestination(value);

    if ((origin || DEFAULT_ORIGIN).trim().length > 0) {
      setShouldContinueAfterDate(true);
      setActiveSheet('date');
      return;
    }

    handleCloseSheet();
  };

  const handleSearchPress = (): void => {
    if (destination.trim().length === 0) {
      setActiveSheet('destination');
      return;
    }

    setShouldContinueAfterDate(true);
    setActiveSheet('date');
  };

  const handleVerificationPress = async (): Promise<void> => {
    if (!isAuthenticated || !sessionUserId) {
      router.push('/(auth)/sign-up');
      return;
    }

    if (isStartingVerification) {
      return;
    }

    setIsStartingVerification(true);
    try {
      const resumeUrl = diditStatusQuery.data?.verificationUrl;
      if (resumeUrl) {
        await resumeDiditIdentityVerification(resumeUrl);
      } else {
        await triggerDiditIdentityVerification(sessionUserId);
      }
      await diditStatusQuery.refetch();
    } catch (error) {
      Alert.alert(
        'No pudimos abrir la verificación',
        error instanceof Error ? error.message : 'Intentá de nuevo en unos minutos.',
      );
    } finally {
      setIsStartingVerification(false);
    }
  };

  return (
    <View testID={testID} style={{ flex: 1, backgroundColor: requestColors.app }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingTop: topGlassScrollPaddingTop(insets.top),
          paddingHorizontal: 24,
          gap: 16,
          paddingBottom: showBottomNav
            ? Math.max(insets.bottom, 16) + 112
            : Math.max(insets.bottom, 16) + 32,
        }}
      >
        <RequestHomeContent
          origin={origin || DEFAULT_ORIGIN}
          destination={destination}
          dateLabel={date || 'Hoy'}
          userName={greetingName ?? 'Viajero'}
          userInitials={user?.initials ?? '—'}
          belowSearchContent={
            <View style={styles.belowSearchStack}>
              {busTicketsEnabled ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setResultsMode('bus');
                    router.push('/request/results');
                  }}
                  style={styles.busBanner}
                >
                  <View style={styles.busBannerCopy}>
                    <Text style={styles.busBannerTitle}>Pasajes de bus</Text>
                    <Text style={styles.busBannerDescription}>
                      Comprá rápido. Elegí viaje, butaca y método de pago.
                    </Text>
                  </View>
                  <View style={styles.busBannerPill}>
                    <Text style={styles.busBannerPillText}>Nuevo</Text>
                  </View>
                </Pressable>
              ) : null}

              {!isPending && !isAuthenticated ? (
                <VerificationPromptBanner
                  testID="verification-prompt-sign-up"
                  title="Creá tu cuenta"
                  description="Sube tus documentos, de esta forma hacemos que los viajes sean seguros"
                  disabled={false}
                  onPress={() => router.push('/(auth)/sign-up')}
                />
              ) : shouldVerifyIdentity ? (
                <VerificationPromptBanner
                  disabled={isStartingVerification}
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
              ) : identityPendingReview ? (
                <VerificationPromptBanner
                  iconName="clock"
                  testID="verification-pending-review-banner"
                  title="Verificación en revisión"
                  description="Estamos revisando tus documentos. Te avisamos cuando tu cuenta esté lista para viajar."
                />
              ) : null}
            </View>
          }
          recentRoutes={recentRoutes}
          upcomingTrips={upcomingTrips}
          onOriginPress={() => setActiveSheet('origin')}
          onDestinationPress={() => setActiveSheet('destination')}
          onDatePress={() => setActiveSheet('date')}
          onSearchPress={handleSearchPress}
          onOfferPress={() => router.push('/offer')}
        />
      </ScrollView>

      <TopGlassScrollOverlay />

      {showBottomNav ? <RequestBottomNav /> : null}

      {activeSheet === 'origin' && (
        <RequestBottomSheet title="Ciudad de origen" onClosePress={handleCloseSheet}>
          <OriginSheet
            onSelect={(value) => {
              setOrigin(value);
              setActiveSheet('destination');
            }}
          />
        </RequestBottomSheet>
      )}

      {activeSheet === 'destination' && (
        <RequestBottomSheet title="Ciudad de destino" onClosePress={handleCloseSheet}>
          <DestinationSheet onSelect={handleDestinationSelect} />
        </RequestBottomSheet>
      )}

      {activeSheet === 'date' && (
        <RequestBottomSheet title="Elegí fecha" onClosePress={handleCloseSheet}>
          <CalendarSheet
            initialDate={date ?? undefined}
            onApply={(selectedDate) => {
              const continueToResults = shouldContinueAfterDate;
              setDate(selectedDate);
              setActiveSheet(null);
              setShouldContinueAfterDate(false);

              if (continueToResults) {
                router.push('/request/results');
              }
            }}
          />
        </RequestBottomSheet>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  belowSearchStack: {
    gap: 12,
  },
  busBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 20,
    backgroundColor: requestColors.surface,
  },
  busBannerCopy: {
    flex: 1,
    gap: 4,
  },
  busBannerTitle: {
    color: requestColors.primary,
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '900',
  },
  busBannerDescription: {
    color: requestColors.secondary,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700',
  },
  busBannerPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: requestColors.accent,
  },
  busBannerPillText: {
    color: requestColors.primary,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '900',
  },
});
