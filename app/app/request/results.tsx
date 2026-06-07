import { useQuery } from '@tanstack/react-query';
import type { BusTripSummary, TripPreferences, VehicleSummary } from '@car/shared';
import { Icon, getPressedFeedbackStyle, type IconName } from '@car/ui';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppHeader } from '../../src/components/AppHeader';
import { apiRequest } from '../../src/lib/api';
import { useBusTrips } from '../../src/lib/bus';
import { RouteMap } from '../../src/components/RouteMap';
import { useRequestFormStore } from '../../src/store/requestForm';
import {
  RequestScreen,
  type RequestThemeColors,
  SectionLabel,
  requestColors,
  useRequestThemeColors,
} from '../../src/components/request/PaperRequestFlow';
import { BusTripResultRow } from '../../src/components/BusTripResultRow';
import { TripResultRow } from '../../src/components/TripResultRow';
import { useTranslation } from '../../src/i18n';
import { isStaticDemoMode } from '../../src/lib/demoMode';

type CarTripResult = {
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
  tripPreferences: TripPreferences;
  driverId?: string;
  driverInitials?: string;
  driverName?: string;
  driverRating?: number;
  vehicle?: VehicleSummary;
  availableSeats?: number;
  duration?: string;
};

type ResultsFilter = 'price' | 'departure';
type ResultItem =
  | { type: 'car'; item: CarTripResult; sortPriceArsCents: number; departureAt: string }
  | { type: 'bus'; item: BusTripSummary; sortPriceArsCents: number; departureAt: string };

function getDepartureTimestamp(departureAt: string): number {
  const timestamp = new Date(departureAt).getTime();

  return Number.isNaN(timestamp) ? Number.MAX_SAFE_INTEGER : timestamp;
}

