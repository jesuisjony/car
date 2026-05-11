import { useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton } from '@car/ui';

export default function PaymentsMethodsScreen(): JSX.Element {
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
      <View className="flex-row items-center justify-between">
        <Text
          className="text-[22px] text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          onPress={() => router.back()}
        >
          ‹
        </Text>
        <Text
          className="text-[15px] font-black text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        >
          Métodos de pago
        </Text>
        <View className="w-10" />
      </View>

      <View style={{ gap: 12 }}>
        <Pressable
          onPress={() => router.push('/payments/choose-method')}
          className="h-[70px] flex-row items-center justify-between rounded-xl border-2 border-mint-500 bg-white px-4"
        >
          <View>
            <Text
              className="text-base font-black text-primary-600"
              style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
            >
              Mercado Pago
            </Text>
            <Text
              className="text-[13px] text-warm-600"
              style={{ fontFamily: 'PlusJakartaSans-Regular' }}
            >
              Predeterminado
            </Text>
          </View>
          <View className="size-5.5 rounded-full bg-mint-500" style={{ width: 22, height: 22 }} />
        </Pressable>

        <Pressable
          onPress={() => router.push('/payments/add-card')}
          className="h-[70px] flex-row items-center justify-between rounded-xl border border-warm-200 bg-white px-4"
        >
          <View>
            <Text
              className="text-base font-bold text-primary-600"
              style={{ fontFamily: 'PlusJakartaSans-Bold' }}
            >
              Tarjeta de crédito
            </Text>
            <Text
              className="text-[13px] text-warm-600"
              style={{ fontFamily: 'PlusJakartaSans-Regular' }}
            >
              Visa terminada en 4421
            </Text>
          </View>
          <View
            className="size-5.5 rounded-full border border-warm-300 bg-white"
            style={{ width: 22, height: 22 }}
          />
        </Pressable>
      </View>

      <PrimaryButton label="Agregar método" onPress={() => router.push('/payments/add-card')} />
    </ScrollView>
  );
}
