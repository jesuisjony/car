import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, SearchCard, SegmentedControl, UpcomingTripCard, UserGreeting } from '@car/ui';

import { useAuthSession } from '../../lib/auth';
import { useDriverDashboard } from '../../lib/driver';
import {
  resumeDiditIdentityVerification,
  triggerDiditDriverBackgroundCheckVerification,
  triggerDiditDriverLicenseVerification,
} from '../../lib/identityVerification';
import { getDiditKycStatus } from '../../lib/verification';
import { getFirstName, useCurrentUser } from '../../lib/user';
import { useFlowProgressStore } from '../../store/flowProgress';
import { useOfferFormStore } from '../../store/offerForm';
import { TopGlassScrollOverlay, topGlassScrollPaddingTop } from '../GlassChrome';
import {
  RequestBottomNav,
  RequestBottomSheet,
  VerificationPromptBanner,
} from '../request/PaperRequestFlow';
import { CalendarSheet, DestinationSheet, OriginSheet } from '../request/RequestSheets';
import { offerColors } from './PaperOfferFlow';

const DEFAULT_ORIGIN = 'Buenos Aires';

type OfferSheet = 'origin' | 'destination' | 'date' | null;

type OfferHomeScreenProps = {
  showBottomNav?: boolean;
  testID?: string;
  onRequestModePress?: () => void;
};

function formatCurrency(currency: string | undefined, value: number | undefined): string {
  return `${currency ?? 'ARS'} ${(value ?? 0).toLocaleString('es-AR')}`;
}

function formatShortDate(value: Date): string {
  return `${value.getDate().toString().padStart(2, '0')}/${(value.getMonth() + 1)
    .toString()
    .padStart(2, '0')}/${value.getFullYear().toString().slice(-2)}`;
}

function formatHomeDateLabel(value: string): string {
  if (
    !value.trim() ||
    value === formatShortDate(new Date()) ||
    value.toLowerCase().startsWith('hoy')
  ) {
    return 'Hoy';
  }

  return value;
}

