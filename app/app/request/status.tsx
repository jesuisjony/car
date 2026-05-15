import { useRouter } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTrip } from '../../src/lib/trips';
import { useRequestFormStore } from '../../src/store/requestForm';

export default function RequestStatusScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { selectedTripId } = useRequestFormStore();
  const { data } = useTrip(selectedTripId ?? 'trip-401');
  const trip = data?.trip;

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
      <Text
        className="text-[22px] text-primary-600"
        style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        onPress={() => router.back()}
      >
        ‹
      </Text>

      <View className="items-center" style={{ gap: 16 }}>
        <View className="flex size-24 items-center justify-center rounded-full bg-mint-100">
          <Text
            className="text-[40px] font-black text-mint-600"
            style={{ fontFamily: 'PlusJakartaSans-Black' }}
          >
            ✓
          </Text>
        </View>
        <View className="items-center" style={{ gap: 8 }}>
          <Text
            className="text-center text-3xl font-black text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            Solicitud enviada
          </Text>
          <Text
            className="text-center text-[15px] text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 22 }}
          >
            {trip?.driverName ?? 'El conductor'} recibió tu solicitud. Te notificaremos cuando la
            acepte.
          </Text>
        </View>
      </View>

      <View className="rounded-2xl border border-warm-200 bg-white p-4" style={{ gap: 12 }}>
        <View className="flex-row items-center justify-between">
          <Text
            className="text-sm font-bold text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-Bold' }}
          >
            Ruta
          </Text>
          <Text
            className="text-base font-extrabold text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          >
            {trip?.origin ?? '—'} → {trip?.destination ?? '—'}
          </Text>
        </View>
        <View className="flex-row items-center justify-between">
          <Text
            className="text-sm font-bold text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-Bold' }}
          >
            Salida
          </Text>
          <Text
            className="text-base font-extrabold text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          >
            {trip?.departureTime ?? '—'}
          </Text>
        </View>
        <View className="flex-row items-center justify-between">
          <Text
            className="text-sm font-bold text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-Bold' }}
          >
            Precio
          </Text>
          <Text
            className="text-base font-extrabold text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          >
            {trip?.currency} {trip?.price.toLocaleString('es-AR')}
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}
