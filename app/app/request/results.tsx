import { useQuery } from '@tanstack/react-query';
import type { LuggageCapacity } from '@car/shared';
import { Icon, type IconName } from '@car/ui';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { apiRequest } from '../../src/lib/api';
import { RouteMap } from '../../src/components/RouteMap';
import { useRequestFormStore } from '../../src/store/requestForm';
import {
  RequestHeader,
  RequestScreen,
  SectionLabel,
  SelectionChip,
  requestColors,
} from '../../src/components/request/PaperRequestFlow';

type RideResult = {
  id: string;
  originCity: string;
  destinationCity: string;
  originCoords: { latitude: number; longitude: number };
  destinationCoords: { latitude: number; longitude: number };
  routeCoordinates?: Array<{ latitude: number; longitude: number }>;
  departureAt: string;
  seatPriceArsCents: number;
  luggageCapacity: LuggageCapacity;
  driverId?: string;
  driverInitials?: string;
  driverName?: string;
  driverRating?: number;
  availableSeats?: number;
  duration?: string;
};

type LuggageCapacityRow = {
  iconName: Extract<IconName, 'backpack' | 'briefcase' | 'luggage'>;
  label: string;
  value: string;
};

type ResultsFilter = 'best' | 'price' | 'departure';

function getLuggageCapacityRows(luggageCapacity: LuggageCapacity): LuggageCapacityRow[] {
  const rows: LuggageCapacityRow[] = [];

  if (luggageCapacity.small > 0) {
    rows.push({ iconName: 'backpack', label: 'Chico', value: `${luggageCapacity.small}` });
  }

  if (luggageCapacity.medium > 0) {
    rows.push({ iconName: 'briefcase', label: 'Mediano', value: `${luggageCapacity.medium}` });
  }

  if (luggageCapacity.large > 0) {
    rows.push({ iconName: 'luggage', label: 'Grande', value: `${luggageCapacity.large}` });
  }

  return rows.length > 0 ? rows : [{ iconName: 'backpack', label: 'Sin equipaje', value: '0' }];
}

function formatLuggageCapacitySummary(rows: LuggageCapacityRow[]): string {
  if (rows.length === 1 && rows[0]?.value === '0') {
    return rows[0].label;
  }

  return rows.map((row) => `${row.label} × ${row.value}`).join(' · ');
}

function formatRideClockTime(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '--:--';
  }

  return `${date.getHours().toString().padStart(2, '0')}:${date
    .getMinutes()
    .toString()
    .padStart(2, '0')}`;
}

