import { useRouter } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton, SecondaryButton } from '@car/ui';

export default function PaymentsWalletScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();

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
          Billetera
        </Text>
        <View className="w-10" />
      </View>

      <View className="relative overflow-hidden rounded-3xl bg-primary-600 p-5" style={{ gap: 16 }}>
        <View
          className="absolute -right-8 -top-8 size-35 rounded-full bg-white/15"
          style={{ zIndex: 0 }}
        />
        <View className="relative" style={{ gap: 4 }}>
          <Text
            className="text-xs font-semibold tracking-widest text-white/90"
            style={{ fontFamily: 'PlusJakartaSans-SemiBold' }}
          >
            SALDO DISPONIBLE
          </Text>
          <Text
            className="text-3xl font-black text-white"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            ARS 45.200
          </Text>
        </View>
      </View>

      <View style={{ gap: 12 }}>
        <PrimaryButton label="Retirar fondos" onPress={() => router.push('/payments/withdraw')} />
        <SecondaryButton label="Ver movimientos" onPress={() => router.push('/payments/receipt')} />
      </View>
    </ScrollView>
  );
}
