import { useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDriverDashboard } from '../../src/lib/driver';
import { useWallet } from '../../src/lib/payments';

function BackArrow({ onPress }: { onPress: () => void }): JSX.Element {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} className="h-10 w-10 justify-center">
      <Text
        className="text-[28px] text-primary-600"
        style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
      >
        ‹
      </Text>
    </Pressable>
  );
}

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
      className="flex-1 bg-cream-50"
      contentContainerStyle={{
        paddingTop: insets.top + 24,
        paddingBottom: Math.max(insets.bottom, 16) + 32,
        paddingHorizontal: 24,
        gap: 16,
      }}
    >
      <BackArrow onPress={() => router.back()} />

      <Text
        className="text-2xl font-black text-primary-600"
        style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
      >
        Billetera
      </Text>

      <View className="rounded-2xl border border-gray-200 bg-white p-4" style={{ gap: 8 }}>
        <Text
          className="text-sm font-bold text-gray-600"
          style={{ fontFamily: 'PlusJakartaSans-Bold' }}
        >
          Saldo disponible
        </Text>
        <Text
          className="text-3xl font-black text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        >
          {isDashboardLoading || isLoading ? 'Cargando...' : (balance?.displayValue ?? 'ARS ****')}
        </Text>
        <Text
          className="text-sm font-semibold text-gray-500"
          style={{ fontFamily: 'PlusJakartaSans-SemiBold', lineHeight: 20 }}
        >
          {balance?.subtitle ?? 'Verificá tu perfil como conductor para habilitar balance.'}
        </Text>
      </View>

      <View style={{ gap: 12 }}>
        <Text
          className="text-lg font-black text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        >
          Movimientos
        </Text>
        {transactions.map((tx) => (
          <View
            key={tx.id}
            className="flex-row items-center justify-between rounded-2xl border border-gray-200 bg-white p-4"
          >
            <View style={{ gap: 2 }}>
              <Text
                className="text-base font-bold text-primary-600"
                style={{ fontFamily: 'PlusJakartaSans-Bold' }}
              >
                {tx.description}
              </Text>
              <Text
                className="text-sm text-gray-500"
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
              {tx.currency} {tx.amount.toLocaleString('es-AR')}
            </Text>
          </View>
        ))}
        {transactions.length === 0 ? (
          <View className="rounded-2xl border border-gray-200 bg-white p-4">
            <Text
              className="text-sm font-bold text-gray-500"
              style={{ fontFamily: 'PlusJakartaSans-Bold', lineHeight: 20 }}
            >
              {isBalanceLocked
                ? 'Los movimientos se habilitan cuando tu perfil de conductor esté verificado.'
                : 'Todavía no tenés movimientos.'}
            </Text>
          </View>
        ) : null}
      </View>

      <Pressable
        disabled={isBalanceLocked}
        onPress={() => router.push('/payments/withdraw')}
        className="h-[54px] items-center justify-center rounded-2xl bg-primary-600 disabled:opacity-40"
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
