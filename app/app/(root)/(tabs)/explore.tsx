import { Icon, OriginCityField, getPressedFeedbackStyle, type IconName } from '@car/ui';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  TopGlassScrollOverlay,
  topGlassScrollPaddingTop,
} from '../../../src/components/GlassChrome';
import { getBottomTabScrollPadding } from '../../../src/components/layout/BottomTabScrollSpacer';
import { TripResultRow } from '../../../src/components/TripResultRow';
import {
  RequestBottomNav,
  RequestBottomSheet,
} from '../../../src/components/request/PaperRequestFlow';
import { OriginSheet } from '../../../src/components/request/RequestSheets';
import { useAuthSession } from '../../../src/lib/auth';
import { isStaticDemoMode } from '../../../src/lib/demoMode';
import { useTranslation } from '../../../src/i18n';
import { useNearbyTrips } from '../../../src/lib/trips';
import { useAppThemeColors } from '../../../src/lib/themeColors';
import { useCurrentUser } from '../../../src/lib/user';

type ResultsFilter = 'price' | 'departure';

type TripSearchLocation = {
  label: string;
  exactOriginCity: string | null;
  latitude: number;
  longitude: number;
};

const DEFAULT_DEPARTURE_CITY = 'Buenos Aires';

const fallbackTripSearchLocation: TripSearchLocation = {
  label: DEFAULT_DEPARTURE_CITY,
  exactOriginCity: DEFAULT_DEPARTURE_CITY,
  latitude: -34.6037,
  longitude: -58.3816,
};

const knownTripOriginCoords: Record<string, { latitude: number; longitude: number }> = {
  aeroparque: { latitude: -34.5592, longitude: -58.4156 },
  bariloche: { latitude: -41.1335, longitude: -71.3103 },
  'buenos aires': { latitude: -34.6037, longitude: -58.3816 },
  belgrano: { latitude: -34.5621, longitude: -58.4563 },
  'la plata': { latitude: -34.9205, longitude: -57.9536 },
  'mar de ajo': { latitude: -36.7219, longitude: -56.6768 },
  palermo: { latitude: -34.5889, longitude: -58.43 },
  pilar: { latitude: -34.4587, longitude: -58.9142 },
  pinamar: { latitude: -37.107, longitude: -56.8614 },
  'puerto madero': { latitude: -34.6118, longitude: -58.3636 },
  recoleta: { latitude: -34.5875, longitude: -58.3974 },
  retiro: { latitude: -34.5924, longitude: -58.3742 },
  rosario: { latitude: -32.9442, longitude: -60.6505 },
  'santa fe': { latitude: -31.6333, longitude: -60.7 },
  'villa crespo': { latitude: -34.5995, longitude: -58.4369 },
};

