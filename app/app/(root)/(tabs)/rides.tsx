import { OriginCityField } from '@car/ui';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  TopGlassScrollOverlay,
  topGlassScrollPaddingTop,
} from '../../../src/components/GlassChrome';
import { TripResultRow } from '../../../src/components/TripResultRow';
import {
  RequestBottomNav,
  RequestBottomSheet,
  SelectionChip,
} from '../../../src/components/request/PaperRequestFlow';
import { OriginSheet } from '../../../src/components/request/RequestSheets';
import { useAuthSession } from '../../../src/lib/auth';
import { useNearbyRides } from '../../../src/lib/rides';
import { useCurrentUser } from '../../../src/lib/user';

type ResultsFilter = 'best' | 'price' | 'departure';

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
  const [selectedFilter, setSelectedFilter] = useState<ResultsFilter>('best');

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
    if (selectedFilter === 'best') {
      return rides;
    }
    return [...rides].sort((left, right) => {
      if (selectedFilter === 'price') {
        return left.seatPriceArsCents - right.seatPriceArsCents;
      }
      return getDepartureTimestamp(left.departureAt) - getDepartureTimestamp(right.departureAt);
    });
  }, [cityScopedRides, selectedFilter]);

  return (
    <View testID="rides-screen" className="flex-1 bg-cream-50">
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingTop: topGlassScrollPaddingTop(insets.top),
          paddingBottom: Math.max(insets.bottom, 16) + 100,
          paddingHorizontal: 20,
          gap: 16,
        }}
      >
        <OriginCityField origin={departureCity} onPress={() => setIsOriginSheetOpen(true)} />

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          <SelectionChip
            selected={selectedFilter === 'best'}
            onPress={() => setSelectedFilter('best')}
          >
            Mejor opción
          </SelectionChip>
          <SelectionChip
            selected={selectedFilter === 'price'}
            onPress={() => setSelectedFilter('price')}
          >
            Menor precio
          </SelectionChip>
          <SelectionChip
            selected={selectedFilter === 'departure'}
            onPress={() => setSelectedFilter('departure')}
          >
            Salida cercana
          </SelectionChip>
        </View>

        <View style={{ gap: 12 }}>
          <View className="flex-row items-center justify-between">
            <Text
              className="text-sm font-black uppercase tracking-widest text-gray-500"
              style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
            >
              Viajes disponibles
            </Text>
            {sortedRides.length > 0 ? (
              <Text className="text-xs font-extrabold text-gray-500">
                {sortedRides.length} resultados
              </Text>
            ) : null}
          </View>

          {nearby.isLoading ? (
            <Text testID="rides-loading-state" className="text-sm text-gray-500">
              Cargando viajes...
            </Text>
          ) : null}

          {nearby.isError ? (
            <Text testID="rides-error-state" className="text-sm text-error">
              No pudimos cargar los viajes.
            </Text>
          ) : null}

          {sortedRides.length > 0 ? (
            <View style={{ gap: 12 }}>
              {sortedRides.map((ride, index) => (
                <TripResultRow
                  key={ride.id}
                  ride={ride}
                  highlighted={index === 0}
                  selected={false}
                  onPress={() => {
                    router.push(`/request/${ride.id}`);
                  }}
                  onDriverPress={() =>
                    ride.driverId
                      ? router.push(`/profile/public-driver?id=${ride.driverId}`)
                      : undefined
                  }
                />
              ))}
            </View>
          ) : !nearby.isLoading && !nearby.isError ? (
            <Text testID="rides-empty-state" className="text-xs text-gray-500">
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
