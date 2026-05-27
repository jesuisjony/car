import { useRouter } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '../../src/components/AppHeader';
import { getCurrentNumberLocale } from '../../src/lib/i18n/format';

import { useWallet } from '../../src/lib/payments';

export default function PaymentsReceiptScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data } = useWallet();
  const transactions = data?.wallet.transactions ?? [];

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

      <Text
        className="text-2xl font-black text-primary-600 dark:text-dark-primary"
        style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
      >
        Recibos
      </Text>

      <View style={{ gap: 12 }}>
        {transactions.map((tx) => (
          <View
            key={tx.id}
            className="flex-row items-center justify-between rounded-2xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface p-4"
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
                tx.type === 'credit' ? 'text-success' : 'text-primary-600'
              }`}
              style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
            >
              {tx.type === 'credit' ? '+' : ''}
              {tx.currency} {tx.amount.toLocaleString(getCurrentNumberLocale())}
            </Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
