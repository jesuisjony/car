import { useEffect, useState } from 'react';

import { OfferHomeScreen } from '../offer/OfferHomeScreen';
import { RequestHomeScreen } from '../request/RequestHomeScreen';
import { useAuthSession } from '../../lib/auth';
import { useDriverDashboard } from '../../lib/driver';
import {
  countPassengerTripsForUser,
  getHomeModeForTripCounts,
  type HomeMode,
} from '../../lib/homeMode';
import { useTripsHistory, useTripsUpcoming } from '../../lib/trips';
import { useFlowProgressStore } from '../../store/flowProgress';

type HomeModeScreenProps = {
  initialMode?: HomeMode;
  reserveBottomTabSpace?: boolean;
  showBottomNav?: boolean;
  testID?: string;
};

export function HomeModeScreen({
  initialMode,
  reserveBottomTabSpace,
  showBottomNav = true,
  testID,
}: HomeModeScreenProps): JSX.Element {
  const shouldReserveBottomTabSpace = reserveBottomTabSpace ?? showBottomNav;
  const [mode, setMode] = useState<HomeMode>(initialMode ?? 'request');
  const { isAuthenticated, user } = useAuthSession();
  const hydrated = useFlowProgressStore((state) => state.hydrated);
  const preferredExperience = useFlowProgressStore((state) => state.preferredExperience);
  const setPreferredExperience = useFlowProgressStore((state) => state.setPreferredExperience);
  const hasExplicitInitialMode = initialMode != null;
  const shouldLoadTripMode = isAuthenticated && !hasExplicitInitialMode;
  const { data: passengerUpcomingData } = useTripsUpcoming({ enabled: shouldLoadTripMode });
  const { data: passengerHistoryData } = useTripsHistory({ enabled: shouldLoadTripMode });
  const { data: driverDashboardData } = useDriverDashboard({ enabled: shouldLoadTripMode });

  useEffect(() => {
    if (hasExplicitInitialMode || !hydrated) {
      return;
    }

    if (driverDashboardData && passengerUpcomingData && passengerHistoryData) {
      const driverTripCount =
        driverDashboardData.trips.upcoming.length + driverDashboardData.trips.completed.length;
      const passengerTripCount = countPassengerTripsForUser({
        trips: [...passengerUpcomingData.items, ...passengerHistoryData.items],
        userId: user?.id ?? null,
      });

      setMode(getHomeModeForTripCounts({ driverTripCount, passengerTripCount }));
      return;
    }

    if (preferredExperience) {
      setMode(preferredExperience);
    }
  }, [
    driverDashboardData,
    hasExplicitInitialMode,
    hydrated,
    passengerHistoryData,
    passengerUpcomingData,
    preferredExperience,
    user?.id,
  ]);

  useEffect(() => {
    if (!hydrated) {
      return;
    }

    if (!hasExplicitInitialMode && preferredExperience && preferredExperience !== mode) {
      return;
    }

    setPreferredExperience(mode);
  }, [hasExplicitInitialMode, hydrated, mode, preferredExperience, setPreferredExperience]);

  if (mode === 'offer') {
    return (
      <OfferHomeScreen
        reserveBottomTabSpace={shouldReserveBottomTabSpace}
        showBottomNav={showBottomNav}
        testID={testID}
        onRequestModePress={() => setMode('request')}
      />
    );
  }

  return (
    <RequestHomeScreen
      reserveBottomTabSpace={shouldReserveBottomTabSpace}
      showBottomNav={showBottomNav}
      testID={testID}
      onOfferModePress={() => setMode('offer')}
    />
  );
}