function sortCarTrips(trips: CarTripResult[], filter: ResultsFilter): CarTripResult[] {
  return [...trips].sort((left, right) => {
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
  const { t } = useTranslation();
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
    setSelectedBusSeatNumbers,
  } = useRequestFormStore();
  const [selectedFilter, setSelectedFilter] = useState<ResultsFilter>('price');
  const isDemoMode = isStaticDemoMode();
  const colors = useRequestThemeColors();

  const carTripsQuery = useQuery({
    queryKey: ['trips', 'list', origin, destination],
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
        items: CarTripResult[];
      }>(search ? `/trips?${search}` : '/trips');
    },
    enabled: resultsMode === 'all' || resultsMode === 'car',
  });
  const busTripsQuery = useBusTrips({
    origin,
    destination,
    date,
    enabled: resultsMode === 'all' || resultsMode === 'bus',
  });

  const trips = carTripsQuery.data?.items ?? [];
  const sortedCarTrips = sortCarTrips(trips, selectedFilter);
  const busTrips = busTripsQuery.data?.items ?? [];
  const sortedBusTrips = sortBusTrips(busTrips, selectedFilter);
  const combinedResults = [
    ...sortedCarTrips.map<ResultItem>((trip) => ({
      type: 'car',
      item: trip,
      sortPriceArsCents: trip.seatPriceArsCents,
      departureAt: trip.departureAt,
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
  const selectedCarTrip = sortedCarTrips.find((trip) => trip.id === selectedTripId) ?? null;
  const featuredCarTrip = selectedCarTrip ?? sortedCarTrips[0] ?? null;
  const selectedBusTrip = sortedBusTrips.find((trip) => trip.id === selectedBusTripId) ?? null;
  const activeItems =
    resultsMode === 'all'
      ? combinedResults
      : resultsMode === 'bus'
        ? sortedBusTrips
        : sortedCarTrips;
  const isLoading =
    resultsMode === 'all'
      ? carTripsQuery.isLoading || busTripsQuery.isLoading
      : resultsMode === 'bus'
        ? busTripsQuery.isLoading
        : carTripsQuery.isLoading;
  const totalResults =
    resultsMode === 'all'
      ? combinedResults.length
      : resultsMode === 'bus'
        ? sortedBusTrips.length
        : sortedCarTrips.length;
  const routeLabel = `${origin || t('request.originFallback')} → ${
    destination || t('request.destinationFallback')
  }`;
  const tripSummary = t('request.resultsSummary', {
    route: routeLabel,
    date: date || t('common.today'),
    seats: 1,
  });
  const selectedFilterLabel =
    selectedFilter === 'price' ? t('request.filterCheapest') : t('request.filterSoonest');
  const contentTopSpacer = 58;

  if (!isLoading && activeItems.length === 0) {
    return (
      <View style={[styles.screenFrame, { backgroundColor: colors.app }]}>
        <RequestScreen scroll={false}>
          <View style={{ height: contentTopSpacer }} />

          <NoTripResultsState
            colors={colors}
            summary={tripSummary}
            onChangeSearch={() => router.replace('/request')}
            title={t('request.emptyResultsTitle')}
            changeSearchLabel={t('request.changeSearch')}
            notifyLabel={t('request.notifyWhenTripAppears')}
          />
        </RequestScreen>
        <ResultsTranslucentHeader routeLabel={routeLabel} onBackPress={() => router.back()} />
      </View>
    );
  }

  return (
    <View
      testID="request-results-screen"
      style={[styles.screenFrame, { backgroundColor: colors.app }]}
    >
      <RequestScreen>
        <View style={{ height: contentTopSpacer }} />

        <View style={styles.titleGroup}>
          <Text style={[styles.title, { color: colors.primary }]}>
            {isLoading
              ? resultsMode === 'bus'
                ? t('request.searchingBusTickets')
                : t('request.searchingTrips')
              : resultsMode === 'bus'
                ? t('request.busTicketsFound', { count: totalResults })
                : t('request.tripsFound', { count: totalResults })}
          </Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            {t('request.resultsSubtitle', {
              date: date || t('common.today'),
              seats: 1,
              filter: selectedFilterLabel,
            })}
          </Text>
        </View>

        <View style={styles.modeFilters}>
          <ResultsPill
            testID="request-results-filter-all"
            iconName="route"
            selected={resultsMode === 'all'}
            colors={colors}
            onPress={() => setResultsMode('all')}
          >
            {t('request.allResults')}
          </ResultsPill>
          <ResultsPill
            testID="request-results-filter-car"
            iconName="car"
            selected={resultsMode === 'car'}
            colors={colors}
            onPress={() => setResultsMode('car')}
          >
            {t('request.cars')}
          </ResultsPill>
          <ResultsPill
            testID="request-results-filter-bus"
            iconName="bus"
            selected={resultsMode === 'bus'}
            colors={colors}
            onPress={() => setResultsMode('bus')}
          >
            {t('request.bus')}
          </ResultsPill>
        </View>

        <View style={styles.filters}>
          <ResultsPill
            testID="request-results-sort-price"
            iconName="circleDollarSign"
            selected={selectedFilter === 'price'}
            colors={colors}
            onPress={() => setSelectedFilter('price')}
          >
            {t('request.filterCheapest')}
          </ResultsPill>
          <ResultsPill
            testID="request-results-sort-departure"
            iconName="clock"
            selected={selectedFilter === 'departure'}
            colors={colors}
            onPress={() => setSelectedFilter('departure')}
          >
            {t('request.filterSoonest')}
          </ResultsPill>
        </View>

        {resultsMode === 'car' ? (
          <View
            style={[
              styles.mapPreview,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            {isDemoMode ? (
              <DemoResultsRoutePreview
                colors={colors}
                eyebrow={t('request.estimatedRoute')}
                originLabel={featuredCarTrip?.originCity ?? (origin || t('request.originFallback'))}
                destinationLabel={
                  featuredCarTrip?.destinationCity ??
                  (destination || t('request.destinationFallback'))
                }
              />
            ) : (
              <RouteMap
                origin={featuredCarTrip?.originCoords}
                destination={featuredCarTrip?.destinationCoords}
                routeCoordinates={featuredCarTrip?.routeCoordinates}
              />
            )}
          </View>
        ) : resultsMode === 'bus' ? (
          <View
            style={[
              styles.busTerminalCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={[styles.busTerminalIcon, { backgroundColor: colors.action }]}>
              <Text style={[styles.busTerminalIconText, { color: colors.surface }]}>BUS</Text>
            </View>
            <View style={styles.busTerminalCopy}>
              <Text style={[styles.busTerminalTitle, { color: colors.primary }]}>
                {t('request.confirmedTerminals')}
              </Text>
              <Text style={[styles.busTerminalSubtitle, { color: colors.secondary }]}>
                {selectedBusTrip?.departureTerminal ??
                  sortedBusTrips[0]?.departureTerminal ??
                  t('request.defaultDepartureTerminal')}{' '}
                →{' '}
                {selectedBusTrip?.destinationTerminal ??
                  sortedBusTrips[0]?.destinationTerminal ??
                  t('request.defaultDestinationTerminal')}
              </Text>
            </View>
          </View>
        ) : null}

        <View style={styles.listHeader}>
          <SectionLabel>{t('request.resultsSection')}</SectionLabel>
          <Text style={[styles.listMeta, { color: colors.tertiary }]}>
            {t('request.updatedNow')}
          </Text>
        </View>

        <View style={styles.resultsList}>
          {resultsMode === 'bus'
            ? sortedBusTrips.map((trip, index) => (
                <View key={trip.id} style={styles.resultListItem}>
                  <BusTripResultRow
                    testID={`request-result-bus-${trip.id}`}
                    trip={trip}
                    highlighted={index === 0}
                    onPress={() => {
                      setSelectedBusTripId(trip.id);
                      setSelectedBusSeatTypeId(trip.seatPrices[0]?.id ?? null);
                      setSelectedBusSeatNumbers([]);
                      router.push(`/request/trips/${trip.id}`);
                    }}
                  />
                </View>
              ))
            : resultsMode === 'car'
              ? sortedCarTrips.map((trip, index) => (
                  <View key={trip.id} style={styles.resultListItem}>
                    <TripResultRow
                      testID={`request-result-car-${trip.id}`}
                      trip={trip}
                      highlighted={index === 0}
                      onPress={() => {
                        setSelectedTripId(trip.id);
                        router.push(`/request/trips/${trip.id}`);
                      }}
                      onDriverPress={() =>
                        router.push(`/profile/public-driver?id=${trip.driverId}`)
                      }
                    />
                  </View>
                ))
              : combinedResults.map((result, index) =>
                  result.type === 'bus' ? (
                    <View key={result.item.id} style={styles.resultListItem}>
                      <BusTripResultRow
                        testID={`request-result-bus-${result.item.id}`}
                        trip={result.item}
                        highlighted={index === 0}
                        onPress={() => {
                          setSelectedBusTripId(result.item.id);
                          setSelectedBusSeatTypeId(result.item.seatPrices[0]?.id ?? null);
                          setSelectedBusSeatNumbers([]);
                          router.push(`/request/trips/${result.item.id}`);
                        }}
                      />
                    </View>
                  ) : (
                    <View key={result.item.id} style={styles.resultListItem}>
                      <TripResultRow
                        testID={`request-result-car-${result.item.id}`}
                        trip={result.item}
                        highlighted={index === 0}
                        onPress={() => {
                          setSelectedTripId(result.item.id);
                          router.push(`/request/trips/${result.item.id}`);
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
  return <AppHeader title={routeLabel} onBackPress={onBackPress} floating safeAreaTop />;
}

function DemoResultsRoutePreview({
  colors,
  eyebrow,
  originLabel,
  destinationLabel,
}: {
  colors: RequestThemeColors;
  eyebrow: string;
  originLabel: string;
  destinationLabel: string;
}): JSX.Element {
  return (
    <View style={[styles.demoRoutePreview, { backgroundColor: colors.surface }]}>
      <View style={styles.demoRouteCopy}>
        <Text style={[styles.demoRouteEyebrow, { color: colors.tertiary }]}>{eyebrow}</Text>
        <Text style={[styles.demoRouteTitle, { color: colors.primary }]} numberOfLines={1}>
          {originLabel} → {destinationLabel}
        </Text>
      </View>
      <View style={styles.demoRouteLineWrap}>
        <View style={[styles.demoRouteLine, { backgroundColor: colors.action }]} />
        <View
          style={[
            styles.demoRoutePoint,
            styles.demoRouteOriginPoint,
            { backgroundColor: colors.surface, borderColor: colors.action },
          ]}
        />
        <View
          style={[
            styles.demoRoutePoint,
            styles.demoRouteDestinationPoint,
            { backgroundColor: colors.accent, borderColor: colors.action },
          ]}
        />
      </View>
    </View>
  );
}

function ResultsPill({
  testID,
  iconName,
  selected,
  colors,
  onPress,
  children,
}: {
  testID?: string;
  iconName: IconName;
  selected: boolean;
  colors: RequestThemeColors;
  onPress: () => void;
  children: string;
}): JSX.Element {
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      style={styles.resultPillHitArea}
      accessibilityRole="button"
      accessibilityState={{ selected }}
    >
      {({ pressed }) => (
        <View
          style={[
            styles.resultPillShell,
            {
              backgroundColor: selected ? colors.accent : colors.surface,
              borderColor: selected ? colors.primary : colors.border,
            },
            selected ? styles.resultPillShellSelected : null,
            getPressedFeedbackStyle(pressed),
          ]}
        >
          <Icon
            name={iconName}
            size={13}
            color={selected ? colors.accentText : colors.primary}
            preserveColor
            strokeWidth={2.6}
          />
          <Text
            style={[
              styles.resultPillText,
              { color: selected ? colors.accentText : colors.primary },
              selected ? styles.resultPillTextSelected : null,
            ]}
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
  colors,
  summary,
  onChangeSearch,
  title,
  changeSearchLabel,
  notifyLabel,
}: {
  colors: RequestThemeColors;
  summary: string;
  onChangeSearch: () => void;
  title: string;
  changeSearchLabel: string;
  notifyLabel: string;
}): JSX.Element {
  return (
    <View style={styles.emptyState}>
      <View style={styles.emptyCopy}>
        <Text style={[styles.emptyTitle, { color: colors.primary }]}>{title}</Text>
        <Text style={[styles.emptySummary, { color: colors.secondary }]}>{summary}</Text>
      </View>

      <View
        style={[
          styles.emptyMark,
          { backgroundColor: colors.accent, borderColor: colors.accentBorder },
        ]}
      >
        <View style={[styles.emptyMarkInner, { borderColor: colors.action }]}>
          <View style={[styles.emptyMarkDot, { borderColor: colors.action }]} />
        </View>
      </View>

      <View style={styles.emptyActions}>
        <Pressable
          onPress={onChangeSearch}
          style={({ pressed }) => [
            styles.emptyPrimaryButton,
            { backgroundColor: colors.action },
            getPressedFeedbackStyle(pressed),
          ]}
          accessibilityRole="button"
        >
          <Text style={[styles.emptyPrimaryText, { color: colors.surface }]}>
            {changeSearchLabel}
          </Text>
        </Pressable>
        <View
          style={[
            styles.emptySecondaryButton,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.emptySecondaryText, { color: colors.primary }]}>{notifyLabel}</Text>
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
  resultPillShellSelected: {
    borderColor: requestColors.primary,
    backgroundColor: requestColors.accent,
  },
  resultPillText: {
    color: requestColors.primary,
    fontSize: 12,
    lineHeight: 15,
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
    backgroundColor: requestColors.surface,
  },
  demoRoutePreview: {
    flex: 1,
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: requestColors.surface,
  },
  demoRouteCopy: {
    gap: 3,
  },
  demoRouteEyebrow: {
    color: requestColors.tertiary,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  demoRouteTitle: {
    color: requestColors.primary,
    fontSize: 15,
    lineHeight: 19,
    fontWeight: '900',
  },
  demoRouteLineWrap: {
    height: 42,
    justifyContent: 'center',
    paddingHorizontal: 22,
  },
  demoRouteLine: {
    height: 4,
    borderRadius: 999,
    backgroundColor: requestColors.action,
  },
  demoRoutePoint: {
    position: 'absolute',
    top: 11,
    width: 20,
    height: 20,
    borderWidth: 5,
    borderRadius: 999,
    backgroundColor: requestColors.surface,
    borderColor: requestColors.action,
  },
  demoRouteOriginPoint: {
    left: 18,
  },
  demoRouteDestinationPoint: {
    right: 18,
    backgroundColor: requestColors.accent,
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
    borderWidth: 3,
    borderColor: requestColors.action,
    borderRadius: 16,
  },
  emptyMarkDot: {
    width: 22,
    height: 22,
    borderWidth: 3,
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
