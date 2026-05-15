import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton } from '@car/ui';

export default function OfferVehicleSummaryScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View
      className="flex-1 bg-cream-50 px-6"
      style={{ paddingTop: insets.top + 24, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
    >
      <View style={{ gap: 24 }}>
        <Text
          className="text-[22px] text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          onPress={() => router.back()}
        >
          ‹
        </Text>

        <View style={{ gap: 8 }}>
          <Text
            className="text-3xl font-black text-primary-600"
            style={{
              fontFamily: 'PlusJakartaSans-Black',
              fontVariationSettings: "'wght' 900",
              lineHeight: 36,
            }}
          >
            Resumen del vehículo
          </Text>
          <Text
            className="text-[15px] text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 23 }}
          >
            Verificá que los datos sean correctos.
          </Text>
        </View>

        <View className="rounded-2xl border border-warm-200 bg-white p-4" style={{ gap: 12 }}>
          {[
            { label: 'Marca', value: 'Toyota' },
            { label: 'Modelo', value: 'Corolla' },
            { label: 'Año', value: '2019' },
            { label: 'Patente', value: 'ABC 123' },
          ].map((item, i) => (
            <View key={i} className="flex-row items-center justify-between">
              <Text
                className="text-sm font-bold text-warm-600"
                style={{ fontFamily: 'PlusJakartaSans-Bold' }}
              >
                {item.label}
              </Text>
              <Text
                className="text-base font-black text-primary-600"
                style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
              >
                {item.value}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View className="flex-1" />

      <PrimaryButton
        label="Confirmar vehículo"
        onPress={() => router.push('/offer/background-check')}
      />
    </View>
  );
}
