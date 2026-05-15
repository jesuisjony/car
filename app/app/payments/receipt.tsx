import { useRouter } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useWallet } from '../../src/lib/payments';

export default function PaymentsReceiptScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data } = useWallet();
  const transactions = data?.wallet.transactions ?? [];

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
      <Text
        className="text-[22px] text-primary-600"
        style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        onPress={() => router.back()}
      >
        ‹
      </Text>

      <Text
        className="text-2xl font-black text-primary-600"
        style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
      >
        Recibos
      </Text>

      <View style={{ gap: 12 }}>
        {transactions.map((tx) => (
          <View
            key={tx.id}
            className="flex-row items-center justify-between rounded-2xl border border-warm-200 bg-white p-4"
          >
            <View style={{ gap: 2 }}>
              <Text
                className="text-base font-bold text-primary-600"
                style={{ fontFamily: 'PlusJakartaSans-Bold' }}
              >
                {tx.description}
              </Text>
              <Text
                className="text-sm text-warm-500"
                style={{ fontFamily: 'PlusJakartaSans-Regular' }}
              >
                {tx.date}
              </Text>
            </View>
            <Text
              className={`text-base font-extrabold ${
                tx.type === 'credit' ? 'text-mint-600' : 'text-primary-600'
              }`}
              style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
            >
              {tx.type === 'credit' ? '+' : ''}
              {tx.currency} {tx.amount.toLocaleString('es-AR')}
            </Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
