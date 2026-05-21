import { useQuery } from '@tanstack/react-query';
import type { LuggageCapacity } from '@car/shared';
import { Icon, type IconName } from '@car/ui';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { apiRequest } from '../../src/lib/api';
import { RouteMap } from '../../src/components/RouteMap';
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
  originCoords: { latitude: number; longitude: number };
  destinationCoords: { latitude: number; longitude: number };
  routeCoordinates?: Array<{ latitude: number; longitude: number }>;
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

type LuggageCapacityRow = {
  iconName: Extract<IconName, 'backpack' | 'briefcase' | 'luggage'>;
  label: string;
  value: string;
};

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

export default function RequestTripDetailScreen(): JSX.Element {
  const router = useRouter();
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const { setSelectedTripId } = useRequestFormStore();
  const baggageNavigationLockedRef = useRef(false);
  const [isOpeningBaggage, setIsOpeningBaggage] = useState(false);

  useFocusEffect(
    useCallback(() => {
      baggageNavigationLockedRef.current = false;
      setIsOpeningBaggage(false);
    }, []),
  );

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
  const luggageRows = getLuggageCapacityRows(ride.luggageCapacity);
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
  const driverProfileRoute = `/profile/public-driver?id=${ride.driverId ?? 'user-cecilia'}`;

  const handleRequestTrip = (): void => {
    if (baggageNavigationLockedRef.current) {
      return;
    }

    baggageNavigationLockedRef.current = true;
    setIsOpeningBaggage(true);
    setSelectedTripId(ride.id);
    router.push('/request/baggage');
  };

  return (
    <RequestScreen>
      <RequestHeader onBackPress={() => router.back()} />

      <View style={styles.titleGroup}>
        <Text style={styles.title}>{ride.driverName ?? 'Conductor'} puede llevarte</Text>
        <Text style={styles.subtitle}>
          {ride.originCity} a {ride.destinationCity}
        </Text>
      </View>

      <View style={styles.mapPreview}>
        <RouteMap
          origin={ride.originCoords}
          destination={ride.destinationCoords}
          routeCoordinates={ride.routeCoordinates}
        />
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

      <Pressable
        accessibilityRole="button"
        onPress={() => router.push(driverProfileRoute)}
        style={styles.driverCard}
      >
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
      </Pressable>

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
        <View style={styles.luggageSection}>
          <Text style={styles.luggageSectionTitle}>Equipaje disponible</Text>
          <View style={styles.luggageList}>
            {luggageRows.map((row) => (
              <View key={row.label} style={styles.luggageRow}>
                <View style={styles.luggageLabelGroup}>
                  <View style={styles.luggageIconSlot}>
                    <Icon
                      name={row.iconName}
                      size={17}
                      color={requestColors.primary}
                      strokeWidth={2.25}
                    />
                  </View>
                  <Text style={styles.luggageLabel}>{row.label}</Text>
                </View>
                <Text style={styles.luggageValue}>× {row.value}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>

      <View style={styles.actions}>
        <PrimaryButton onPress={handleRequestTrip} loading={isOpeningBaggage}>
          Solicitar este viaje
        </PrimaryButton>
        <SecondaryButton onPress={() => router.push(driverProfileRoute)}>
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
  luggageSection: {
    gap: 12,
  },
  luggageSectionTitle: {
    color: requestColors.secondary,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '500',
  },
  luggageList: {
    gap: 8,
  },
  luggageRow: {
    minHeight: 34,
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
    gap: 10,
  },
  luggageIconSlot: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 11,
    backgroundColor: requestColors.subtle,
    flexShrink: 0,
  },
  luggageLabel: {
    flex: 1,
    minWidth: 0,
    color: requestColors.primary,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '800',
  },
  luggageValue: {
    color: requestColors.primary,
    textAlign: 'right',
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '900',
    flexShrink: 0,
  },
  actions: {
    gap: 12,
  },
});
