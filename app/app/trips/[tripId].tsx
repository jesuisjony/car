import { useRouter } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton } from '@car/ui';

export default function TripDetailScreen(): JSX.Element {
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
      {/* Header */}
      <View className="flex-row items-center justify-between">
        <Text
          className="text-[22px] text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          onPress={() => router.push('/(root)/(tabs)/trips')}
        >
          ‹
        </Text>
        <View className="rounded-full bg-mint-100 px-3 py-1.5">
          <Text
            className="text-xs font-black text-mint-700"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            Confirmado
          </Text>
        </View>
      </View>

      {/* Title */}
      <Text
        className="text-[28px] font-black text-primary-600"
        style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
      >
        Tu viaje a Retiro está confirmado
      </Text>
      <Text
        className="text-[15px] text-warm-600"
        style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 22 }}
      >
        Cecilia te espera en Palermo. Revisá el punto de encuentro y llegá unos minutos antes.
      </Text>

      {/* Trip summary card */}
      <View className="rounded-2xl border border-warm-200 bg-white p-4" style={{ gap: 12 }}>
        <View className="flex-row items-center justify-between border-b border-warm-200 pb-3">
          <View>
            <Text
              className="text-xs font-black tracking-widest text-warm-600"
              style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
            >
              RUTA
            </Text>
            <Text
              className="mt-1 text-lg font-black text-primary-600"
              style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
            >
              Buenos Aires → Pinamar
            </Text>
          </View>
          <Text
            className="text-[19px] font-black text-peach-500"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            ARS 2.500
          </Text>
        </View>
        <View className="flex-row items-center justify-between border-b border-warm-200 py-1">
          <Text
            className="text-sm font-extrabold text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          >
            Subida
          </Text>
          <Text
            className="text-sm font-black text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            Hoy · 18:45
          </Text>
        </View>
        <View className="flex-row items-center justify-between pt-1">
          <Text
            className="text-sm font-extrabold text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          >
            Llegada
          </Text>
          <Text
            className="text-sm font-black text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            19:05
          </Text>
        </View>
      </View>

      {/* Driver info */}
      <View className="rounded-2xl border border-warm-200 bg-white p-4" style={{ gap: 12 }}>
        <View className="flex-row items-center gap-3.5">
          <View className="flex size-14 items-center justify-center rounded-full border-2 border-primary-600 bg-primary-100">
            <Text
              className="text-xl font-black text-primary-600"
              style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
            >
              CG
            </Text>
          </View>
          <View className="flex-1">
            <Text
              className="text-lg font-black text-primary-600"
              style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
            >
              Cecilia Greirson
            </Text>
            <Text
              className="text-sm text-warm-600"
              style={{ fontFamily: 'PlusJakartaSans-Regular' }}
            >
              Conductor · 4,9 · 27 viajes
            </Text>
          </View>
        </View>
        <PrimaryButton
          label="Enviar mensaje"
          onPress={() => router.push('/messages/trip-context')}
        />
      </View>
    </ScrollView>
  );
}
