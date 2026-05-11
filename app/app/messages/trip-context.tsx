import { useRouter } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function MessagesTripContextScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();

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
      <Text
        className="text-[22px] text-primary-600"
        style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        onPress={() => router.back()}
      >
        ‹
      </Text>

      <View style={{ gap: 8 }}>
        <Text
          className="text-2xl font-black text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        >
          Detalle del viaje
        </Text>
        <Text
          className="text-[15px] text-warm-600"
          style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 22 }}
        >
          Información sobre el viaje asociado a esta conversación.
        </Text>
      </View>

      <View className="rounded-2xl border border-warm-200 bg-white p-4" style={{ gap: 12 }}>
        <View className="flex-row items-center justify-between">
          <Text
            className="text-sm font-bold text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-Bold' }}
          >
            Origen
          </Text>
          <Text
            className="text-base font-extrabold text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          >
            Retiro, Buenos Aires
          </Text>
        </View>
        <View className="flex-row items-center justify-between">
          <Text
            className="text-sm font-bold text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-Bold' }}
          >
            Destino
          </Text>
          <Text
            className="text-base font-extrabold text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          >
            Mar del Plata
          </Text>
        </View>
        <View className="flex-row items-center justify-between">
          <Text
            className="text-sm font-bold text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-Bold' }}
          >
            Fecha
          </Text>
          <Text
            className="text-base font-extrabold text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          >
            15 Dic, 10:00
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
            ARS 12.400
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}
