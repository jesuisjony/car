import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '../../src/components/AppHeader';
import { tDynamic } from '../../src/i18n';
import { usePlaceholderTextColor } from '../../src/lib/themeColors';

export default function PaymentsBankDetailsScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const placeholderTextColor = usePlaceholderTextColor();
  const [bank, setBank] = useState('');
  const [account, setAccount] = useState('');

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
      <View style={{ gap: 24 }}>
        <AppHeader onBackPress={() => router.back()} />

        <View style={{ gap: 8 }}>
          <Text
            className="text-2xl font-black text-primary-600 dark:text-dark-primary"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            {tDynamic('payments.bankDetails')}
          </Text>
          <Text
            className="text-body text-gray-600 dark:text-dark-secondary"
            style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 22 }}
          >
            {tDynamic('payments.bankDetailsSecureWithdrawals')}
          </Text>
        </View>

        <View style={{ gap: 12 }}>
          <View style={{ gap: 4 }}>
            <Text
              className="text-sm font-bold text-gray-600 dark:text-dark-secondary"
              style={{ fontFamily: 'PlusJakartaSans-Bold' }}
            >
              {tDynamic('payments.bank')}
            </Text>
            <TextInput
              value={bank}
              onChangeText={setBank}
              placeholder={tDynamic('payments.bankPlaceholder')}
              className="h-[52px] rounded-xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface px-4 text-base font-bold text-primary-600 dark:text-dark-primary"
              style={{ fontFamily: 'PlusJakartaSans-Bold' }}
              placeholderTextColor={placeholderTextColor}
            />
          </View>
          <View style={{ gap: 4 }}>
            <Text
              className="text-sm font-bold text-gray-600 dark:text-dark-secondary"
              style={{ fontFamily: 'PlusJakartaSans-Bold' }}
            >
              {tDynamic('offer.cbuAlias')}
            </Text>
            <TextInput
              value={account}
              onChangeText={setAccount}
              placeholder={tDynamic('payments.cbuPlaceholder')}
              className="h-[52px] rounded-xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface px-4 text-base font-bold text-primary-600 dark:text-dark-primary"
              style={{ fontFamily: 'PlusJakartaSans-Bold' }}
              placeholderTextColor={placeholderTextColor}
            />
          </View>
        </View>
      </View>

      <View className="h-8" />

      <Pressable
        disabled={!bank.trim() || !account.trim()}
        onPress={() => router.back()}
        className="h-[54px] items-center justify-center rounded-2xl bg-primary-600 disabled:opacity-40"
      >
        <Text
          className="text-base font-extrabold text-white"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
        >
          {tDynamic('common.save')}
        </Text>
      </Pressable>
    </ScrollView>
  );
}
