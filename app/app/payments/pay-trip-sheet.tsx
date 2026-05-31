import { useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '../../src/components/AppHeader';
import { tDynamic } from '../../src/i18n';

import { usePaymentMethods } from '../../src/lib/payments';
import { useRequestFormStore } from '../../src/store/requestForm';

export default function PaymentsPayTripSheetScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data } = usePaymentMethods();
  const methods = data?.items ?? [];
  const { origin, destination } = useRequestFormStore();

  return (
    <ScrollView
      className="flex-1 bg-cream-50 dark:bg-dark-bg"
      contentContainerStyle={{
        paddingTop: insets.top + 24,
        paddingBottom: Math.max(insets.bottom, 16) + 32,
        paddingHorizontal: 24,
        gap: 16,
      }}
    >
      <AppHeader onBackPress={() => router.back()} />

      <View style={{ gap: 8 }}>
        <Text
          className="text-2xl font-black text-primary-600 dark:text-dark-primary"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        >
          {tDynamic('payments.payTrip')}
        </Text>
        <Text
          className="text-body text-gray-600 dark:text-dark-secondary"
          style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 22 }}
        >
          {origin || tDynamic('offer.origin')} → {destination || tDynamic('offer.destination')}
        </Text>
      </View>

      <View style={{ gap: 12 }}>
        {methods.map((m) => (
          <Pressable
            key={m.id}
            onPress={() => {}}
            className={`flex-row items-center justify-between rounded-2xl border p-4 ${
              m.default
                ? 'border-primary-600 dark:border-dark-primary bg-white dark:bg-dark-surface'
                : 'border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface'
            }`}
          >
            <Text
              className="text-base font-extrabold text-primary-600 dark:text-dark-primary"
              style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
            >
              {m.label} {m.last4 ? `···· ${m.last4}` : ''}
            </Text>
            {m.default ? (
              <View className="size-4 rounded-full border-4 border-primary-600 dark:border-dark-primary bg-white dark:bg-dark-surface" />
            ) : (
              <View className="size-4 rounded-full border-2 border-gray-300 dark:border-dark-border bg-white dark:bg-dark-surface" />
            )}
          </Pressable>
        ))}
      </View>

      <Pressable
        onPress={() => router.push('/payments/methods-sheet')}
        className="h-[54px] items-center justify-center rounded-2xl border-2 border-primary-600 dark:border-dark-primary dark:border-dark-primary bg-white dark:bg-dark-surface"
      >
        <Text
          className="text-base font-extrabold text-primary-600 dark:text-dark-primary"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
        >
          {tDynamic('payments.addMethod')}
        </Text>
      </Pressable>

      <View className="h-4" />

      <Pressable
        onPress={() => router.back()}
        className="h-[54px] items-center justify-center rounded-2xl bg-primary-600"
      >
        <Text
          className="text-base font-extrabold text-white"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
        >
          {tDynamic('payments.confirmPayment')}
        </Text>
      </Pressable>
    </ScrollView>
  );
}
