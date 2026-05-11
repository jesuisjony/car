import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton, SecondaryButton } from '@car/ui';

import { apiRequest } from '../../src/lib/api';
import { useRequestFormStore } from '../../src/store/requestForm';
import { useQuery } from '@tanstack/react-query';

export default function RequestTripDetailScreen(): JSX.Element {
  const router = useRouter();
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const insets = useSafeAreaInsets();
  const { setSelectedTripId } = useRequestFormStore();

  const { data, isLoading } = useQuery({
    queryKey: ['rides', tripId],
    queryFn: () =>
      apiRequest<{
        ride: {
          id: string;
          originCity: string;
          destinationCity: string;
          departureAt: string;
          seatPriceArsCents: number;
          driverId?: string;
          driverName?: string;
          driverInitials?: string;
          driverRating?: number;
          driverTripCount?: number;
          driverLocation?: string;
          duration?: string;
        };
      }>(`/rides/${tripId}`),
    enabled: Boolean(tripId),
  });

  const ride = data?.ride;

  if (isLoading || !ride) {
    return (
      <View
        className="flex-1 items-center justify-center bg-cream-50"
        style={{ paddingTop: insets.top + 24 }}
      >
        <Text
          className="text-base font-bold text-warm-500"
          style={{ fontFamily: 'PlusJakartaSans-Bold' }}
        >
          Cargando...
        </Text>
      </View>
    );
  }

  const departureTime = new Date(ride.departureAt).toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const arrivalTime = new Date(
    new Date(ride.departureAt).getTime() + (parseInt(ride.duration ?? '20') || 20) * 60000,
  ).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });

  return (
    <ScrollView
      className="flex-1 bg-cream-50"
      contentContainerStyle={{
        paddingTop: insets.top + 24,
        paddingBottom: Math.max(insets.bottom, 16) + 32,
        paddingHorizontal: 24,
        gap: 24,
      }}
    >
      {/* Header */}
      <View className="flex-row items-center justify-between">
        <Text
          className="text-[22px] text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          onPress={() => router.push('/request/results')}
        >
          ‹
        </Text>
        <View className="rounded-full bg-mint-100 px-3 py-1.5">
          <Text
            className="text-xs font-black tracking-widest text-mint-700"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            MEJOR OPCIÓN
          </Text>
        </View>
      </View>

      {/* Title */}
      <View style={{ gap: 8 }}>
        <Text
          className="text-[29px] font-black text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        >
          {ride.driverName ?? 'Conductor'} puede llevarte
        </Text>
        <Text
          className="text-[15px] font-bold text-warm-600"
          style={{ fontFamily: 'PlusJakartaSans-Bold' }}
        >
          {ride.originCity} a {ride.destinationCity}
        </Text>
      </View>

      {/* Map visualization */}
      <View
        className="h-26 w-full rounded-2xl bg-mint-100"
        style={{ position: 'relative', overflow: 'hidden' }}
      >
        <View
          className="absolute h-0.5 w-70 rounded-full bg-white"
          style={{ left: 34, top: 50, transform: [{ rotate: '-8deg' }] }}
        />
        <View
          className="absolute size-5 rounded-full border-4 border-white bg-mint-500"
          style={{ left: 56, top: 46 }}
        />
        <View
          className="absolute size-5 rounded-full border-4 border-white bg-peach-500"
          style={{ right: 58, top: 46 }}
        />
      </View>

      {/* Info grid */}
      <View className="flex-row rounded-2xl border border-gray-300 bg-white overflow-hidden">
        <View className="flex-1 border-r border-gray-300 py-3.5 px-4">
          <Text
            className="text-xs font-black tracking-widest text-gray-500"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            SALE
          </Text>
          <Text
            className="mt-1.5 text-[22px] font-black text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            {departureTime}
          </Text>
        </View>
        <View className="flex-1 py-3.5 px-4">
          <Text
            className="text-xs font-black tracking-widest text-gray-500"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            LLEGA
          </Text>
          <Text
            className="mt-1.5 text-[22px] font-black text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            {arrivalTime}
          </Text>
        </View>
      </View>

      {/* Driver section */}
      <View className="flex-row items-center gap-3.5">
        <View className="flex size-[78px] items-center justify-center rounded-[39px] border-2 border-primary-600 bg-primary-100">
          <Text
            className="text-[28px] font-black text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            {ride.driverInitials ?? '—'}
          </Text>
        </View>
        <View className="flex-1">
          <Text
            className="text-2xl font-black text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            {ride.driverName ?? 'Conductor'}
          </Text>
          <Text
            className="mt-1.5 text-[15px] text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-Regular' }}
          >
            {ride.driverLocation ?? ride.originCity}
          </Text>
          <Text
            className="mt-1.5 text-sm font-black text-mint-600"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            {ride.driverRating} · {ride.driverTripCount} viajes
          </Text>
        </View>
      </View>

      {/* Info banner */}
      <View className="rounded-[22px] border border-primary-200 bg-primary-50 p-3.5">
        <Text
          className="text-[13px] font-extrabold text-primary-500"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold', lineHeight: 18 }}
        >
          Los viajes de Car son una actividad no profesional y sin fines lucrativos
        </Text>
      </View>

      {/* Price */}
      <View className="flex-row items-center justify-between rounded-2xl bg-white border border-gray-300 p-4">
        <Text
          className="text-[15px] font-black text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        >
          Total por pasajero
        </Text>
        <Text
          className="text-[21px] font-black text-peach-500"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        >
          ARS {(ride.seatPriceArsCents / 100).toLocaleString('es-AR')}
        </Text>
      </View>

      {/* Actions */}
      <View style={{ gap: 12 }}>
        <PrimaryButton
          label="Solicitar este viaje"
          onPress={() => {
            setSelectedTripId(ride.id);
            router.push('/request/baggage');
          }}
        />
        <SecondaryButton
          label="Ver perfil del conductor"
          onPress={() =>
            router.push(`/profile/public-driver?id=${ride.driverId ?? 'user-cecilia'}`)
          }
        />
      </View>
    </ScrollView>
  );
}
