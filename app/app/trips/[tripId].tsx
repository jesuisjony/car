import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton } from '@car/ui';

import { useTrip } from '../../src/lib/trips';

export default function TripDetailScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const { data, isLoading } = useTrip(tripId ?? '');
  const trip = data?.trip;

  if (isLoading || !trip) {
    return (
      <View
        className="flex-1 items-center justify-center bg-cream-50"
        style={{ paddingTop: insets.top + 24 }}
      >
        <Text
          className="text-base font-bold text-gray-500"
          style={{ fontFamily: 'PlusJakartaSans-Bold' }}
        >
          Cargando...
        </Text>
      </View>
    );
  }

  const statusLabel =
    trip.status === 'upcoming'
      ? 'Confirmado'
      : trip.status === 'active'
        ? 'En curso'
        : trip.status === 'completed'
          ? 'Completado'
          : 'Cancelado';

  const statusBg =
    trip.status === 'upcoming'
      ? 'bg-accent-100'
      : trip.status === 'active'
        ? 'bg-primary-100'
        : trip.status === 'completed'
          ? 'bg-accent-100'
          : 'bg-cream-100';

  const statusText =
    trip.status === 'upcoming'
      ? 'text-accent-700'
      : trip.status === 'active'
        ? 'text-primary-700'
        : trip.status === 'completed'
          ? 'text-accent-700'
          : 'text-gray-700';

  return (
    <ScrollView
      className="flex-1 bg-cream-50"
      contentContainerStyle={{
        paddingTop: insets.top + 24,
        paddingBottom: Math.max(insets.bottom, 16) + 32,
        paddingHorizontal: 24,
        gap: 16,
      }}
    >
      {/* Header */}
      <View className="flex-row items-center justify-between">
        <Text
          className="text-[22px] text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          onPress={() => router.push('/(root)/(tabs)/trips')}
        >
          ‹
        </Text>
        <View className={`rounded-full px-3 py-1.5 ${statusBg}`}>
          <Text
            className={`text-xs font-black ${statusText}`}
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            {statusLabel}
          </Text>
        </View>
      </View>

      {/* Title */}
      <Text
        className="text-[28px] font-black text-primary-600"
        style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
      >
        Tu viaje a {trip.destination} está{' '}
        {trip.status === 'upcoming'
          ? 'confirmado'
          : trip.status === 'active'
            ? 'en curso'
            : trip.status === 'completed'
              ? 'completado'
              : 'cancelado'}
      </Text>
      {trip.meetingPoint ? (
        <Text
          className="text-body text-gray-600"
          style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 22 }}
        >
          {trip.driverName ?? 'El conductor'} te espera en {trip.meetingPoint}. Revisá el punto de
          encuentro y llegá unos minutos antes.
        </Text>
      ) : null}

      {/* Trip summary card */}
      <View className="rounded-2xl border border-gray-200 bg-white p-4" style={{ gap: 12 }}>
        <View className="flex-row items-center justify-between border-b border-gray-200 pb-3">
          <View>
            <Text
              className="text-xs font-black tracking-widest text-gray-600"
              style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
            >
              RUTA
            </Text>
            <Text
              className="mt-1 text-lg font-black text-primary-600"
              style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
            >
              {trip.origin} → {trip.destination}
            </Text>
          </View>
          <Text
            className="text-[19px] font-black text-gray-600"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            {trip.currency} {trip.price.toLocaleString('es-AR')}
          </Text>
        </View>
        <View className="flex-row items-center justify-between border-b border-gray-200 py-1">
          <Text
            className="text-sm font-extrabold text-gray-600"
            style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          >
            Subida
          </Text>
          <Text
            className="text-sm font-black text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            {trip.date} · {trip.departureTime}
          </Text>
        </View>
        <View className="flex-row items-center justify-between pt-1">
          <Text
            className="text-sm font-extrabold text-gray-600"
            style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          >
            Llegada
          </Text>
          <Text
            className="text-sm font-black text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            {trip.arrivalTime}
          </Text>
        </View>
      </View>

      {/* Driver info */}
      {trip.driverName ? (
        <View className="rounded-2xl border border-gray-200 bg-white p-4" style={{ gap: 12 }}>
          <Pressable
            accessibilityRole={trip.driverId ? 'button' : undefined}
            className="flex-row items-center gap-3.5"
            disabled={!trip.driverId}
            onPress={() =>
              trip.driverId && router.push(`/profile/public-driver?id=${trip.driverId}`)
            }
          >
            <View className="flex size-14 items-center justify-center rounded-full border-2 border-primary-600 bg-primary-100">
              <Text
                className="text-xl font-black text-primary-600"
                style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
              >
                {trip.driverInitials ?? '—'}
              </Text>
            </View>
            <View className="flex-1">
              <Text
                className="text-lg font-black text-primary-600"
                style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
              >
                {trip.driverName}
              </Text>
              <Text
                className="text-sm text-gray-600"
                style={{ fontFamily: 'PlusJakartaSans-Regular' }}
              >
                Conductor
                {trip.driverRating ? ` · ${trip.driverRating.toFixed(1).replace('.', ',')}` : ''}
              </Text>
            </View>
          </Pressable>
          <PrimaryButton
            label="Enviar mensaje"
            onPress={() => router.push(`/messages/trip-context?threadId=${trip.driverId ?? ''}`)}
          />
        </View>
      ) : null}
    </ScrollView>
  );
}