function normalizeLocationName(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

function resolveTripSearchLocation(location: string | null | undefined): TripSearchLocation {
  const trimmedLocation = location?.trim();

  if (!trimmedLocation) {
    return fallbackTripSearchLocation;
  }

  const parts = trimmedLocation
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  const label = parts[0] ?? trimmedLocation;
  const cityScope = parts.find((part) => normalizeLocationName(part) === 'buenos aires') ?? label;
  const coordinateSource = [label, ...parts.slice(1), trimmedLocation].find(
    (candidate) => knownTripOriginCoords[normalizeLocationName(candidate)] !== undefined,
  );

  if (!coordinateSource) {
    return {
      ...fallbackTripSearchLocation,
      label,
      exactOriginCity: cityScope,
    };
  }

  const coords = knownTripOriginCoords[normalizeLocationName(coordinateSource)];

  if (!coords) {
    return {
      ...fallbackTripSearchLocation,
      label,
      exactOriginCity: cityScope,
    };
  }

  return {
    label,
    exactOriginCity: cityScope,
    latitude: coords.latitude,
    longitude: coords.longitude,
  };
}

function getDepartureTimestamp(departureAt: string): number {
  const timestamp = new Date(departureAt).getTime();
  return Number.isNaN(timestamp) ? Number.MAX_SAFE_INTEGER : timestamp;
}

type ExploreScreenProps = {
  showBottomNav?: boolean;
};

export function ExploreScreen({ showBottomNav = false }: ExploreScreenProps): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { isAuthenticated } = useAuthSession();
  const { data: userData } = useCurrentUser({ enabled: isAuthenticated });
  const user = userData?.user;
  const profileLocationContext = useMemo(
    () =>
      __DEV__ || isStaticDemoMode()
        ? fallbackTripSearchLocation
        : resolveTripSearchLocation(user?.location),
    [user?.location],
  );
  const [departureCity, setDepartureCity] = useState(profileLocationContext.label);
  const [isOriginSheetOpen, setIsOriginSheetOpen] = useState(false);

  useEffect(() => {
    setDepartureCity(profileLocationContext.label);
  }, [profileLocationContext.label]);

  const locationContext = useMemo(() => resolveTripSearchLocation(departureCity), [departureCity]);
  const nearby = useNearbyTrips({
    latitude: locationContext.latitude,
    longitude: locationContext.longitude,
  });
  const [selectedFilter, setSelectedFilter] = useState<ResultsFilter>('price');

  const locationLabel = locationContext.label;

  const cityScopedTrips = useMemo(() => {
    const trips = nearby.data?.items ?? [];

    if (!locationContext.exactOriginCity) {
      return trips;
    }

    const normalizedOriginCity = normalizeLocationName(locationContext.exactOriginCity);

    return trips.filter((trip) => normalizeLocationName(trip.originCity) === normalizedOriginCity);
  }, [locationContext.exactOriginCity, nearby.data?.items]);

  const sortedCarTrips = useMemo(() => {
    const trips = cityScopedTrips;
    return [...trips].sort((left, right) => {
      if (selectedFilter === 'price') {
        return left.seatPriceArsCents - right.seatPriceArsCents;
      }
      return getDepartureTimestamp(left.departureAt) - getDepartureTimestamp(right.departureAt);
    });
  }, [cityScopedTrips, selectedFilter]);

  return (
    <View testID="trips-discovery-screen" className="flex-1 bg-cream-50 dark:bg-dark-bg">
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingTop: topGlassScrollPaddingTop(insets.top),
          paddingBottom: getBottomTabScrollPadding(insets.bottom),
          paddingHorizontal: 20,
          gap: 16,
        }}
      >
        <OriginCityField origin={departureCity} onPress={() => setIsOriginSheetOpen(true)} />

        <View style={styles.filters}>
          <TripFilterPill
            iconName="circleDollarSign"
            selected={selectedFilter === 'price'}
            onPress={() => setSelectedFilter('price')}
          >
            {t('explore.filterCheapest')}
          </TripFilterPill>
          <TripFilterPill
            iconName="clock"
            selected={selectedFilter === 'departure'}
            onPress={() => setSelectedFilter('departure')}
          >
            {t('explore.filterSoonest')}
          </TripFilterPill>
        </View>

        <View style={{ gap: 12 }}>
          <View className="flex-row items-center justify-between">
            <Text
              className="text-sm font-black uppercase tracking-widest text-gray-500 dark:text-dark-tertiary"
              style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
            >
              {t('explore.availableTrips')}
            </Text>
            {sortedCarTrips.length > 0 ? (
              <Text className="text-xs font-extrabold text-gray-500 dark:text-dark-tertiary">
                {t('explore.resultCount', { count: sortedCarTrips.length })}
              </Text>
            ) : null}
          </View>

          {nearby.isLoading ? (
            <Text
              testID="trips-loading-state"
              className="text-sm text-gray-500 dark:text-dark-tertiary"
            >
              {t('explore.loadingTrips')}
            </Text>
          ) : null}

          {nearby.isError ? (
            <Text testID="trips-error-state" className="text-sm text-error">
              {t('explore.loadTripsError')}
            </Text>
          ) : null}

          {sortedCarTrips.length > 0 ? (
            <View style={{ marginBottom: -14 }}>
              {sortedCarTrips.map((trip, index) => (
                <View key={trip.id} style={{ marginBottom: 14 }}>
                  <TripResultRow
                    testID={`explore-trip-item-${trip.id}`}
                    trip={trip}
                    highlighted={index === 0}
                    onPress={() => {
                      router.push(`/request/trips/${trip.id}`);
                    }}
                    onDriverPress={() =>
                      trip.driverId
                        ? router.push(`/profile/public-driver?id=${trip.driverId}`)
                        : undefined
                    }
                  />
                </View>
              ))}
            </View>
          ) : !nearby.isLoading && !nearby.isError ? (
            <Text
              testID="trips-empty-state"
              className="text-xs text-gray-500 dark:text-dark-tertiary"
            >
              {t('explore.emptyFromLocation', { location: locationLabel })}
            </Text>
          ) : null}
        </View>
      </ScrollView>

      <TopGlassScrollOverlay
        title={t('explore.searchTrips')}
        titleTestID="trips-discovery-screen-title"
      />

      {showBottomNav ? <RequestBottomNav /> : null}

      {isOriginSheetOpen ? (
        <RequestBottomSheet
          title={t('explore.originCityTitle')}
          onClosePress={() => setIsOriginSheetOpen(false)}
        >
          <OriginSheet
            onSelect={(value) => {
              setDepartureCity(value);
              setIsOriginSheetOpen(false);
            }}
          />
        </RequestBottomSheet>
      ) : null}
    </View>
  );
}

export default function ExploreTab(): JSX.Element {
  return <ExploreScreen />;
}

function TripFilterPill({
  iconName,
  selected,
  onPress,
  children,
}: {
  iconName: IconName;
  selected: boolean;
  onPress: () => void;
  children: string;
}): JSX.Element {
  const colors = useAppThemeColors();
  const contentColor = selected ? colors.accentText : colors.primary;

  return (
    <Pressable
      onPress={onPress}
      style={styles.filterPillHitArea}
      accessibilityRole="button"
      accessibilityState={{ selected }}
    >
      {({ pressed }) => (
        <View
          style={[
            styles.filterPillShell,
            selected ? styles.filterPillShellSelected : null,
            {
              borderColor: selected ? colors.action : colors.border,
              backgroundColor: selected ? colors.accent : colors.surface,
            },
            getPressedFeedbackStyle(pressed),
          ]}
        >
          <Icon
            name={iconName}
            size={13}
            color={contentColor}
            preserveColor={selected}
            strokeWidth={2.6}
          />
          <Text style={[styles.filterPillText, { color: contentColor }]} numberOfLines={1}>
            {children}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  filterPillHitArea: {
    alignSelf: 'flex-start',
    borderRadius: 999,
  },
  filterPillShell: {
    minHeight: 32,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 0.5,
    borderRadius: 999,
  },
  filterPillShellSelected: {},
  filterPillText: {
    fontSize: 12,
    lineHeight: 15,
    fontWeight: '900',
  },
});
