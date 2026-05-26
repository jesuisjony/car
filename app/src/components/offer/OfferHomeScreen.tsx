import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, SearchCard, SegmentedControl, UserGreeting } from '@car/ui';

import { useAuthSession } from '../../lib/auth';
import { useDriverDashboard } from '../../lib/driver';
import {
  resumeDiditIdentityVerification,
  triggerDiditDriverBackgroundCheckVerification,
  triggerDiditDriverLicenseVerification,
} from '../../lib/identityVerification';
import { getDiditKycStatus } from '../../lib/verification';
import { getFirstName, useCurrentUser } from '../../lib/user';
import { useAppThemeColors } from '../../lib/themeColors';
import { useFlowProgressStore } from '../../store/flowProgress';
import { useOfferFormStore } from '../../store/offerForm';
import { TopGlassScrollOverlay, topGlassScrollPaddingTop } from '../GlassChrome';
import { getBottomTabScrollPadding } from '../layout/BottomTabScrollSpacer';
import {
  RequestBottomNav,
  RequestBottomSheet,
  VerificationPromptBanner,
} from '../request/PaperRequestFlow';
import { CalendarSheet, DestinationSheet, OriginSheet } from '../request/RequestSheets';
import { LatestTripBanner, NextTripBanner, OfferTripSection } from './OfferTripBanners';

const DEFAULT_ORIGIN = 'Buenos Aires';

type OfferSheet = 'origin' | 'destination' | 'date' | null;

type OfferHomeScreenProps = {
  reserveBottomTabSpace?: boolean;
  showBottomNav?: boolean;
  testID?: string;
  onRequestModePress?: () => void;
};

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
  reserveBottomTabSpace,
  showBottomNav = true,
  testID,
  onRequestModePress,
}: OfferHomeScreenProps): JSX.Element {
  const shouldReserveBottomTabSpace = reserveBottomTabSpace ?? showBottomNav;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colors = useAppThemeColors();
  const { user: sessionUser } = useAuthSession();
  const { data: userData } = useCurrentUser();
  const { data: dashboardData, refetch: refetchDriverDashboard } = useDriverDashboard();
  const incompleteDiditUserIds = useFlowProgressStore((state) => state.incompleteDiditUserIds);
  const { origin, destination, date, seats, setOrigin, setDestination, setDate } =
    useOfferFormStore();
  const [activeSheet, setActiveSheet] = useState<OfferSheet>(null);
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

  const upcomingTrips = dashboard?.trips.upcoming ?? [];
  const upcomingTripBanners = [...upcomingTrips].sort((left, right) => {
    const leftPriority =
      (left.pendingRequestCount ?? 0) > 0
        ? 0
        : left.status === 'full' || left.availableSeats === 0
          ? 1
          : 2;
    const rightPriority =
      (right.pendingRequestCount ?? 0) > 0
        ? 0
        : right.status === 'full' || right.availableSeats === 0
          ? 1
          : 2;

    return leftPriority - rightPriority;
  });
  const latestCompletedTrip = dashboard?.trips.completed[0] ?? null;

  const handleCloseSheet = (): void => {
    setActiveSheet(null);
  };

  const handleDestinationSelect = (value: string): void => {
    setDestination(value);
    handleCloseSheet();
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
      setActiveSheet('destination');
      return;
    }

    if (!date.trim()) {
      setActiveSheet('date');
      return;
    }

    router.push('/offer/stops');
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
    <View testID={testID} className="flex-1 bg-cream-50 dark:bg-dark-bg">
      <ScrollView
        style={{ flex: 1 }}
        nestedScrollEnabled
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: topGlassScrollPaddingTop(insets.top),
          paddingHorizontal: 24,
          gap: 16,
          flexGrow: 1,
          paddingBottom: shouldReserveBottomTabSpace
            ? getBottomTabScrollPadding(insets.bottom, 12)
            : Math.max(insets.bottom, 16) + 32,
        }}
      >
        <UserGreeting
          initials={user?.initials ?? '—'}
          greeting="Buen día,"
          name={greetingName ?? 'Conductor'}
        />

        <View style={[styles.balanceCard, { backgroundColor: colors.action }]}>
          <View style={styles.balanceHeader}>
            <Text style={[styles.balanceLabel, { color: colors.actionText }]}>
              SALDO DISPONIBLE
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/payments/wallet')}
              disabled={dashboard?.balance.isLocked ?? true}
              style={styles.balanceLink}
            >
              <Text
                style={[
                  styles.balanceLinkText,
                  { color: colors.actionText },
                  (dashboard?.balance.isLocked ?? true) ? styles.balanceLinkTextDisabled : null,
                ]}
              >
                Ver todo
              </Text>
              <Icon name="chevronRight" size={16} color={colors.actionText} strokeWidth={2.6} />
            </Pressable>
          </View>
          <Text style={[styles.balanceValue, { color: colors.actionText }]}>
            {dashboard?.balance.displayValue ?? 'ARS ****'}
          </Text>
          <Text style={[styles.balanceMeta, { color: colors.actionText }]}>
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

        {upcomingTripBanners.length > 0 ? (
          <OfferTripSection title="Próximos viajes" meta="Estados clave">
            {upcomingTripBanners.map((trip) => (
              <NextTripBanner
                key={trip.id}
                trip={trip}
                onPress={(selectedTrip) =>
                  router.push({
                    pathname: '/offer/upcoming-trip',
                    params: { tripId: selectedTrip.id },
                  })
                }
              />
            ))}
          </OfferTripSection>
        ) : null}

        {latestCompletedTrip ? (
          <OfferTripSection title="Últimos viajes" meta="Último cobro">
            <LatestTripBanner
              trip={latestCompletedTrip}
              onPress={() => router.push('/trips/history')}
            />
          </OfferTripSection>
        ) : null}
      </ScrollView>

      <TopGlassScrollOverlay />

      {showBottomNav ? <RequestBottomNav /> : null}

      {activeSheet === 'origin' && (
        <RequestBottomSheet title="Ciudad de origen" onClosePress={handleCloseSheet}>
          <OriginSheet
            onSelect={(value) => {
              setOrigin(value);
              handleCloseSheet();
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
              setDate(selectedDate);
              handleCloseSheet();
            }}
          />
        </RequestBottomSheet>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  balanceCard: {
    overflow: 'hidden',
    borderRadius: 22,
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
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 12,
    lineHeight: 16,
  },
  balanceLinkTextDisabled: {
    opacity: 0.45,
  },
  balanceValue: {
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 32,
    lineHeight: 38,
  },
  balanceMeta: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 13,
    lineHeight: 18,
  },
});
