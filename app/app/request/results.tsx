import { useQuery } from '@tanstack/react-query';
import type { BusTripSummary } from '@car/shared';
import { Icon, getPressedFeedbackStyle, type IconName } from '@car/ui';
import { BlurView } from 'expo-blur';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { apiRequest } from '../../src/lib/api';
import { useBusTrips } from '../../src/lib/bus';
import { RouteMap } from '../../src/components/RouteMap';
import { useRequestFormStore } from '../../src/store/requestForm';
import {
  RequestScreen,
  SectionLabel,
  requestColors,
} from '../../src/components/request/PaperRequestFlow';
import { BusTripResultRow } from '../../src/components/BusTripResultRow';
import { TripResultRow } from '../../src/components/TripResultRow';

type RideResult = {
  id: string;
  originCity: string;
  destinationCity: string;
  originCoords: { latitude: number; longitude: number };
  destinationCoords: { latitude: number; longitude: number };
  routeCoordinates?: Array<{ latitude: number; longitude: number }>;
  departureAt: string;
  seatPriceArsCents: number;
  luggageCapacity: {
    small: number;
    medium: number;
    large: number;
  };
  driverId?: string;
  driverInitials?: string;
  driverName?: string;
  driverRating?: number;
  availableSeats?: number;
  duration?: string;
};

type ResultsFilter = 'price' | 'departure';
type ResultItem =
  | { type: 'car'; item: RideResult; sortPriceArsCents: number; departureAt: string }
  | { type: 'bus'; item: BusTripSummary; sortPriceArsCents: number; departureAt: string };

function getDepartureTimestamp(departureAt: string): number {
  const timestamp = new Date(departureAt).getTime();

  return Number.isNaN(timestamp) ? Number.MAX_SAFE_INTEGER : timestamp;
}

function sortRides(rides: RideResult[], filter: ResultsFilter): RideResult[] {
  return [...rides].sort((left, right) => {
    if (filter === 'price') {
      return left.seatPriceArsCents - right.seatPriceArsCents;
    }

    return getDepartureTimestamp(left.departureAt) - getDepartureTimestamp(right.departureAt);
  });
}

function getBusLowestPriceArsCents(trip: BusTripSummary): number {
  return Math.min(...trip.seatPrices.map((seatPrice) => seatPrice.priceArsCents));
}

function sortBusTrips(trips: BusTripSummary[], filter: ResultsFilter): BusTripSummary[] {
  return [...trips].sort((left, right) => {
    if (filter === 'price') {
      return getBusLowestPriceArsCents(left) - getBusLowestPriceArsCents(right);
    }

    return getDepartureTimestamp(left.departureAt) - getDepartureTimestamp(right.departureAt);
  });
}

