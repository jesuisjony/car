import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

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

type ResultsFilter = 'best' | 'price' | 'departure';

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
