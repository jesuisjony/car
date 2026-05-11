import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OnboardingHeader, OnboardingProgressBar } from '../../src/components/onboarding';

export default function OfferLicenseFrontScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View
      className="flex-1 bg-cream-50 px-6"
      style={{ paddingTop: insets.top + 10, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
    >
      <View style={{ gap: 24 }}>
        <OnboardingHeader stepText="Paso 1 de 3" onBackPress={() => router.back()} />
        <OnboardingProgressBar step={1} total={3} />

        <View className="self-start rounded-full bg-brand-100 px-3 py-1.5">
          <Text
            className="text-xs font-semibold tracking-widest text-brand-700"
            style={{ fontFamily: 'PlusJakartaSans-SemiBold' }}
          >
            LICENCIA DE CONDUCIR
          </Text>
        </View>

        <View style={{ gap: 8 }}>
          <Text
            className="text-[26px] font-bold text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-Bold', lineHeight: 32 }}
          >
            Subí el frente de tu licencia
          </Text>
          <Text
            className="text-[15px] text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 23 }}
          >
            Foto clara del frente. Asegurate de que se vean todos los datos.
          </Text>
        </View>
      </View>

      <View className="flex-1" style={{ gap: 24, marginTop: 24 }}>
        <View
          className="flex-col justify-between rounded-[20px] border-2 border-primary-600 bg-white p-6"
          style={{ flex: 1, minHeight: 240 }}
        >
          <View className="flex-row items-center justify-between">
            <Text
              className="text-sm font-extrabold text-primary-600"
              style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
            >
              Frente de la licencia
            </Text>
            <View className="flex size-9.5 items-center justify-center rounded-full border border-brand-200 bg-brand-100">
              <Text
                className="text-lg font-extrabold text-primary-600"
                style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
              >
                ↑
              </Text>
            </View>
          </View>

          <View className="items-center justify-center rounded-[18px] border-2 border-dashed border-warm-500 py-10">
            <Text
              className="text-[15px] font-extrabold text-primary-600"
              style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
            >
              Alineá la licencia acá
            </Text>
          </View>
        </View>

        <View className="rounded-[18px] border border-warm-200 bg-white p-4">
          <View className="h-13 items-center justify-center rounded-[14px] bg-primary-50">
            <Text
              className="text-sm font-extrabold text-primary-600"
              style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
            >
              Subir imagen
            </Text>
          </View>
        </View>
      </View>

      <Pressable
        onPress={() => router.push('/offer/license-back')}
        className="mt-6 h-[52px] items-center justify-center rounded-2xl bg-primary-600"
      >
        <Text
          className="text-base font-semibold text-white"
          style={{ fontFamily: 'PlusJakartaSans-SemiBold' }}
        >
          Continuar
        </Text>
      </Pressable>
    </View>
  );
}