export default function RequestResultsScreen(): JSX.Element {
  const router = useRouter();
  const {
    origin,
    destination,
    date,
    resultsMode,
    selectedTripId,
    selectedBusTripId,
    setResultsMode,
    setSelectedTripId,
    setSelectedBusTripId,
    setSelectedBusSeatTypeId,
    setSelectedBusSeatNumber,
  } = useRequestFormStore();
  const [selectedFilter, setSelectedFilter] = useState<ResultsFilter>('price');

  const ridesQuery = useQuery({
    queryKey: ['rides', 'list', origin, destination],
    queryFn: () => {
      const searchParams = new URLSearchParams();

      if (origin.trim()) {
        searchParams.set('origin', origin.trim());
      }

      if (destination.trim()) {
        searchParams.set('destination', destination.trim());
      }

      const search = searchParams.toString();

      return apiRequest<{
        items: RideResult[];
      }>(search ? `/rides?${search}` : '/rides');
    },
    enabled: resultsMode === 'all' || resultsMode === 'car',
  });
  const busTripsQuery = useBusTrips({
    origin,
    destination,
    date,
    enabled: resultsMode === 'all' || resultsMode === 'bus',
  });

  const rides = ridesQuery.data?.items ?? [];
  const sortedRides = sortRides(rides, selectedFilter);
  const busTrips = busTripsQuery.data?.items ?? [];
  const sortedBusTrips = sortBusTrips(busTrips, selectedFilter);
  const combinedResults = [
    ...sortedRides.map<ResultItem>((ride) => ({
      type: 'car',
      item: ride,
      sortPriceArsCents: ride.seatPriceArsCents,
      departureAt: ride.departureAt,
    })),
    ...sortedBusTrips.map<ResultItem>((trip) => ({
      type: 'bus',
      item: trip,
      sortPriceArsCents: getBusLowestPriceArsCents(trip),
      departureAt: trip.departureAt,
    })),
  ].sort((left, right) => {
    if (selectedFilter === 'departure') {
      return getDepartureTimestamp(left.departureAt) - getDepartureTimestamp(right.departureAt);
    }

    return left.sortPriceArsCents - right.sortPriceArsCents;
  });
  const selectedRide = sortedRides.find((ride) => ride.id === selectedTripId) ?? null;
  const featuredRide = selectedRide ?? sortedRides[0] ?? null;
  const selectedBusTrip = sortedBusTrips.find((trip) => trip.id === selectedBusTripId) ?? null;
  const activeItems =
    resultsMode === 'all' ? combinedResults : resultsMode === 'bus' ? sortedBusTrips : sortedRides;
  const isLoading =
    resultsMode === 'all'
      ? ridesQuery.isLoading || busTripsQuery.isLoading
      : resultsMode === 'bus'
        ? busTripsQuery.isLoading
        : ridesQuery.isLoading;
  const totalResults =
    resultsMode === 'all'
      ? combinedResults.length
      : resultsMode === 'bus'
        ? sortedBusTrips.length
        : sortedRides.length;
  const routeLabel = `${origin || 'Origen'} → ${destination || 'Destino'}`;
  const tripSummary = `${routeLabel} · ${date || 'Hoy'} · 1 asiento`;
  const selectedFilterLabel = selectedFilter === 'price' ? 'menor precio' : 'salida cercana';
  const contentTopSpacer = 58;

  if (!isLoading && activeItems.length === 0) {
    return (
      <View style={styles.screenFrame}>
        <RequestScreen scroll={false}>
          <View style={{ height: contentTopSpacer }} />

          <NoTripResultsState
            summary={tripSummary}
            onChangeSearch={() => router.replace('/request')}
          />
        </RequestScreen>
        <ResultsTranslucentHeader routeLabel={routeLabel} onBackPress={() => router.back()} />
      </View>
    );
  }

  return (
    <View style={styles.screenFrame}>
      <RequestScreen>
        <View style={{ height: contentTopSpacer }} />

        <View style={styles.titleGroup}>
          <Text style={styles.title}>
            {isLoading
              ? resultsMode === 'bus'
                ? 'Buscando pasajes'
                : 'Buscando viajes'
              : resultsMode === 'bus'
                ? `${totalResults} pasajes encontrados`
                : `${totalResults} viajes encontrados`}
          </Text>
          <Text style={styles.subtitle}>
            {date || 'Hoy'} · 1 asiento · ordenados por {selectedFilterLabel}.
          </Text>
        </View>

        <View style={styles.modeFilters}>
          <ResultsPill
            iconName="route"
            selected={resultsMode === 'all'}
            onPress={() => setResultsMode('all')}
          >
            Todos
          </ResultsPill>
          <ResultsPill
            iconName="car"
            selected={resultsMode === 'car'}
            onPress={() => setResultsMode('car')}
          >
            Autos
          </ResultsPill>
          <ResultsPill
            iconName="bus"
            selected={resultsMode === 'bus'}
            onPress={() => setResultsMode('bus')}
          >
            Bus
          </ResultsPill>
        </View>

        <View style={styles.filters}>
          <ResultsPill
            iconName="circleDollarSign"
            selected={selectedFilter === 'price'}
            onPress={() => setSelectedFilter('price')}
          >
            Menor precio
          </ResultsPill>
          <ResultsPill
            iconName="clock"
            selected={selectedFilter === 'departure'}
            onPress={() => setSelectedFilter('departure')}
          >
            Salida cercana
          </ResultsPill>
        </View>

        {resultsMode === 'car' ? (
          <View style={styles.mapPreview}>
            <RouteMap
              origin={featuredRide?.originCoords}
              destination={featuredRide?.destinationCoords}
              routeCoordinates={featuredRide?.routeCoordinates}
            />
          </View>
        ) : resultsMode === 'bus' ? (
          <View style={styles.busTerminalCard}>
            <View style={styles.busTerminalIcon}>
              <Text style={styles.busTerminalIconText}>BUS</Text>
            </View>
            <View style={styles.busTerminalCopy}>
              <Text style={styles.busTerminalTitle}>Terminales confirmadas</Text>
              <Text style={styles.busTerminalSubtitle}>
                {selectedBusTrip?.departureTerminal ??
                  sortedBusTrips[0]?.departureTerminal ??
                  'Terminal Retiro'}{' '}
                →{' '}
                {selectedBusTrip?.destinationTerminal ??
                  sortedBusTrips[0]?.destinationTerminal ??
                  'Terminal destino'}
              </Text>
            </View>
          </View>
        ) : null}

        <View style={styles.listHeader}>
          <SectionLabel>RESULTADOS</SectionLabel>
          <Text style={styles.listMeta}>Actualizado ahora</Text>
        </View>

        <View style={styles.resultsList}>
          {resultsMode === 'bus'
            ? sortedBusTrips.map((trip, index) => (
                <View key={trip.id} style={styles.resultListItem}>
                  <BusTripResultRow
                    trip={trip}
                    highlighted={index === 0}
                    onPress={() => {
                      setSelectedBusTripId(trip.id);
                      setSelectedBusSeatTypeId(trip.seatPrices[0]?.id ?? null);
                      setSelectedBusSeatNumber(null);
                      router.push(`/request/${trip.id}`);
                    }}
                  />
                </View>
              ))
            : resultsMode === 'car'
              ? sortedRides.map((ride, index) => (
                  <View key={ride.id} style={styles.resultListItem}>
                    <TripResultRow
                      ride={ride}
                      highlighted={index === 0}
                      onPress={() => {
                        setSelectedTripId(ride.id);
                        router.push(`/request/${ride.id}`);
                      }}
                      onDriverPress={() =>
                        router.push(`/profile/public-driver?id=${ride.driverId}`)
                      }
                    />
                  </View>
                ))
              : combinedResults.map((result, index) =>
                  result.type === 'bus' ? (
                    <View key={result.item.id} style={styles.resultListItem}>
                      <BusTripResultRow
                        trip={result.item}
                        highlighted={index === 0}
                        onPress={() => {
                          setSelectedBusTripId(result.item.id);
                          setSelectedBusSeatTypeId(result.item.seatPrices[0]?.id ?? null);
                          setSelectedBusSeatNumber(null);
                          router.push(`/request/${result.item.id}`);
                        }}
                      />
                    </View>
                  ) : (
                    <View key={result.item.id} style={styles.resultListItem}>
                      <TripResultRow
                        ride={result.item}
                        highlighted={index === 0}
                        onPress={() => {
                          setSelectedTripId(result.item.id);
                          router.push(`/request/${result.item.id}`);
                        }}
                        onDriverPress={() =>
                          router.push(`/profile/public-driver?id=${result.item.driverId}`)
                        }
                      />
                    </View>
                  ),
                )}
        </View>
      </RequestScreen>
      <ResultsTranslucentHeader routeLabel={routeLabel} onBackPress={() => router.back()} />
    </View>
  );
}

