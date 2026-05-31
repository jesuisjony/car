import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '../../src/components/AppHeader';
import { tDynamic } from '../../src/i18n';

export default function PaymentsChooseMethodScreen(): JSX.Element {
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
            {tDynamic('payments.chooseMethod')}
          </Text>
        </View>

        <View style={{ gap: 12 }}>
          <Pressable className="h-[70px] flex-row items-center justify-between rounded-xl border-2 border-primary bg-white dark:bg-dark-surface px-4">
            <Text
              className="text-base font-black text-primary-600 dark:text-dark-primary"
              style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
            >
              dLocal
            </Text>
            <View
              className="size-[22px] rounded-full bg-primary"
              style={{ width: 22, height: 22 }}
            />
          </Pressable>
          <Pressable
            onPress={() => router.push('/payments/add-card')}
            className="h-[70px] flex-row items-center justify-between rounded-xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface px-4"
          >
            <Text
              className="text-base font-bold text-primary-600 dark:text-dark-primary"
              style={{ fontFamily: 'PlusJakartaSans-Bold' }}
            >
              {tDynamic('payments.addCard')}
            </Text>
            <Text className="text-2xl text-gray-600 dark:text-dark-secondary">+</Text>
          </Pressable>
        </View>
      </View>

      <View className="flex-1" />

      <Pressable
        onPress={() => router.push('/payments/confirm-payment')}
        className="h-[54px] items-center justify-center rounded-2xl bg-primary-600"
      >
        <Text
          className="text-base font-extrabold text-white"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
        >
          {tDynamic('common.confirm')}
        </Text>
      </Pressable>
    </View>
  );
}
