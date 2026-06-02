import { useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '../../src/components/AppHeader';
import { tDynamic } from '../../src/i18n';

import { usePaymentMethods } from '../../src/lib/payments';

export default function PaymentsMethodsSheetScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data, isLoading } = usePaymentMethods();
  const methods = data?.items ?? [];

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
          {tDynamic('payments.paymentMethods')}
        </Text>
        <Text
          className="text-body text-gray-600 dark:text-dark-secondary"
          style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 22 }}
        >
          {tDynamic('payments.manageCardsAndAccounts')}
        </Text>
      </View>

      {isLoading ? (
        <Text
          className="text-center text-base font-bold text-gray-500 dark:text-dark-tertiary"
          style={{ fontFamily: 'PlusJakartaSans-Bold' }}
        >
          {tDynamic('common.loading')}
        </Text>
      ) : null}

      <View style={{ gap: 12 }}>
        {methods.map((m) => (
          <View
            key={m.id}
            className="flex-row items-center justify-between rounded-2xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface p-4"
          >
            <Text
              className="text-base font-extrabold text-primary-600 dark:text-dark-primary"
              style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
            >
              {m.label} {m.last4 ? `···· ${m.last4}` : ''}
            </Text>
            {m.default ? (
              <View className="rounded-full bg-accent-100 dark:bg-dark-muted px-3 py-1">
                <Text
                  className="text-xs font-extrabold text-success"
                  style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
                >
                  {tDynamic('payments.default')}
                </Text>
              </View>
            ) : null}
          </View>
        ))}
      </View>

      <Pressable
        onPress={() => router.push('/payments/add-card')}
        className="h-[54px] items-center justify-center rounded-2xl border-2 border-primary-600 dark:border-dark-primary dark:border-dark-primary bg-white dark:bg-dark-surface"
      >
        <Text
          className="text-base font-extrabold text-primary-600 dark:text-dark-primary"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
        >
          {tDynamic('payments.addCardWithPlus')}
        </Text>
      </Pressable>
    </ScrollView>
  );
}