function ResultsTranslucentHeader({
  routeLabel,
  onBackPress,
}: {
  routeLabel: string;
  onBackPress: () => void;
}): JSX.Element {
  const insets = useSafeAreaInsets();

  return (
    <View pointerEvents="box-none" style={styles.headerLayer}>
      <View style={[styles.translucentHeader, { paddingTop: insets.top + 6 }]}>
        <BlurView intensity={42} tint="light" style={StyleSheet.absoluteFill} />
        <View pointerEvents="none" style={styles.headerTint} />
        <View pointerEvents="none" style={styles.headerBorder} />
        <View style={styles.headerContent}>
          <Pressable
            onPress={onBackPress}
            style={({ pressed }) => [styles.headerBackButton, getPressedFeedbackStyle(pressed)]}
            accessibilityLabel="Volver"
            accessibilityRole="button"
            hitSlop={10}
          >
            <Icon name="chevronLeft" size={22} color={requestColors.primary} strokeWidth={2.7} />
          </Pressable>
          <Text numberOfLines={1} style={styles.headerRouteLabel}>
            {routeLabel}
          </Text>
          <View style={styles.headerRightSpacer} />
        </View>
      </View>
    </View>
  );
}

function ResultsPill({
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
  return (
    <Pressable
      onPress={onPress}
      style={styles.resultPillHitArea}
      accessibilityRole="button"
      accessibilityState={{ selected }}
    >
      {({ pressed }) => (
        <View
          style={[
            styles.resultPillShell,
            selected ? styles.resultPillShellSelected : null,
            getPressedFeedbackStyle(pressed),
          ]}
        >
          <Icon name={iconName} size={17} color={requestColors.primary} strokeWidth={2.7} />
          <Text
            style={[styles.resultPillText, selected ? styles.resultPillTextSelected : null]}
            numberOfLines={1}
          >
            {children}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

function NoTripResultsState({
  summary,
  onChangeSearch,
}: {
  summary: string;
  onChangeSearch: () => void;
}): JSX.Element {
  return (
    <View style={styles.emptyState}>
      <View style={styles.emptyCopy}>
        <Text style={styles.emptyTitle}>No encontramos viajes</Text>
        <Text style={styles.emptySummary}>{summary}</Text>
      </View>

      <View style={styles.emptyMark}>
        <View style={styles.emptyMarkInner}>
          <View style={styles.emptyMarkDot} />
        </View>
      </View>

      <View style={styles.emptyActions}>
        <Pressable
          onPress={onChangeSearch}
          style={({ pressed }) => [styles.emptyPrimaryButton, getPressedFeedbackStyle(pressed)]}
          accessibilityRole="button"
        >
          <Text style={styles.emptyPrimaryText}>Cambiar búsqueda</Text>
        </Pressable>
        <View style={styles.emptySecondaryButton}>
          <Text style={styles.emptySecondaryText}>Avisarme si aparece un viaje</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screenFrame: {
    flex: 1,
    backgroundColor: requestColors.app,
  },
  headerLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    left: 0,
    zIndex: 30,
  },
  translucentHeader: {
    minHeight: 52,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    paddingBottom: 10,
    paddingHorizontal: 20,
  },
  headerContent: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerTint: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(248, 246, 240, 0.42)',
  },
  headerBorder: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    left: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255, 255, 255, 0.68)',
  },
  headerRouteLabel: {
    flex: 1,
    color: requestColors.primary,
    textAlign: 'center',
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '900',
  },
  headerBackButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(229, 227, 217, 0.82)',
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.86)',
  },
  headerRightSpacer: {
    width: 40,
    height: 40,
  },
  titleGroup: {
    gap: 6,
  },
  title: {
    color: requestColors.primary,
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '900',
  },
  subtitle: {
    color: requestColors.secondary,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '700',
  },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  modeFilters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  resultPillHitArea: {
    alignSelf: 'flex-start',
    borderRadius: 999,
  },
  resultPillShell: {
    minHeight: 46,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderWidth: 1.5,
    borderColor: requestColors.primary,
    borderRadius: 999,
    backgroundColor: requestColors.surface,
  },
  resultPillShellSelected: {
    borderColor: requestColors.primary,
    backgroundColor: requestColors.accent,
  },
  resultPillText: {
    color: requestColors.primary,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '900',
  },
  resultPillTextSelected: {
    color: requestColors.primary,
  },
  mapPreview: {
    height: 116,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 22,
    backgroundColor: requestColors.muted,
  },
  busTerminalCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 22,
    backgroundColor: requestColors.surface,
  },
  busTerminalIcon: {
    width: 50,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: requestColors.action,
  },
  busTerminalIconText: {
    color: requestColors.surface,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '900',
  },
  busTerminalCopy: {
    flex: 1,
    gap: 4,
  },
  busTerminalTitle: {
    color: requestColors.primary,
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '900',
  },
  busTerminalSubtitle: {
    color: requestColors.secondary,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700',
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  listMeta: {
    color: requestColors.tertiary,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
  },
  resultsList: {
    marginBottom: -14,
  },
  resultListItem: {
    marginBottom: 14,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 30,
    paddingBottom: 112,
  },
  emptyCopy: {
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: {
    maxWidth: 300,
    color: requestColors.primary,
    textAlign: 'center',
    fontSize: 32,
    lineHeight: 36,
    fontWeight: '900',
  },
  emptySummary: {
    color: requestColors.secondary,
    textAlign: 'center',
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '800',
  },
  emptyMark: {
    width: 156,
    height: 156,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: requestColors.accentBorder,
    borderRadius: 999,
    backgroundColor: requestColors.accent,
  },
  emptyMarkInner: {
    width: 58,
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: requestColors.action,
    borderRadius: 16,
  },
  emptyMarkDot: {
    width: 22,
    height: 22,
    borderWidth: 4,
    borderColor: requestColors.action,
    borderRadius: 999,
  },
  emptyActions: {
    width: '100%',
    gap: 10,
  },
  emptyPrimaryButton: {
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: requestColors.action,
  },
  emptyPrimaryText: {
    color: requestColors.surface,
    textAlign: 'center',
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '900',
  },
  emptySecondaryButton: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 16,
    backgroundColor: requestColors.surface,
  },
  emptySecondaryText: {
    color: requestColors.primary,
    textAlign: 'center',
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '900',
  },
});
