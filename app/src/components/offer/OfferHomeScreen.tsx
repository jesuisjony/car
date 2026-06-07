import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, SearchCard, SegmentedControl, UserGreeting } from '@car/ui';

import { useAuthSession } from '../../lib/auth';
import { tDynamic, useTranslation } from '../../i18n';
import { useDriverDashboard } from '../../lib/driver';
import { getFirstName, useCurrentUser } from '../../lib/user';
import { isStaticDemoMode } from '../../lib/demoMode';
import { useDemoAwareAppThemeColors } from '../../lib/themeColors';
import { useFlowProgressStore } from '../../store/flowProgress';
import { useOfferFormStore } from '../../store/offerForm';
import {
  TopGlassScrollOverlay,
  topGlassScrollPaddingTop,
  useTopGlassScrollTitle,
} from '../GlassChrome';
import { getBottomTabScrollPadding } from '../layout/BottomTabScrollSpacer';
import { webAppContentFrameStyle } from '../layout/WebAppFrame';
import {
  RequestBottomNav,
  RequestBottomSheet,
  VerificationPromptBanner,
} from '../request/PaperRequestFlow';
import { CalendarSheet, DestinationSheet, OriginSheet } from '../request/RequestSheets';
import { LatestTripBanner, NextTripBanner, OfferTripSection } from './OfferTripBanners';
import carpoolearLogo from '../../../assets/brands/carpoolear-logo.png';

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
    return tDynamic('offer.today');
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
  // Using tDynamic during extraction to avoid deep type instantiation errors
  const isDemoMode = isStaticDemoMode();
  const colors = useDemoAwareAppThemeColors();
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
  const greetingFallbackName = greetingName ?? tDynamic('request.driver');
  const homeChromeTitle = `${tDynamic('offer.goodDay')} ${greetingFallbackName}`;
  const { topGlassTitle, onTopGlassScroll } = useTopGlassScrollTitle(homeChromeTitle);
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
          tDynamic('offer.verificationErrorTitle'),
          error instanceof Error ? error.message : tDynamic('offer.verificationErrorBody'),
        );
      } finally {
        setIsStartingVerification(false);
      }
    };

    if (nextAction === 'create_driver_profile' || nextAction === 'start_identity_verification') {
      await runVerification(async () => {
        router.push('/verification/license-choice?entryPoint=offer_home');
      });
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
          title={
            diditIncomplete
              ? tDynamic('offer.finishVerification')
              : tDynamic('offer.verifyIdentity')
          }
          description={
            diditIncomplete
              ? tDynamic('auth.missingVerificationSteps')
              : tDynamic('auth.uploadDocsForSafety')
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
          title={dashboard?.profile.statusLabel ?? tDynamic('verification.pending')}
          description={dashboard?.profile.statusDescription ?? tDynamic('auth.uploadDocsForSafety')}
          onPress={() => {
            void handleDriverAction();
          }}
        />
      );
    }

    if (dashboard?.externalReputationImport) {
      return (
        <ExternalReputationImportBanner
          providerLabel={dashboard.externalReputationImport.providerLabel}
          onPress={() => router.push('/offer/import-reputation')}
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
        onScroll={onTopGlassScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          {
            paddingTop: topGlassScrollPaddingTop(insets.top),
            paddingHorizontal: 24,
            gap: 16,
            flexGrow: 1,
            paddingBottom: shouldReserveBottomTabSpace
              ? getBottomTabScrollPadding(insets.bottom, 12)
              : Math.max(insets.bottom, 16) + 32,
          },
          webAppContentFrameStyle,
        ]}
      >
        <UserGreeting
          initials={user?.initials ?? '—'}
          greeting={tDynamic('offer.goodDay')}
          name={greetingFallbackName}
        />

        <View style={[styles.balanceCard, { backgroundColor: colors.action }]}>
          <View style={styles.balanceHeader}>
            <Text style={[styles.balanceLabel, { color: colors.actionText }]}>
              {tDynamic('offer.availableBalance')}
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
                {tDynamic('offer.viewAll')}
              </Text>
              <Icon
                name="chevronRight"
                size={16}
                color={colors.actionText}
                preserveColor
                strokeWidth={2.6}
              />
            </Pressable>
          </View>
          <Text style={[styles.balanceValue, { color: colors.actionText }]}>
            {dashboard?.balance.displayValue ?? 'ARS ****'}
          </Text>
          <Text style={[styles.balanceMeta, { color: colors.actionText }]}>
            {dashboard?.balance.subtitle ?? tDynamic('offer.verifyProfileForBalance')}
          </Text>
        </View>

        <SegmentedControl
          options={[
            { label: tDynamic('offer.searchMode'), value: 'request' },
            { label: tDynamic('offer.offerMode'), value: 'offer' },
          ]}
          value="offer"
          onChange={(value) => {
            if (value === 'request') {
              handleRequestModePress();
            }
          }}
        />

        <SearchCard
          testIDPrefix="offer-search"
          origin={origin || DEFAULT_ORIGIN}
          destination={destination}
          originLabel={tDynamic('offer.originCityLabel')}
          destinationLabel={tDynamic('offer.destinationCityLabel')}
          dateLabel={formatHomeDateLabel(date)}
          seatsLabel={tDynamic('offer.seatsLabelShort', { count: seats })}
          actionLabel={tDynamic('offer.publishTripAction')}
          cornerPillIconColor={isDemoMode ? colors.primary : undefined}
          dateIconColor={isDemoMode ? colors.primary : undefined}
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
          <OfferTripSection
            title={tDynamic('offer.upcomingTrips')}
            meta={tDynamic('offer.upcomingMeta')}
          >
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
          <OfferTripSection title={tDynamic('offer.lastTrips')} meta={tDynamic('offer.lastCharge')}>
            <LatestTripBanner
              trip={latestCompletedTrip}
              onPress={() => router.push(`/trips/${latestCompletedTrip.id}`)}
            />
          </OfferTripSection>
        ) : null}
      </ScrollView>

      <TopGlassScrollOverlay title={topGlassTitle} titleTestID="home-glass-title" />

      {showBottomNav ? <RequestBottomNav /> : null}

      {activeSheet === 'origin' && (
        <RequestBottomSheet
          title={tDynamic('offer.originSheetTitle')}
          onClosePress={handleCloseSheet}
        >
          <OriginSheet
            onSelect={(value) => {
              setOrigin(value);
              handleCloseSheet();
            }}
          />
        </RequestBottomSheet>
      )}

      {activeSheet === 'destination' && (
        <RequestBottomSheet
          title={tDynamic('offer.destinationSheetTitle')}
          onClosePress={handleCloseSheet}
        >
          <DestinationSheet onSelect={handleDestinationSelect} />
        </RequestBottomSheet>
      )}

      {activeSheet === 'date' && (
        <RequestBottomSheet
          title={tDynamic('offer.dateSheetTitle')}
          onClosePress={handleCloseSheet}
        >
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

function ExternalReputationImportBanner({
  providerLabel,
  onPress,
}: {
  providerLabel: string;
  onPress: () => void;
}): JSX.Element {
  const resolvedColors = useDemoAwareAppThemeColors();
  const { t } = useTranslation();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('offer.externalReputationBannerTitle', {
        provider: providerLabel,
      })}
      onPress={onPress}
      style={[
        styles.externalBanner,
        { backgroundColor: resolvedColors.bannerSoft, borderColor: resolvedColors.border },
      ]}
    >
      <Image source={carpoolearLogo} style={styles.logo} />
      <View style={styles.externalBannerCopy}>
        <Text style={[styles.externalBannerTitle, { color: resolvedColors.bannerSoftText }]}>
          {t('offer.externalReputationBannerTitle', { provider: providerLabel })}
        </Text>
        <Text style={[styles.externalBannerDescription, { color: resolvedColors.secondary }]}>
          {t('offer.externalReputationBannerDescription')}
        </Text>
      </View>
      <Icon
        name="chevronRight"
        size={18}
        color={resolvedColors.bannerSoftText}
        preserveColor
        strokeWidth={2.6}
      />
    </Pressable>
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
  externalBanner: {
    minHeight: 92,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    gap: 12,
  },
  logo: {
    width: 48,
    height: 48,
    borderRadius: 12,
  },
  externalBannerCopy: {
    flex: 1,
    gap: 4,
  },
  externalBannerTitle: {
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 15,
    lineHeight: 20,
  },
  externalBannerDescription: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 12,
    lineHeight: 17,
  },
});
