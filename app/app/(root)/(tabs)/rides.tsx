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
  requestColors,
} from '../../../src/components/request/PaperRequestFlow';
import { OriginSheet } from '../../../src/components/request/RequestSheets';
import { useAuthSession } from '../../../src/lib/auth';
import { useNearbyRides } from '../../../src/lib/rides';
import { useAppThemeColors } from '../../../src/lib/themeColors';
import { useCurrentUser } from '../../../src/lib/user';

type ResultsFilter = 'price' | 'departure';

type RideSearchLocation = {
  label: string;
  exactOriginCity: string | null;
  latitude: number;
  longitude: number;
};

const DEFAULT_DEPARTURE_CITY = 'Buenos Aires';

const fallbackRideSearchLocation: RideSearchLocation = {
  label: DEFAULT_DEPARTURE_CITY,
  exactOriginCity: DEFAULT_DEPARTURE_CITY,
  latitude: -34.6037,
  longitude: -58.3816,
};

const knownRideOriginCoords: Record<string, { latitude: number; longitude: number }> = {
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

function resolveRideSearchLocation(location: string | null | undefined): RideSearchLocation {
  const trimmedLocation = location?.trim();

  if (!trimmedLocation) {
    return fallbackRideSearchLocation;
  }

  const parts = trimmedLocation
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  const label = parts[0] ?? trimmedLocation;
  const coordinateSource = [label, ...parts.slice(1), trimmedLocation].find(
    (candidate) => knownRideOriginCoords[normalizeLocationName(candidate)] !== undefined,
  );

  if (!coordinateSource) {
    return {
      ...fallbackRideSearchLocation,
      label,
      exactOriginCity: label,
    };
  }

  const coords = knownRideOriginCoords[normalizeLocationName(coordinateSource)];

  if (!coords) {
    return {
      ...fallbackRideSearchLocation,
      label,
      exactOriginCity: label,
    };
  }

  return {
    label,
    exactOriginCity: label,
    latitude: coords.latitude,
    longitude: coords.longitude,
  };
}

function getDepartureTimestamp(departureAt: string): number {
  const timestamp = new Date(departureAt).getTime();
  return Number.isNaN(timestamp) ? Number.MAX_SAFE_INTEGER : timestamp;
}

type RidesScreenProps = {
  showBottomNav?: boolean;
};

export function RidesScreen({ showBottomNav = false }: RidesScreenProps): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isAuthenticated } = useAuthSession();
  const { data: userData } = useCurrentUser({ enabled: isAuthenticated });
  const user = userData?.user;
  const profileLocationContext = useMemo(
    () => (__DEV__ ? fallbackRideSearchLocation : resolveRideSearchLocation(user?.location)),
    [user?.location],
  );
  const [departureCity, setDepartureCity] = useState(profileLocationContext.label);
  const [isOriginSheetOpen, setIsOriginSheetOpen] = useState(false);

  useEffect(() => {
    setDepartureCity(profileLocationContext.label);
  }, [profileLocationContext.label]);

  const locationContext = useMemo(() => resolveRideSearchLocation(departureCity), [departureCity]);
  const nearby = useNearbyRides({
    latitude: locationContext.latitude,
    longitude: locationContext.longitude,
  });
  const [selectedFilter, setSelectedFilter] = useState<ResultsFilter>('price');

  const locationLabel = locationContext.label;

  const cityScopedRides = useMemo(() => {
    const rides = nearby.data?.items ?? [];

    if (!locationContext.exactOriginCity) {
      return rides;
    }

    const normalizedOriginCity = normalizeLocationName(locationContext.exactOriginCity);

    return rides.filter((ride) => normalizeLocationName(ride.originCity) === normalizedOriginCity);
  }, [locationContext.exactOriginCity, nearby.data?.items]);

  const sortedRides = useMemo(() => {
    const rides = cityScopedRides;
    return [...rides].sort((left, right) => {
      if (selectedFilter === 'price') {
        return left.seatPriceArsCents - right.seatPriceArsCents;
      }
      return getDepartureTimestamp(left.departureAt) - getDepartureTimestamp(right.departureAt);
    });
  }, [cityScopedRides, selectedFilter]);

  return (
    <View testID="rides-screen" className="flex-1 bg-cream-50 dark:bg-dark-bg">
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
          <RideFilterPill
            iconName="circleDollarSign"
            selected={selectedFilter === 'price'}
            onPress={() => setSelectedFilter('price')}
          >
            Menor precio
          </RideFilterPill>
          <RideFilterPill
            iconName="clock"
            selected={selectedFilter === 'departure'}
            onPress={() => setSelectedFilter('departure')}
          >
            Salida cercana
          </RideFilterPill>
        </View>

        <View style={{ gap: 12 }}>
          <View className="flex-row items-center justify-between">
            <Text
              className="text-sm font-black uppercase tracking-widest text-gray-500 dark:text-dark-tertiary"
              style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
            >
              Viajes disponibles
            </Text>
            {sortedRides.length > 0 ? (
              <Text className="text-xs font-extrabold text-gray-500 dark:text-dark-tertiary">
                {sortedRides.length} resultados
              </Text>
            ) : null}
          </View>

          {nearby.isLoading ? (
            <Text
              testID="rides-loading-state"
              className="text-sm text-gray-500 dark:text-dark-tertiary"
            >
              Cargando viajes...
            </Text>
          ) : null}

          {nearby.isError ? (
            <Text testID="rides-error-state" className="text-sm text-error">
              No pudimos cargar los viajes.
            </Text>
          ) : null}

          {sortedRides.length > 0 ? (
            <View style={{ marginBottom: -14 }}>
              {sortedRides.map((ride, index) => (
                <View key={ride.id} style={{ marginBottom: 14 }}>
                  <TripResultRow
                    ride={ride}
                    highlighted={index === 0}
                    onPress={() => {
                      router.push(`/request/${ride.id}`);
                    }}
                    onDriverPress={() =>
                      ride.driverId
                        ? router.push(`/profile/public-driver?id=${ride.driverId}`)
                        : undefined
                    }
                  />
                </View>
              ))}
            </View>
          ) : !nearby.isLoading && !nearby.isError ? (
            <Text
              testID="rides-empty-state"
              className="text-xs text-gray-500 dark:text-dark-tertiary"
            >
              Todavía no encontramos viajes saliendo desde {locationLabel}.
            </Text>
          ) : null}
        </View>
      </ScrollView>

      <TopGlassScrollOverlay title="Buscar viajes" titleTestID="rides-screen-title" />

      {showBottomNav ? <RequestBottomNav /> : null}

      {isOriginSheetOpen ? (
        <RequestBottomSheet
          title="Ciudad de origen"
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

export default function RidesTab(): JSX.Element {
  return <RidesScreen />;
}

function RideFilterPill({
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
    borderColor: requestColors.primary,
    borderRadius: 999,
    backgroundColor: requestColors.surface,
  },
  filterPillShellSelected: {
    borderColor: requestColors.primary,
    backgroundColor: requestColors.accent,
  },
  filterPillText: {
    color: requestColors.primary,
    fontSize: 12,
    lineHeight: 15,
    fontWeight: '900',
  },
});
