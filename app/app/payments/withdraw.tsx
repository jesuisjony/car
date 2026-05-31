import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '../../src/components/AppHeader';
import { usePlaceholderTextColor } from '../../src/lib/themeColors';

import { useDriverDashboard } from '../../src/lib/driver';
import { useWallet } from '../../src/lib/payments';
import { getCurrentNumberLocale } from '../../src/lib/i18n/format';
import { tDynamic } from '../../src/i18n';

export default function PaymentsWithdrawScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data: dashboardData } = useDriverDashboard();
  const balance = dashboardData?.balance;
  const isBalanceLocked = balance?.isLocked ?? true;
  const { data } = useWallet({ enabled: !isBalanceLocked });
  const wallet = data?.wallet;
  const [amount, setAmount] = useState('');
  const placeholderTextColor = usePlaceholderTextColor();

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
            {tDynamic('payments.withdraw')}
          </Text>
          <Text
            className="text-body text-gray-600 dark:text-dark-secondary"
            style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 22 }}
          >
            {tDynamic('payments.availableBalance')}:{' '}
            {isBalanceLocked
              ? (balance?.displayValue ?? 'ARS ****')
              : `${wallet?.currency} ${wallet?.balance.toLocaleString(getCurrentNumberLocale())}`}
          </Text>
          {isBalanceLocked ? (
            <Text
              className="text-sm font-semibold text-gray-500 dark:text-dark-tertiary"
              style={{ fontFamily: 'PlusJakartaSans-SemiBold', lineHeight: 20 }}
            >
              {balance?.subtitle ?? tDynamic('offer.verifyProfileForBalance')}
            </Text>
          ) : null}
        </View>

        <TextInput
          value={amount}
          onChangeText={setAmount}
          editable={!isBalanceLocked}
          keyboardType="number-pad"
          placeholder={tDynamic('payments.withdrawAmount')}
          className="h-15 rounded-xl border border-primary-600 dark:border-dark-primary bg-white dark:bg-dark-surface px-4 text-lg font-extrabold text-primary-600 dark:text-dark-primary"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          placeholderTextColor={placeholderTextColor}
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
          {tDynamic('payments.confirmWithdrawal')}
        </Text>
      </Pressable>
    </View>
  );
}
