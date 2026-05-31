import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuthSession } from '../../lib/auth';
import { tDynamic, useTranslation } from '../../i18n';
import { isIdentityInReview, isIdentityVerified } from '../../lib/identityVerification';
import { useTripsHistory, useTripsUpcoming } from '../../lib/trips';
import { getFirstName, useCurrentUser } from '../../lib/user';
import { getDiditKycStatus } from '../../lib/verification';
import { useCarBooleanFeatureFlag } from '../../lib/analytics';
import { useFlowProgressStore } from '../../store/flowProgress';
import { useRequestFormStore } from '../../store/requestForm';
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
  RequestHomeContent,
  VerificationPromptBanner,
} from './PaperRequestFlow';
import { CalendarSheet, DestinationSheet, OriginSheet } from './RequestSheets';
import {
  RequestCompletedTripBanner,
  RequestLatestTripBanner,
  RequestTripSection,
  RequestUpcomingTripBanner,
} from './RequestTripBanners';

const DEFAULT_ORIGIN = 'Buenos Aires';

type RequestHomeScreenProps = {
  reserveBottomTabSpace?: boolean;
  showBottomNav?: boolean;
  testID?: string;
  onOfferModePress?: () => void;
};

export function RequestHomeScreen({
  reserveBottomTabSpace,
  showBottomNav = true,
  testID,
  onOfferModePress,
}: RequestHomeScreenProps): JSX.Element {
  const shouldReserveBottomTabSpace = reserveBottomTabSpace ?? showBottomNav;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { isAuthenticated, isPending, user: sessionUser } = useAuthSession();
  const { data: userData } = useCurrentUser({ enabled: isAuthenticated });
  const { data: upcomingData } = useTripsUpcoming({ enabled: isAuthenticated });
  const { data: historyData } = useTripsHistory({ enabled: isAuthenticated });
  const incompleteDiditUserIds = useFlowProgressStore((state) => state.incompleteDiditUserIds);
  const { origin, destination, date, setResultsMode, setOrigin, setDestination, setDate } =
    useRequestFormStore();
  const busTripsEnabled = useCarBooleanFeatureFlag('busTrips');

  const [activeSheet, setActiveSheet] = useState<'origin' | 'destination' | 'date' | null>(null);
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
  const homeChromeTitle = `${tDynamic('request.goodDay')} ${
    greetingName ?? tDynamic('common.traveler')
  }`;
  const { topGlassTitle, onTopGlassScroll } = useTopGlassScrollTitle(homeChromeTitle);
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

  const upcomingTrips = upcomingData?.items ?? [];
  const latestCompletedTrip =
    historyData?.items.find((trip) => trip.status === 'completed') ?? null;
  const latestTrips = latestCompletedTrip
    ? [
        latestCompletedTrip,
        ...((historyData?.items ?? [])
          .filter((trip) => trip.id !== latestCompletedTrip.id)
          .slice(0, 1) ?? []),
      ]
    : (historyData?.items.slice(0, 2) ?? []);

  const handleCloseSheet = (): void => {
    setActiveSheet(null);
  };

  const handleDestinationSelect = (value: string): void => {
    setDestination(value);
    handleCloseSheet();
  };

  const handleSearchPress = (): void => {
    if (destination.trim().length === 0) {
      setActiveSheet('destination');
      return;
    }

    setResultsMode('all');
    router.push('/request/results');
  };

  const handleOfferModePress = (): void => {
    if (!isPending && !isAuthenticated) {
      router.push('/(auth)/sign-up');
      return;
    }

    if (onOfferModePress) {
      onOfferModePress();
      return;
    }

    router.push('/offer');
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
      router.push('/verification/license-choice?entryPoint=home_banner');
      await diditStatusQuery.refetch();
    } catch (error) {
      Alert.alert(
        t('offer.verificationErrorTitle'),
        error instanceof Error ? error.message : t('offer.verificationErrorBody'),
      );
    } finally {
      setIsStartingVerification(false);
    }
  };

  return (
    <View testID={testID} className="flex-1 bg-cream-50 dark:bg-dark-bg">
      <ScrollView
        style={{ flex: 1 }}
        onScroll={onTopGlassScroll}
        scrollEventThrottle={16}
        contentContainerStyle={[
          {
            paddingTop: topGlassScrollPaddingTop(insets.top),
            paddingHorizontal: 24,
            gap: 16,
            paddingBottom: shouldReserveBottomTabSpace
              ? getBottomTabScrollPadding(insets.bottom, 12)
              : Math.max(insets.bottom, 16) + 32,
          },
          webAppContentFrameStyle,
        ]}
      >
        <RequestHomeContent
          origin={origin || DEFAULT_ORIGIN}
          destination={destination}
          dateLabel={date || tDynamic('common.today')}
          userName={greetingName ?? tDynamic('common.traveler')}
          userInitials={user?.initials ?? '—'}
          searchCornerPillLabel={busTripsEnabled ? tDynamic('request.busTickets') : undefined}
          searchCornerPillAccessibilityLabel={tDynamic('request.viewBusTickets')}
          belowSearchContent={
            <View style={styles.belowSearchStack}>
              {!isPending && !isAuthenticated ? (
                <VerificationPromptBanner
                  testID="verification-prompt-sign-up"
                  title={tDynamic('auth.createAccount')}
                  description={tDynamic('auth.uploadDocsForSafety')}
                  disabled={false}
                  onPress={() => router.push('/(auth)/sign-up')}
                />
              ) : shouldVerifyIdentity ? (
                <VerificationPromptBanner
                  disabled={isStartingVerification}
                  title={
                    diditIncomplete
                      ? tDynamic('auth.finishVerification')
                      : tDynamic('auth.verifyIdentity')
                  }
                  description={
                    diditIncomplete
                      ? tDynamic('auth.missingVerificationSteps')
                      : tDynamic('auth.uploadDocsForSafety')
                  }
                  onPress={() => {
                    void handleVerificationPress();
                  }}
                />
              ) : identityPendingReview ? (
                <VerificationPromptBanner
                  iconName="clock"
                  testID="verification-pending-review-banner"
                  title={t('request.identityReviewTitle')}
                  description={t('request.identityReviewDescription')}
                />
              ) : null}

              {upcomingTrips.length > 0 ? (
                <RequestTripSection
                  title={t('request.upcomingTrips')}
                  meta={t('request.confirmed')}
                >
                  {upcomingTrips.map((trip) => (
                    <RequestUpcomingTripBanner
                      key={trip.id}
                      trip={trip}
                      onPress={() => router.push(`/trips/${trip.id}`)}
                    />
                  ))}
                </RequestTripSection>
              ) : null}

              {latestTrips.length > 0 ? (
                <RequestTripSection title={t('request.recentTrips')} meta={t('request.recent')}>
                  {latestTrips.map((trip) =>
                    trip.status === 'completed' && trip.pendingPassengerReview ? (
                      <RequestCompletedTripBanner
                        key={trip.id}
                        trip={trip}
                        onPress={() => router.push(`/request/rating?tripId=${trip.id}`)}
                      />
                    ) : (
                      <RequestLatestTripBanner
                        key={trip.id}
                        trip={trip}
                        onPress={() => router.push(`/trips/${trip.id}`)}
                      />
                    ),
                  )}
                </RequestTripSection>
              ) : null}
            </View>
          }
          onOriginPress={() => setActiveSheet('origin')}
          onDestinationPress={() => setActiveSheet('destination')}
          onDatePress={() => setActiveSheet('date')}
          onSearchPress={handleSearchPress}
          onOfferPress={handleOfferModePress}
        />
      </ScrollView>

      <TopGlassScrollOverlay title={topGlassTitle} titleTestID="home-glass-title" />

      {showBottomNav ? <RequestBottomNav /> : null}

      {activeSheet === 'origin' && (
        <RequestBottomSheet title={t('request.originSheetTitle')} onClosePress={handleCloseSheet}>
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
          title={t('request.destinationSheetTitle')}
          onClosePress={handleCloseSheet}
        >
          <DestinationSheet onSelect={handleDestinationSelect} />
        </RequestBottomSheet>
      )}

      {activeSheet === 'date' && (
        <RequestBottomSheet title={t('request.dateSheetTitle')} onClosePress={handleCloseSheet}>
          <CalendarSheet
            initialDate={date ?? undefined}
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
  belowSearchStack: {
    gap: 12,
  },
});
