import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton } from '@car/ui';

export default function PaymentsWalletEmptyDriverScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View
      className="flex-1 bg-cream-50 px-6"
      style={{ paddingTop: insets.top + 24, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
    >
      <View className="flex-1 items-center justify-center" style={{ gap: 24 }}>
        <Text
          className="text-[64px] font-black text-warm-300"
          style={{ fontFamily: 'PlusJakartaSans-Black' }}
        >
          💳
        </Text>

        <View className="items-center" style={{ gap: 8 }}>
          <Text
            className="text-center text-3xl font-black text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            Billetera vacía
          </Text>
          <Text
            className="text-center text-[15px] text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 22 }}
          >
            Cuando completes viajes como conductor, tus ganancias aparecerán acá.
          </Text>
        </View>
      </View>

      <PrimaryButton label="Ofrecer un viaje" onPress={() => router.push('/offer')} />
    </View>
  );
}
