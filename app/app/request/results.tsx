import { useQuery } from '@tanstack/react-query';
import type { LuggageCapacity } from '@car/shared';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { apiRequest } from '../../src/lib/api';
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
  departureAt: string;
  seatPriceArsCents: number;
  luggageCapacity: LuggageCapacity;
  driverName?: string;
  driverRating?: number;
  availableSeats?: number;
  duration?: string;
};

function formatLuggageCapacity(luggageCapacity: LuggageCapacity): string {
  const labels = [
    luggageCapacity.small > 0 ? `${luggageCapacity.small} chico` : null,
    luggageCapacity.medium > 0 ? `${luggageCapacity.medium} mediano` : null,
    luggageCapacity.large > 0 ? `${luggageCapacity.large} grande` : null,
  ].filter(Boolean);

  return labels.length > 0 ? labels.join(' · ') : 'Sin equipaje';
}

export default function RequestResultsScreen(): JSX.Element {
  const router = useRouter();
  const { origin, destination, date } = useRequestFormStore();

  const { data, isLoading } = useQuery({
    queryKey: ['rides', 'list'],
    queryFn: () =>
      apiRequest<{
        items: RideResult[];
      }>('/rides'),
  });

  const rides = data?.items ?? [];
  const routeLabel = `${origin || 'Origen'} → ${destination || 'Destino'}`;

  return (
    <RequestScreen>
      <RequestHeader
        centerLabel={routeLabel}
        onBackPress={() => router.push('/request/destination')}
      />

      <View style={styles.titleGroup}>
        <Text style={styles.title}>
          {isLoading ? 'Buscando viajes' : `${rides.length} viajes encontrados`}
        </Text>
        <Text style={styles.subtitle}>
          {date || 'Hoy'} · 1 asiento · ordenados por mejor opción.
        </Text>
      </View>

      <View style={styles.filters}>
        <SelectionChip selected>Mejor opción</SelectionChip>
        <SelectionChip>Menor precio</SelectionChip>
        <SelectionChip>Salida cercana</SelectionChip>
      </View>

      <View style={styles.mapPreview}>
        <View style={styles.mapLine} />
        <View style={[styles.mapPin, styles.mapStartPin]} />
        <View style={[styles.mapPin, styles.mapEndPin]} />
      </View>

      <View style={styles.listHeader}>
        <SectionLabel>RESULTADOS</SectionLabel>
        <Text style={styles.listMeta}>Actualizado ahora</Text>
      </View>

      <View style={styles.resultsList}>
        {rides.map((ride, index) => (
          <TripResultRow
            key={ride.id}
            ride={ride}
            highlighted={index === 0}
            onPress={() => router.push(`/request/${ride.id}`)}
          />
        ))}
        {!isLoading && rides.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No hay viajes para esta ruta</Text>
            <Text style={styles.emptyText}>
              Probá otra hora o revisá el destino para ver más opciones disponibles.
            </Text>
          </View>
        ) : null}
      </View>
    </RequestScreen>
  );
}

function TripResultRow({
  ride,
  highlighted,
  onPress,
}: {
  ride: RideResult;
  highlighted: boolean;
  onPress: () => void;
}): JSX.Element {
  const departure = new Date(ride.departureAt);
  const departureTime = departure.toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const durationMinutes = Number.parseInt(ride.duration ?? '20', 10) || 20;
  const arrivalTime = new Date(departure.getTime() + durationMinutes * 60000).toLocaleTimeString(
    'es-AR',
    {
      hour: '2-digit',
      minute: '2-digit',
    },
  );

  return (
    <Pressable
      onPress={onPress}
      style={[styles.resultCard, highlighted ? styles.resultCardHighlighted : null]}
    >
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
          <Text style={styles.routeCity}>{ride.originCity}</Text>
          <Text style={styles.routeCity}>{ride.destinationCity}</Text>
        </View>
        <Text style={styles.priceText}>
          ARS {(ride.seatPriceArsCents / 100).toLocaleString('es-AR')}
        </Text>
      </View>
      <View style={styles.driverRow}>
        <Text style={styles.driverName}>{ride.driverName ?? 'Conductor'}</Text>
        <View style={styles.driverBadges}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>★ {(ride.driverRating ?? 4.8).toFixed(1)}</Text>
          </View>
          <View style={styles.badgeMuted}>
            <Text style={styles.badgeMutedText}>
              {ride.availableSeats ?? 2} asiento{(ride.availableSeats ?? 2) > 1 ? 's' : ''}
            </Text>
          </View>
        </View>
      </View>
      <Text style={styles.luggageText}>{formatLuggageCapacity(ride.luggageCapacity)}</Text>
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
  resultCard: {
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
    gap: 10,
  },
  timeColumn: {
    width: 58,
    alignItems: 'flex-end',
    gap: 2,
  },
  timeText: {
    color: requestColors.primary,
    fontSize: 17,
    lineHeight: 21,
    fontWeight: '900',
  },
  durationText: {
    color: requestColors.tertiary,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
  },
  routeRail: {
    width: 16,
    alignItems: 'center',
    paddingTop: 4,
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
  },
  routeCity: {
    color: requestColors.primary,
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '900',
  },
  priceText: {
    color: requestColors.primary,
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '900',
  },
  driverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  luggageText: {
    color: requestColors.secondary,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
  driverName: {
    flex: 1,
    color: requestColors.primary,
    fontSize: 15,
    lineHeight: 19,
    fontWeight: '900',
  },
  driverBadges: {
    flexDirection: 'row',
    gap: 6,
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
  emptyCard: {
    gap: 6,
    padding: 18,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 20,
    backgroundColor: requestColors.surface,
  },
  emptyTitle: {
    color: requestColors.primary,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '900',
  },
  emptyText: {
    color: requestColors.secondary,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
});
