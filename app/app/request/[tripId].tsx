import { useQuery } from '@tanstack/react-query';
import type { LuggageCapacity } from '@car/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { apiRequest } from '../../src/lib/api';
import { useRequestFormStore } from '../../src/store/requestForm';
import {
  InfoRow,
  PrimaryButton,
  RequestHeader,
  RequestScreen,
  SecondaryButton,
  requestColors,
} from '../../src/components/request/PaperRequestFlow';

type RideDetail = {
  id: string;
  originCity: string;
  destinationCity: string;
  departureAt: string;
  seatPriceArsCents: number;
  luggageCapacity: LuggageCapacity;
  driverId?: string;
  driverName?: string;
  driverInitials?: string;
  driverRating?: number;
  driverTripCount?: number;
  driverLocation?: string;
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

export default function RequestTripDetailScreen(): JSX.Element {
  const router = useRouter();
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const { setSelectedTripId } = useRequestFormStore();

  const { data, isLoading } = useQuery({
    queryKey: ['rides', tripId],
    queryFn: () =>
      apiRequest<{
        ride: RideDetail;
      }>(`/rides/${tripId}`),
    enabled: Boolean(tripId),
  });

  const ride = data?.ride;

  if (isLoading || !ride) {
    return (
      <RequestScreen centered>
        <Text style={styles.loadingText}>Cargando...</Text>
      </RequestScreen>
    );
  }

  const departure = new Date(ride.departureAt);
  const durationMinutes = Number.parseInt(ride.duration ?? '20', 10) || 20;
  const departureTime = departure.toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const arrivalTime = new Date(departure.getTime() + durationMinutes * 60000).toLocaleTimeString(
    'es-AR',
    {
      hour: '2-digit',
      minute: '2-digit',
    },
  );

  return (
    <RequestScreen>
      <RequestHeader
        onBackPress={() => router.push('/request/results')}
        rightSlot={
          <View style={styles.bestBadge}>
            <Text style={styles.bestBadgeText}>MEJOR</Text>
          </View>
        }
      />

      <View style={styles.titleGroup}>
        <Text style={styles.title}>{ride.driverName ?? 'Conductor'} puede llevarte</Text>
        <Text style={styles.subtitle}>
          {ride.originCity} a {ride.destinationCity}
        </Text>
      </View>

      <View style={styles.mapPreview}>
        <View style={styles.mapLine} />
        <View style={[styles.mapPin, styles.mapStartPin]} />
        <View style={[styles.mapPin, styles.mapEndPin]} />
      </View>

      <View style={styles.timeGrid}>
        <View style={styles.timeCell}>
          <Text style={styles.timeLabel}>SALE</Text>
          <Text style={styles.timeValue}>{departureTime}</Text>
        </View>
        <View style={styles.timeDivider} />
        <View style={styles.timeCell}>
          <Text style={styles.timeLabel}>LLEGA</Text>
          <Text style={styles.timeValue}>{arrivalTime}</Text>
        </View>
      </View>

      <View style={styles.driverCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{ride.driverInitials ?? 'CG'}</Text>
        </View>
        <View style={styles.driverTextGroup}>
          <Text style={styles.driverName}>{ride.driverName ?? 'Conductor'}</Text>
          <Text style={styles.driverMeta}>{ride.driverLocation ?? ride.originCity}</Text>
          <Text style={styles.driverTrust}>
            ★ {(ride.driverRating ?? 4.8).toFixed(1)} · {ride.driverTripCount ?? 34} viajes
          </Text>
        </View>
      </View>

      <View style={styles.noticeCard}>
        <Text style={styles.noticeText}>
          Los viajes de Car son una actividad no profesional y sin fines lucrativos.
        </Text>
      </View>

      <View style={styles.priceCard}>
        <InfoRow
          label="Total por pasajero"
          value={`ARS ${(ride.seatPriceArsCents / 100).toLocaleString('es-AR')}`}
        />
        <View style={styles.priceDivider} />
        <InfoRow label="Equipaje disponible" value={formatLuggageCapacity(ride.luggageCapacity)} />
      </View>

      <View style={styles.actions}>
        <PrimaryButton
          onPress={() => {
            setSelectedTripId(ride.id);
            router.push('/request/baggage');
          }}
        >
          Solicitar este viaje
        </PrimaryButton>
        <SecondaryButton
          onPress={() =>
            router.push(`/profile/public-driver?id=${ride.driverId ?? 'user-cecilia'}`)
          }
        >
          Ver perfil del conductor
        </SecondaryButton>
      </View>
    </RequestScreen>
  );
}

const styles = StyleSheet.create({
  loadingText: {
    color: requestColors.secondary,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '800',
  },
  bestBadge: {
    minWidth: 58,
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: requestColors.accent,
  },
  bestBadgeText: {
    color: requestColors.primary,
    fontSize: 11,
    lineHeight: 13,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  titleGroup: {
    gap: 8,
  },
  title: {
    color: requestColors.primary,
    fontSize: 29,
    lineHeight: 35,
    fontWeight: '900',
  },
  subtitle: {
    color: requestColors.secondary,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '700',
  },
  mapPreview: {
    height: 104,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 22,
    backgroundColor: requestColors.muted,
  },
  mapLine: {
    position: 'absolute',
    left: 36,
    right: 36,
    top: 52,
    height: 3,
    borderRadius: 999,
    backgroundColor: requestColors.surface,
    transform: [{ rotate: '-8deg' }],
  },
  mapPin: {
    position: 'absolute',
    top: 43,
    width: 20,
    height: 20,
    borderWidth: 4,
    borderColor: requestColors.surface,
    borderRadius: 999,
  },
  mapStartPin: {
    left: 56,
    backgroundColor: requestColors.action,
  },
  mapEndPin: {
    right: 56,
    backgroundColor: requestColors.accent,
  },
  timeGrid: {
    minHeight: 82,
    flexDirection: 'row',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 18,
    backgroundColor: requestColors.surface,
  },
  timeCell: {
    flex: 1,
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 16,
  },
  timeDivider: {
    width: 1,
    backgroundColor: requestColors.border,
  },
  timeLabel: {
    color: requestColors.tertiary,
    fontSize: 12,
    lineHeight: 14,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  timeValue: {
    color: requestColors.primary,
    fontSize: 22,
    lineHeight: 27,
    fontWeight: '900',
  },
  driverCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 78,
    height: 78,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: requestColors.action,
    borderRadius: 999,
    backgroundColor: requestColors.subtle,
  },
  avatarText: {
    color: requestColors.primary,
    fontSize: 27,
    lineHeight: 32,
    fontWeight: '900',
  },
  driverTextGroup: {
    flex: 1,
    gap: 5,
  },
  driverName: {
    color: requestColors.primary,
    fontSize: 24,
    lineHeight: 29,
    fontWeight: '900',
  },
  driverMeta: {
    color: requestColors.secondary,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
  },
  driverTrust: {
    color: requestColors.primary,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '900',
  },
  noticeCard: {
    padding: 14,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 18,
    backgroundColor: requestColors.subtle,
  },
  noticeText: {
    color: requestColors.secondary,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '800',
  },
  priceCard: {
    padding: 16,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 18,
    backgroundColor: requestColors.surface,
  },
  priceDivider: {
    height: 1,
    marginVertical: 12,
    backgroundColor: requestColors.border,
  },
  actions: {
    gap: 12,
  },
});