function getDurationMinutes(duration: string | undefined): number {
  const parsed = Number.parseInt(duration ?? '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 20;
}

function getDepartureTimestamp(departureAt: string): number {
  const timestamp = new Date(departureAt).getTime();

  return Number.isNaN(timestamp) ? Number.MAX_SAFE_INTEGER : timestamp;
}

function sortRides(rides: RideResult[], filter: ResultsFilter): RideResult[] {
  if (filter === 'best') {
    return rides;
  }

  return [...rides].sort((left, right) => {
    if (filter === 'price') {
      return left.seatPriceArsCents - right.seatPriceArsCents;
    }

    return getDepartureTimestamp(left.departureAt) - getDepartureTimestamp(right.departureAt);
  });
}

export default function RequestResultsScreen(): JSX.Element {
  const router = useRouter();
  const { origin, destination, date, selectedTripId, setSelectedTripId } = useRequestFormStore();
  const [selectedFilter, setSelectedFilter] = useState<ResultsFilter>('best');

  const { data, isLoading } = useQuery({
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
  });

  const rides = data?.items ?? [];
  const sortedRides = sortRides(rides, selectedFilter);
  const selectedRide = sortedRides.find((ride) => ride.id === selectedTripId) ?? null;
  const featuredRide = selectedRide ?? sortedRides[0] ?? null;
  const activeRideId = selectedRide?.id ?? sortedRides[0]?.id ?? null;
  const routeLabel = `${origin || 'Origen'} → ${destination || 'Destino'}`;
  const tripSummary = `${routeLabel} · ${date || 'Hoy'} · 1 asiento`;
  const selectedFilterLabel =
    selectedFilter === 'best'
      ? 'mejor opción'
      : selectedFilter === 'price'
        ? 'menor precio'
        : 'salida cercana';

  if (!isLoading && sortedRides.length === 0) {
    return (
      <RequestScreen scroll={false}>
        <RequestHeader centerLabel={routeLabel} onBackPress={() => router.back()} />

        <NoTripResultsState
          summary={tripSummary}
          onChangeSearch={() => router.replace('/request')}
        />
      </RequestScreen>
    );
  }

  return (
    <RequestScreen>
      <RequestHeader centerLabel={routeLabel} onBackPress={() => router.back()} />

      <View style={styles.titleGroup}>
        <Text style={styles.title}>
          {isLoading ? 'Buscando viajes' : `${sortedRides.length} viajes encontrados`}
        </Text>
        <Text style={styles.subtitle}>
          {date || 'Hoy'} · 1 asiento · ordenados por {selectedFilterLabel}.
        </Text>
      </View>

      <View style={styles.filters}>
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

      <View style={styles.mapPreview}>
        <RouteMap
          origin={featuredRide?.originCoords}
          destination={featuredRide?.destinationCoords}
          routeCoordinates={featuredRide?.routeCoordinates}
        />
      </View>

      <View style={styles.listHeader}>
        <SectionLabel>RESULTADOS</SectionLabel>
        <Text style={styles.listMeta}>Actualizado ahora</Text>
      </View>

      <View style={styles.resultsList}>
        {sortedRides.map((ride, index) => (
          <TripResultRow
            key={ride.id}
            ride={ride}
            highlighted={index === 0}
            selected={ride.id === activeRideId}
            onPress={() => {
              setSelectedTripId(ride.id);
              router.push(`/request/${ride.id}`);
            }}
            onDriverPress={() => router.push(`/profile/public-driver?id=${ride.driverId}`)}
          />
        ))}
      </View>
    </RequestScreen>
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
          style={styles.emptyPrimaryButton}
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

function getDriverFirstName(driverName: string | undefined): string {
  const firstName = driverName?.trim().split(/\s+/)[0];

  return firstName && firstName.length > 0 ? firstName : 'Conductor';
}

function TripResultRow({
  ride,
  highlighted,
  selected,
  onPress,
  onDriverPress,
}: {
  ride: RideResult;
  highlighted: boolean;
  selected: boolean;
  onPress: () => void;
  onDriverPress: () => void;
}): JSX.Element {
  const { width } = useWindowDimensions();
  const departure = new Date(ride.departureAt);
  const durationMinutes = getDurationMinutes(ride.duration);
  const departureTime = formatRideClockTime(ride.departureAt);
  const luggageRows = getLuggageCapacityRows(ride.luggageCapacity);
  const luggageSummary = formatLuggageCapacitySummary(luggageRows);
  const showsInlineLuggage = width < 640;
  const arrivalTime = formatRideClockTime(
    Number.isNaN(departure.getTime())
      ? ride.departureAt
      : new Date(departure.getTime() + durationMinutes * 60000).toISOString(),
  );

  return (
    <Pressable
      onPress={onPress}
      style={[styles.resultCard, highlighted ? styles.resultCardHighlighted : null]}
    >
      <View
        style={[styles.selectionIndicator, selected ? styles.selectionIndicatorSelected : null]}
      >
        {selected ? <View style={styles.selectionIndicatorDot} /> : null}
      </View>

      <View style={styles.resultTop}>
        <View style={styles.timeColumn}>
          <Text style={styles.timeText}>{departureTime}</Text>
          <Text style={styles.durationText}>{durationMinutes}m</Text>
          <Text style={styles.timeText}>{arrivalTime}</Text>
        </View>
        <View style={styles.routeRail}>
          <View style={styles.routeDot} />
          <View style={styles.routeStem} />
          <View style={styles.routeDot} />
        </View>
        <View style={styles.routeColumn}>
          <Text style={styles.routeCity} numberOfLines={1}>
            {ride.originCity}
          </Text>
          <Text style={styles.routeCity} numberOfLines={1}>
            {ride.destinationCity}
          </Text>
        </View>
      </View>

      <View style={styles.priceRow}>
        <View style={styles.pricePill}>
          <Text style={styles.pricePillText} numberOfLines={1}>
            ARS {(ride.seatPriceArsCents / 100).toLocaleString('es-AR')}
          </Text>
        </View>
      </View>
      <Pressable
        accessibilityRole={ride.driverId ? 'button' : undefined}
        disabled={!ride.driverId}
        onPress={(event) => {
          event.stopPropagation();
          onDriverPress();
        }}
        style={styles.driverRow}
      >
        <View style={styles.driverAvatar}>
          <Text style={styles.driverAvatarText}>{ride.driverInitials ?? 'C'}</Text>
        </View>
        <Text style={styles.driverName} numberOfLines={1}>
          {getDriverFirstName(ride.driverName)}
        </Text>
        <View style={styles.driverMetaPill}>
          <Icon name="star" size={13} color={requestColors.primary} strokeWidth={2.4} />
          <Text style={styles.driverMetaText}>{(ride.driverRating ?? 4.8).toFixed(1)}</Text>
        </View>
        <View style={styles.driverMetaPill}>
          <Icon name="user" size={13} color={requestColors.primary} strokeWidth={2.4} />
          <Text style={styles.driverMetaText}>{ride.availableSeats ?? 2}</Text>
        </View>
      </Pressable>
      {showsInlineLuggage ? (
        <View style={styles.luggageInlineRow}>
          <View style={styles.luggageIconSlot}>
            <Icon name="luggage" size={15} color={requestColors.primary} strokeWidth={2.2} />
          </View>
          <Text style={styles.luggageSummaryText} numberOfLines={1}>
            {luggageSummary}
          </Text>
        </View>
      ) : (
        <View style={styles.luggageList}>
          {luggageRows.map((row) => (
            <View key={row.label} style={styles.luggageRow}>
              <View style={styles.luggageLabelGroup}>
                <View style={styles.luggageIconSlot}>
                  <Icon
                    name={row.iconName}
                    size={15}
                    color={requestColors.primary}
                    strokeWidth={2.2}
                  />
                </View>
                <Text style={styles.luggageLabel} numberOfLines={1}>
                  {row.label}
                </Text>
              </View>
              <Text style={styles.luggageValue} numberOfLines={1}>
                × {row.value}
              </Text>
            </View>
          ))}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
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
  mapPreview: {
    height: 116,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 22,
    backgroundColor: requestColors.muted,
  },
  mapLine: {
    position: 'absolute',
    left: 42,
    right: 42,
    top: 58,
    height: 3,
    borderRadius: 999,
    backgroundColor: requestColors.surface,
    transform: [{ rotate: '-7deg' }],
  },
  mapPin: {
    position: 'absolute',
    top: 49,
    width: 20,
    height: 20,
    borderWidth: 4,
    borderColor: requestColors.surface,
    borderRadius: 999,
  },
  mapStartPin: {
    left: 58,
    backgroundColor: requestColors.action,
  },
  mapEndPin: {
    right: 58,
    backgroundColor: requestColors.accent,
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
    gap: 12,
  },
  selectionIndicator: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: requestColors.action,
    borderRadius: 999,
    backgroundColor: requestColors.surface,
  },
  selectionIndicatorSelected: {
    backgroundColor: requestColors.action,
  },
  selectionIndicatorDot: {
    width: 8,
    height: 8,
    borderRadius: 999,
    backgroundColor: requestColors.surface,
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
  resultCard: {
    position: 'relative',
    gap: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 20,
    backgroundColor: requestColors.surface,
    shadowColor: requestColors.action,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.04,
    shadowRadius: 18,
    elevation: 2,
  },
  resultCardHighlighted: {
    borderColor: requestColors.action,
  },
  resultTop: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 10,
  },
  timeColumn: {
    width: 64,
    alignItems: 'flex-end',
    flexShrink: 0,
    gap: 2,
  },
  timeText: {
    width: 62,
    paddingRight: 2,
    color: requestColors.primary,
    textAlign: 'right',
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  durationText: {
    width: 62,
    paddingRight: 2,
    color: requestColors.tertiary,
    textAlign: 'right',
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  routeRail: {
    width: 16,
    alignItems: 'center',
    paddingTop: 4,
    flexShrink: 0,
  },
  routeDot: {
    width: 11,
    height: 11,
    borderWidth: 3,
    borderColor: requestColors.action,
    borderRadius: 999,
    backgroundColor: requestColors.surface,
  },
  routeStem: {
    width: 2,
    height: 42,
    backgroundColor: requestColors.action,
  },
  routeColumn: {
    flex: 1,
    justifyContent: 'space-between',
    height: 70,
    minWidth: 0,
  },
  routeCity: {
    color: requestColors.primary,
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '900',
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
  },
  pricePill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: requestColors.primary,
  },
  pricePillText: {
    color: requestColors.surface,
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '900',
  },
  driverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  driverAvatar: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 999,
    backgroundColor: requestColors.subtle,
    flexShrink: 0,
  },
  driverAvatarText: {
    color: requestColors.primary,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '900',
  },
  driverName: {
    flex: 1,
    minWidth: 0,
    color: requestColors.primary,
    fontSize: 15,
    lineHeight: 19,
    fontWeight: '900',
  },
  driverMetaPill: {
    minWidth: 48,
    height: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 7,
    borderRadius: 999,
    backgroundColor: requestColors.muted,
    flexShrink: 0,
  },
  driverMetaText: {
    color: requestColors.primary,
    fontSize: 12,
    lineHeight: 14,
    fontWeight: '900',
  },
  luggageList: {
    gap: 6,
    paddingTop: 2,
  },
  luggageInlineRow: {
    minHeight: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 2,
  },
  luggageRow: {
    minHeight: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  luggageLabelGroup: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  luggageIconSlot: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 9,
    backgroundColor: requestColors.subtle,
    flexShrink: 0,
  },
  luggageLabel: {
    flex: 1,
    minWidth: 0,
    color: requestColors.secondary,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
  luggageValue: {
    color: requestColors.primary,
    textAlign: 'right',
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '900',
    flexShrink: 0,
  },
  luggageSummaryText: {
    flex: 1,
    minWidth: 0,
    color: requestColors.secondary,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: requestColors.accent,
  },
  badgeText: {
    color: requestColors.primary,
    fontSize: 12,
    lineHeight: 14,
    fontWeight: '900',
  },
  badgeMuted: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: requestColors.muted,
  },
  badgeMutedText: {
    color: requestColors.secondary,
    fontSize: 12,
    lineHeight: 14,
    fontWeight: '800',
  },
});
