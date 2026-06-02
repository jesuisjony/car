import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '../../src/components/AppHeader';
import { tDynamic } from '../../src/i18n';

export default function ProfileVehicleSummaryScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View
      className="flex-1 bg-cream-50 dark:bg-dark-bg px-6"
      style={{ paddingTop: insets.top + 24, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
    >
      <View style={{ gap: 24 }}>
        <AppHeader onBackPress={() => router.back()} />

        <View style={{ gap: 8 }}>
          <Text
            className="text-3xl font-black text-primary-600 dark:text-dark-primary"
            style={{
              fontFamily: 'PlusJakartaSans-Black',
              fontVariationSettings: "'wght' 900",
              lineHeight: 36,
            }}
          >
            {tDynamic('offer.vehicleSummaryTitle')}
          </Text>
        </View>

        <View
          className="rounded-2xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface p-4"
          style={{ gap: 12 }}
        >
          <View className="flex-row items-center justify-between">
            <Text
              className="text-sm font-bold text-gray-600 dark:text-dark-secondary"
              style={{ fontFamily: 'PlusJakartaSans-Bold' }}
            >
              {tDynamic('offer.vehicleBrand')}
            </Text>
            <Text
              className="text-base font-extrabold text-primary-600 dark:text-dark-primary"
              style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
            >
              Toyota
            </Text>
          </View>
          <View className="flex-row items-center justify-between">
            <Text
              className="text-sm font-bold text-gray-600 dark:text-dark-secondary"
              style={{ fontFamily: 'PlusJakartaSans-Bold' }}
            >
              {tDynamic('offer.vehicleModel')}
            </Text>
            <Text
              className="text-base font-extrabold text-primary-600 dark:text-dark-primary"
              style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
            >
              Corolla
            </Text>
          </View>
          <View className="flex-row items-center justify-between">
            <Text
              className="text-sm font-bold text-gray-600 dark:text-dark-secondary"
              style={{ fontFamily: 'PlusJakartaSans-Bold' }}
            >
              {tDynamic('offer.vehicleYear')}
            </Text>
            <Text
              className="text-base font-extrabold text-primary-600 dark:text-dark-primary"
              style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
            >
              2019
            </Text>
          </View>
        </View>
      </View>

      <View className="flex-1" />

      <Pressable
        onPress={() => router.back()}
        className="h-[54px] items-center justify-center rounded-2xl bg-primary-600"
      >
        <Text
          className="text-base font-extrabold text-white"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
        >
          {tDynamic('common.save')}
        </Text>
      </Pressable>
    </View>
  );
}
