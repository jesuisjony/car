import { useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '../../src/components/AppHeader';
import { getCurrentNumberLocale } from '../../src/lib/i18n/format';
import { tDynamic } from '../../src/i18n';
import { useDriverDashboard } from '../../src/lib/driver';
import { useWallet } from '../../src/lib/payments';

export default function PaymentsWalletScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data: dashboardData, isLoading: isDashboardLoading } = useDriverDashboard();
  const balance = dashboardData?.balance;
  const isBalanceLocked = balance?.isLocked ?? true;
  const { data, isLoading } = useWallet({
    enabled: !isBalanceLocked,
  });
  const wallet = data?.wallet;
  const transactions = isBalanceLocked ? [] : (wallet?.transactions ?? []);

  return (
    <ScrollView
      testID="wallet-screen"
      className="flex-1 bg-cream-50 dark:bg-dark-bg"
      contentContainerStyle={{
        paddingTop: insets.top + 24,
        paddingBottom: Math.max(insets.bottom, 16) + 32,
        paddingHorizontal: 24,
        gap: 16,
      }}
    >
      <AppHeader onBackPress={() => router.back()} />

      <Text
        className="text-2xl font-black text-primary-600 dark:text-dark-primary"
        style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
      >
        {tDynamic('payments.wallet')}
      </Text>

      <View
        className="rounded-2xl border border-gray-800 bg-gray-800 p-4 dark:border-dark-action dark:bg-dark-action"
        style={{ gap: 8 }}
      >
        <Text
          className="text-sm font-bold text-gray-300 dark:text-dark-inverse"
          style={{ fontFamily: 'PlusJakartaSans-Bold' }}
        >
          {tDynamic('payments.balance')}
        </Text>
        <Text
          className="text-3xl font-black text-white dark:text-dark-inverse"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        >
          {isDashboardLoading || isLoading
            ? tDynamic('common.loading')
            : (balance?.displayValue ?? 'ARS ****')}
        </Text>
        <Text
          className="text-sm font-semibold text-gray-300 dark:text-dark-inverse"
          style={{ fontFamily: 'PlusJakartaSans-SemiBold', lineHeight: 20 }}
        >
          {balance?.subtitle ?? tDynamic('offer.verifyProfileForBalance')}
        </Text>
      </View>

      <View style={{ gap: 12 }}>
        <Text
          className="text-lg font-black text-primary-600 dark:text-dark-primary"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        >
          {tDynamic('payments.transactions')}
        </Text>
        {transactions.map((tx) => (
          <View
            key={tx.id}
            className="flex-row items-center justify-between rounded-2xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface p-4 dark:border-dark-border dark:bg-dark-surface"
          >
            <View style={{ gap: 2 }}>
              <Text
                className="text-base font-bold text-primary-600 dark:text-dark-primary"
                style={{ fontFamily: 'PlusJakartaSans-Bold' }}
              >
                {tx.description}
              </Text>
              <Text
                className="text-sm text-gray-500 dark:text-dark-tertiary"
                style={{ fontFamily: 'PlusJakartaSans-Regular' }}
              >
                {tx.date}
              </Text>
            </View>
            <Text
              className={`text-base font-extrabold ${
                tx.type === 'credit'
                  ? 'text-success dark:text-accent-200'
                  : 'text-primary-600 dark:text-dark-primary'
              }`}
              style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
            >
              {tx.type === 'credit' ? '+' : ''}
              {tx.currency} {tx.amount.toLocaleString(getCurrentNumberLocale())}
            </Text>
          </View>
        ))}
        {transactions.length === 0 ? (
          <View className="rounded-2xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface p-4 dark:border-dark-border dark:bg-dark-surface">
            <Text
              className="text-sm font-bold text-gray-500 dark:text-dark-tertiary"
              style={{ fontFamily: 'PlusJakartaSans-Bold', lineHeight: 20 }}
            >
              {isBalanceLocked
                ? tDynamic('payments.transactionsLocked')
                : tDynamic('payments.noTransactions')}
            </Text>
          </View>
        ) : null}
      </View>

      <Pressable
        testID="wallet-withdraw-button"
        disabled={isBalanceLocked}
        onPress={() => router.push('/payments/withdraw')}
        className="h-[54px] items-center justify-center rounded-2xl bg-primary-600 disabled:opacity-40 dark:bg-dark-action"
      >
        <Text
          className="text-base font-extrabold text-white dark:text-dark-inverse"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
        >
          {tDynamic('payments.withdrawMoney')}
        </Text>
      </Pressable>
    </ScrollView>
  );
}
