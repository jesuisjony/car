import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDriverDashboard } from '../../src/lib/driver';
import { useWallet } from '../../src/lib/payments';

export default function PaymentsWithdrawScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data: dashboardData } = useDriverDashboard();
  const balance = dashboardData?.balance;
  const isBalanceLocked = balance?.isLocked ?? true;
  const { data } = useWallet({ enabled: !isBalanceLocked });
  const wallet = data?.wallet;
  const [amount, setAmount] = useState('');

  return (
    <View
      className="flex-1 bg-cream-50 px-6"
      style={{ paddingTop: insets.top + 24, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
    >
      <View style={{ gap: 24 }}>
        <Text
          className="text-[22px] text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          onPress={() => router.back()}
        >
          ‹
        </Text>

        <View style={{ gap: 8 }}>
          <Text
            className="text-3xl font-black text-primary-600"
            style={{
              fontFamily: 'PlusJakartaSans-Black',
              fontVariationSettings: "'wght' 900",
              lineHeight: 36,
            }}
          >
            Retirar dinero
          </Text>
          <Text
            className="text-body text-gray-600"
            style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 22 }}
          >
            Saldo disponible:{' '}
            {isBalanceLocked
              ? (balance?.displayValue ?? 'ARS ****')
              : `${wallet?.currency} ${wallet?.balance.toLocaleString('es-AR')}`}
          </Text>
          {isBalanceLocked ? (
            <Text
              className="text-sm font-semibold text-gray-500"
              style={{ fontFamily: 'PlusJakartaSans-SemiBold', lineHeight: 20 }}
            >
              {balance?.subtitle ?? 'Verificá tu perfil como conductor para habilitar balance.'}
            </Text>
          ) : null}
        </View>

        <TextInput
          value={amount}
          onChangeText={setAmount}
          editable={!isBalanceLocked}
          keyboardType="number-pad"
          placeholder="Monto a retirar"
          className="h-15 rounded-xl border border-primary-600 bg-white px-4 text-lg font-extrabold text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          placeholderTextColor="#8A8A8A"
        />
      </View>

      <View className="flex-1" />

      <Pressable
        disabled={isBalanceLocked || !amount.trim()}
        onPress={() => router.push('/payments/withdraw-sent')}
        className="h-[54px] items-center justify-center rounded-2xl bg-primary-600 disabled:opacity-40"
      >
        <Text
          className="text-base font-extrabold text-white"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
        >
          Confirmar retiro
        </Text>
      </Pressable>
    </View>
  );
}
