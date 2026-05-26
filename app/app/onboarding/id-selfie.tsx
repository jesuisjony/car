import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OnboardingHeader, OnboardingProgressBar } from '../../src/components/onboarding';

export default function IdSelfieScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View
      className="flex-1 bg-cream-50 dark:bg-dark-bg px-6"
      style={{ paddingTop: insets.top + 10, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
    >
      <View style={{ gap: 24 }}>
        <OnboardingHeader stepText="Paso 6 de 6" onBackPress={() => router.back()} />
        <OnboardingProgressBar step={6} total={6} />

        <View style={{ gap: 8, marginTop: 16 }}>
          <Text
            className="text-[31px] font-black text-primary-600 dark:text-dark-primary"
            style={{
              fontFamily: 'PlusJakartaSans-Black',
              fontVariationSettings: "'wght' 900",
              lineHeight: 37,
            }}
          >
            Sacate una selfie rápida
          </Text>
          <Text
            className="text-body text-gray-600 dark:text-dark-secondary"
            style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 23 }}
          >
            Mirá a cámara con buena luz. Esto confirma que sos la misma persona del documento.
          </Text>
        </View>
      </View>

      <View className="flex-1 items-center justify-center" style={{ marginTop: 16 }}>
        <View className="h-65 w-full items-center justify-center rounded-3xl border-2 border-primary-600 dark:border-dark-primary dark:border-dark-primary bg-white dark:bg-dark-surface">
          <View className="flex size-[174px] items-center justify-center rounded-full border-2 border-dashed border-gray-400">
            <Text
              className="text-body font-extrabold text-primary-600 dark:text-dark-primary"
              style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
            >
              Guía de rostro
            </Text>
          </View>
        </View>
      </View>

      <View className="rounded-2xl bg-accent-50 p-4" style={{ marginTop: 16 }}>
        <Text
          className="text-sm font-semibold text-gray-600 dark:text-dark-secondary"
          style={{ fontFamily: 'PlusJakartaSans-SemiBold', lineHeight: 21 }}
        >
          Sin anteojos de sol, gorra ni fotos grupales.
        </Text>
      </View>

      <Pressable
        onPress={() => router.replace('/(root)/(tabs)')}
        className="mt-6 h-[54px] items-center justify-center rounded-2xl bg-primary-600"
      >
        <Text
          className="text-base font-extrabold text-white"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
        >
          Abrir cámara
        </Text>
      </Pressable>
    </View>
  );
}
