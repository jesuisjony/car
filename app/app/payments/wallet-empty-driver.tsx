import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton } from '@car/ui';

import { tDynamic } from '../../src/i18n';

export default function PaymentsWalletEmptyDriverScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View
      className="flex-1 bg-cream-50 dark:bg-dark-bg px-6"
      style={{ paddingTop: insets.top + 24, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
    >
      <View className="flex-1 items-center justify-center" style={{ gap: 24 }}>
        <Text
          className="text-[64px] font-black text-gray-300"
          style={{ fontFamily: 'PlusJakartaSans-Black' }}
        >
          💳
        </Text>

        <View className="items-center" style={{ gap: 8 }}>
          <Text
            className="text-center text-3xl font-black text-primary-600 dark:text-dark-primary"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            {tDynamic('payments.emptyWallet')}
          </Text>
          <Text
            className="text-center text-body text-gray-600 dark:text-dark-secondary"
            style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 22 }}
          >
            {tDynamic('payments.driverEarningsWillAppear')}
          </Text>
        </View>
      </View>

      <PrimaryButton label={tDynamic('offer.offerTrip')} onPress={() => router.push('/offer')} />
    </View>
  );
}
