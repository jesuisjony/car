import { useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useWallet } from '../../src/lib/payments';

export default function PaymentsWalletScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data, isLoading } = useWallet();
  const wallet = data?.wallet;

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
        className="text-2xl font-black text-primary-600"
        style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
      >
        Billetera
      </Text>

      <View className="rounded-2xl border border-warm-200 bg-white p-4" style={{ gap: 8 }}>
        <Text
          className="text-sm font-bold text-warm-600"
          style={{ fontFamily: 'PlusJakartaSans-Bold' }}
        >
          Saldo disponible
        </Text>
        <Text
          className="text-3xl font-black text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        >
          {isLoading
            ? 'Cargando...'
            : `${wallet?.currency} ${wallet?.balance.toLocaleString('es-AR')}`}
        </Text>
      </View>

      <View style={{ gap: 12 }}>
        <Text
          className="text-lg font-black text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        >
          Movimientos
        </Text>
        {wallet?.transactions.map((tx) => (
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

      <Pressable
        onPress={() => router.push('/payments/withdraw')}
        className="h-[54px] items-center justify-center rounded-2xl bg-primary-600"
      >
        <Text
          className="text-base font-extrabold text-white"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
        >
          Retirar dinero
        </Text>
      </Pressable>
    </ScrollView>
  );
}
