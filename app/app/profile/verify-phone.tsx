import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '../../src/components/AppHeader';
import { tDynamic } from '../../src/i18n';
import { usePlaceholderTextColor } from '../../src/lib/themeColors';

export default function ProfileVerifyPhoneScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const placeholderTextColor = usePlaceholderTextColor();
  const [code, setCode] = useState('');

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
            {tDynamic('profile.verifyPhone')}
          </Text>
          <Text
            className="text-body text-gray-600 dark:text-dark-secondary"
            style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 22 }}
          >
            {tDynamic('profile.smsCodeSent', { phone: '+54 11 1234 5678' })}
          </Text>
        </View>

        <TextInput
          value={code}
          onChangeText={setCode}
          keyboardType="number-pad"
          maxLength={6}
          placeholder={tDynamic('profile.sixDigitCode')}
          className="h-15 rounded-xl border border-primary-600 dark:border-dark-primary bg-white dark:bg-dark-surface px-4 text-center text-2xl font-extrabold text-primary-600 dark:text-dark-primary"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold', letterSpacing: 8 }}
          placeholderTextColor={placeholderTextColor}
        />
      </View>

      <View className="flex-1" />

      <Pressable
        disabled={code.trim().length !== 6}
        onPress={() => router.back()}
        className="h-[54px] items-center justify-center rounded-2xl bg-primary-700 disabled:opacity-40"
      >
        <Text
          className="text-base font-extrabold text-white"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
        >
          {tDynamic('verification.verify')}
        </Text>
      </Pressable>
    </View>
  );
}