export function OfferHomeScreen({
  showBottomNav = true,
  testID,
  onRequestModePress,
}: OfferHomeScreenProps): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user: sessionUser } = useAuthSession();
  const { data: userData } = useCurrentUser();
  const { data: dashboardData, refetch: refetchDriverDashboard } = useDriverDashboard();
  const incompleteDiditUserIds = useFlowProgressStore((state) => state.incompleteDiditUserIds);
  const { origin, destination, date, seats, setOrigin, setDestination, setDate } =
    useOfferFormStore();
  const [activeSheet, setActiveSheet] = useState<OfferSheet>(null);
  const [shouldContinueAfterDate, setShouldContinueAfterDate] = useState(false);
  const [isStartingVerification, setIsStartingVerification] = useState(false);
  const sessionUserId = sessionUser?.id ?? userData?.user?.id ?? '';

  useEffect(() => {
    if (!origin) {
      setOrigin(DEFAULT_ORIGIN);
    }
  }, [origin, setOrigin]);

  const user = userData?.user;
  const greetingName =
    getFirstName(user?.name) ??
    getFirstName(sessionUser?.fullName) ??
    getFirstName(sessionUser?.name);
  const dashboard = dashboardData ?? null;
  const nextAction = dashboard?.profile.nextAction ?? 'create_driver_profile';
  const diditIncomplete = Boolean(sessionUserId && incompleteDiditUserIds.includes(sessionUserId));

  const upcomingTrips = useMemo(
    () =>
      (dashboard?.trips.upcoming ?? []).slice(0, 2).map((trip) => ({
        id: trip.id,
        title: `${trip.origin} → ${trip.destination}`,
        subtitle: `${trip.date} · ${trip.departureTime}`,
        detail: `${trip.seats - trip.availableSeats} pasajeros · ${trip.availableSeats} libres`,
        price: formatCurrency(trip.currency, trip.price),
        status: trip.status === 'upcoming' ? 'PUBLICADO' : trip.status.toUpperCase(),
        statusVariant: 'info' as const,
      })),
    [dashboard?.trips.upcoming],
  );

  const completedTrips = dashboard?.trips.completed ?? [];

  const handleCloseSheet = (): void => {
    setActiveSheet(null);
    setShouldContinueAfterDate(false);
  };

  const handleDestinationSelect = (value: string): void => {
    setDestination(value);
    setShouldContinueAfterDate(true);
    setActiveSheet('date');
  };

  const handleDriverAction = async (): Promise<void> => {
    if (!sessionUserId || isStartingVerification) {
      return;
    }

    const runVerification = async (action: () => Promise<unknown>): Promise<void> => {
      setIsStartingVerification(true);
      try {
        await action();
        await refetchDriverDashboard();
      } catch (error) {
        Alert.alert(
          'No pudimos abrir la verificación',
          error instanceof Error ? error.message : 'Intentá de nuevo en unos minutos.',
        );
      } finally {
        setIsStartingVerification(false);
      }
    };

    if (nextAction === 'create_driver_profile' || nextAction === 'start_identity_verification') {
      await runVerification(async () => {
        if (diditIncomplete) {
          const status = await getDiditKycStatus(sessionUserId);
          if (status.verificationUrl) {
            await resumeDiditIdentityVerification({
              sessionToken: status.sessionToken,
              verificationUrl: status.verificationUrl,
            });
            return;
          }
        }

        router.push('/verification/license-choice');
      });
      return;
    }

    if (nextAction === 'start_license_verification') {
      await runVerification(() => triggerDiditDriverLicenseVerification(sessionUserId));
      return;
    }

    if (nextAction === 'start_background_check') {
      await runVerification(() => triggerDiditDriverBackgroundCheckVerification(sessionUserId));
      return;
    }

    if (nextAction === 'start_vehicle_onboarding') {
      router.push('/offer/vehicle-brand');
      return;
    }

    if (nextAction === 'wait_for_review') {
      router.push('/offer/review-pending');
    }
  };

  const handleOfferPress = (): void => {
    if (!origin.trim()) {
      router.push('/offer/origin');
      return;
    }

    if (!destination.trim()) {
      setShouldContinueAfterDate(true);
      setActiveSheet('destination');
      return;
    }

    setShouldContinueAfterDate(true);
    setActiveSheet('date');
  };

  const handleRequestModePress = (): void => {
    if (onRequestModePress) {
      onRequestModePress();
      return;
    }

    router.push('/request');
  };

  const banner = (() => {
    if (nextAction === 'create_driver_profile' || nextAction === 'start_identity_verification') {
      return (
        <VerificationPromptBanner
          disabled={isStartingVerification}
          title={diditIncomplete ? 'Termina tu verificación' : 'Verifica tu identidad'}
          description={
            diditIncomplete
              ? 'Te faltaron unos pasos por completar para que te verifiquemos'
              : 'Sube tus documentos, de esta forma hacemos que los viajes sean seguros'
          }
          onPress={() => {
            void handleDriverAction();
          }}
        />
      );
    }

    if (nextAction !== 'none') {
      return (
        <VerificationPromptBanner
          disabled={isStartingVerification}
          title={dashboard?.profile.statusLabel ?? 'Verificación pendiente'}
          description={
            dashboard?.profile.statusDescription ??
            'Sube tus documentos como conductor, así revisamos tu licencia y antecedentes antes de publicar.'
          }
          onPress={() => {
            void handleDriverAction();
          }}
        />
      );
    }

    return null;
  })();

  return (
    <View testID={testID} style={styles.screen}>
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
        <UserGreeting
          initials={user?.initials ?? '—'}
          greeting="Buen día,"
          name={greetingName ?? 'Conductor'}
        />

        <View style={styles.balanceCard}>
          <View style={styles.balanceHeader}>
            <Text style={styles.balanceLabel}>SALDO DISPONIBLE</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/payments/wallet')}
              disabled={dashboard?.balance.isLocked ?? true}
              style={styles.balanceLink}
            >
              <Text
                style={[
                  styles.balanceLinkText,
                  (dashboard?.balance.isLocked ?? true) ? styles.balanceLinkTextDisabled : null,
                ]}
              >
                Ver todo
              </Text>
              <Icon name="chevronRight" size={16} color={offerColors.surface} strokeWidth={2.6} />
            </Pressable>
          </View>
          <Text style={styles.balanceValue}>{dashboard?.balance.displayValue ?? 'ARS ****'}</Text>
          <Text style={styles.balanceMeta}>
            {dashboard?.balance.subtitle ??
              'Verificá tu perfil como conductor para habilitar balance.'}
          </Text>
        </View>

        <SegmentedControl
          options={[
            { label: 'Buscar', value: 'request' },
            { label: 'Ofrecer', value: 'offer' },
          ]}
          value="offer"
          onChange={(value) => {
            if (value === 'request') {
              handleRequestModePress();
            }
          }}
        />

        <SearchCard
          origin={origin || DEFAULT_ORIGIN}
          destination={destination}
          originLabel="CIUDAD DE ORIGEN"
          destinationLabel="CIUDAD DE DESTINO"
          dateLabel={formatHomeDateLabel(date)}
          seatsLabel={`${seats} asientos`}
          actionLabel="Publicar viaje"
          onOriginPress={() => setActiveSheet('origin')}
          onDestinationPress={() => {
            setShouldContinueAfterDate(false);
            setActiveSheet('destination');
          }}
          onDatePress={() => setActiveSheet('date')}
          onSeatsPress={() =>
            router.push({
              pathname: '/offer/seats',
              params: { returnTo: 'offer-home' },
            })
          }
          onSearchPress={handleOfferPress}
        />

        {banner}

        {upcomingTrips.length > 0 ? (
          <UpcomingTripCard
            trips={upcomingTrips}
            onTripPress={() => router.push('/offer/upcoming-trip')}
          />
        ) : null}

        {completedTrips.length > 0 ? (
          <View style={styles.completedSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Últimos viajes</Text>
              <Text style={styles.sectionAction}>Demo</Text>
            </View>
            <View style={styles.completedCard}>
              {completedTrips.slice(0, 3).map((trip) => (
                <View key={trip.id} style={styles.completedRow}>
                  <View style={styles.completedCopy}>
                    <Text style={styles.completedTitle}>
                      {trip.origin} → {trip.destination}
                    </Text>
                    <Text style={styles.completedMeta}>
                      {trip.date} · {trip.seats} pasajeros
                    </Text>
                  </View>
                  <Text style={styles.completedPrice}>
                    {formatCurrency(trip.currency, trip.price)}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}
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
            initialDate={date || undefined}
            onApply={(selectedDate) => {
              const continueToStops = shouldContinueAfterDate;
              setDate(selectedDate);
              setActiveSheet(null);
              setShouldContinueAfterDate(false);

              if (continueToStops) {
                router.push('/offer/stops');
              }
            }}
          />
        </RequestBottomSheet>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: offerColors.app,
  },
  balanceCard: {
    overflow: 'hidden',
    borderRadius: 22,
    backgroundColor: offerColors.action,
    padding: 20,
    gap: 8,
  },
  balanceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  balanceLabel: {
    color: 'rgba(255,255,255,0.76)',
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 11,
    letterSpacing: 1,
    lineHeight: 15,
  },
  balanceLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  balanceLinkText: {
    color: offerColors.surface,
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 12,
    lineHeight: 16,
  },
  balanceLinkTextDisabled: {
    opacity: 0.45,
  },
  balanceValue: {
    color: offerColors.surface,
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 32,
    lineHeight: 38,
  },
  balanceMeta: {
    color: 'rgba(255,255,255,0.72)',
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 13,
    lineHeight: 18,
  },
  completedSection: {
    gap: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 20,
    lineHeight: 25,
  },
  sectionAction: {
    color: offerColors.secondary,
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 13,
    lineHeight: 17,
  },
  completedCard: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: offerColors.border,
    borderRadius: 20,
    backgroundColor: offerColors.surface,
    paddingHorizontal: 16,
  },
  completedRow: {
    minHeight: 66,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
    borderBottomWidth: 1,
    borderBottomColor: offerColors.border,
  },
  completedCopy: {
    flex: 1,
    gap: 3,
  },
  completedTitle: {
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-ExtraBold',
    fontSize: 15,
    lineHeight: 20,
  },
  completedMeta: {
    color: offerColors.secondary,
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 12,
    lineHeight: 16,
  },
  completedPrice: {
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 14,
    lineHeight: 18,
  },
});
