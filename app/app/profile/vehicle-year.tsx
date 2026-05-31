import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '../../src/components/AppHeader';
import { tDynamic } from '../../src/i18n';
import { usePlaceholderTextColor } from '../../src/lib/themeColors';

export default function ProfileVehicleYearScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const placeholderTextColor = usePlaceholderTextColor();
  const [year, setYear] = useState('');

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
            {tDynamic('offer.vehicleYear')}
          </Text>
        </View>

        <TextInput
          value={year}
          onChangeText={setYear}
          keyboardType="number-pad"
          maxLength={4}
          placeholder={tDynamic('offer.vehicleYearPlaceholder')}
          className="h-15 rounded-xl border border-primary-600 dark:border-dark-primary bg-white dark:bg-dark-surface px-4 text-lg font-extrabold text-primary-600 dark:text-dark-primary"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          placeholderTextColor={placeholderTextColor}
        />
      </View>

      <View className="flex-1" />

      <Pressable
        disabled={year.trim().length !== 4}
        onPress={() => router.push('/profile/vehicle-summary')}
        className="h-[54px] items-center justify-center rounded-2xl bg-primary-600 disabled:opacity-40"
      >
        <Text
          className="text-base font-extrabold text-white"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
        >
          Continuar
        </Text>
      </Pressable>
    </View>
  );
}
