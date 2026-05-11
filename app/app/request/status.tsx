import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton, SecondaryButton } from '@car/ui';

export default function RequestStatusScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View
      className="flex-1 bg-cream-50"
      style={{
        paddingTop: insets.top + 24,
        paddingBottom: Math.max(insets.bottom, 16) + 32,
        paddingHorizontal: 24,
        gap: 24,
      }}
    >
      {/* Status illustration */}
      <View className="items-center pt-8">
        <View className="flex size-24 items-center justify-center rounded-full bg-mint-100">
          <Text
            className="text-[40px] font-black text-mint-600"
            style={{ fontFamily: 'PlusJakartaSans-Black' }}
          >
            ✓
          </Text>
        </View>
      </View>

      {/* Title */}
      <View className="items-center" style={{ gap: 8 }}>
        <Text
          className="text-center text-3xl font-black text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        >
          Solicitud enviada
        </Text>
        <Text
          className="text-center text-[15px] font-bold text-warm-600"
          style={{ fontFamily: 'PlusJakartaSans-Bold', lineHeight: 22 }}
        >
          Te avisamos cuando el conductor confirme o rechace el viaje. Si lo acepta, recién entonces
          procesaremos el cobro con este método.
        </Text>
      </View>

      {/* Info card */}
      <View className="rounded-[22px] border border-warm-200 bg-white p-4">
        <View className="flex-row items-center justify-between py-2">
          <Text
            className="text-sm font-extrabold text-gray-500"
            style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          >
            Conductor
          </Text>
          <Text
            className="text-sm font-black text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-Black' }}
          >
            Cecilia Greirson
          </Text>
        </View>
        <View className="flex-row items-center justify-between py-2">
          <Text
            className="text-sm font-extrabold text-gray-500"
            style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          >
            Ruta
          </Text>
          <Text
            className="text-sm font-black text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-Black' }}
          >
            Palermo → Retiro
          </Text>
        </View>
        <View className="flex-row items-center justify-between py-2">
          <Text
            className="text-sm font-extrabold text-gray-500"
            style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          >
            Salida
          </Text>
          <Text
            className="text-sm font-black text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-Black' }}
          >
            18:45
          </Text>
        </View>
      </View>

      <View className="flex-1" />

      {/* Actions */}
      <View style={{ gap: 12 }}>
        <PrimaryButton label="Continuar" onPress={() => router.push('/request/rating')} />
        <SecondaryButton label="Volver al inicio" onPress={() => router.push('/(root)/(tabs)')} />
      </View>
    </View>
  );
}
