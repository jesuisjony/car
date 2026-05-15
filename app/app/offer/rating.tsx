import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OnboardingHeader } from '../../src/components/onboarding';

type RatingOptionId = 'excellent' | 'good' | 'improve';

export default function OfferRatingScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [selected, setSelected] = useState<RatingOptionId>('good');

  const options = [
    {
      id: 'excellent' as const,
      label: 'Excelente',
      description: 'Todo salió mejor de lo esperado',
    },
    { id: 'good' as const, label: 'Buena', description: 'El viaje cumplió con lo acordado' },
    {
      id: 'improve' as const,
      label: 'Podría mejorar',
      description: 'Tuviste un problema durante el viaje',
    },
  ];

  return (
    <View
      className="flex-1 bg-cream-50 px-6"
      style={{ paddingTop: insets.top + 10, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
    >
      <View style={{ gap: 24 }}>
        <OnboardingHeader onBackPress={() => router.back()} />

        <View style={{ gap: 8, marginTop: 16 }}>
          <Text
            className="text-3xl font-black text-primary-600"
            style={{
              fontFamily: 'PlusJakartaSans-Black',
              fontVariationSettings: "'wght' 900",
              lineHeight: 36,
            }}
          >
            ¿Cómo fue el viaje?
          </Text>
          <Text
            className="text-[15px] text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 23 }}
          >
            Tu feedback ayuda a mantener la comunidad segura.
          </Text>
        </View>

        <View style={{ gap: 12 }}>
          {options.map((opt) => (
            <Pressable
              key={opt.id}
              onPress={() => setSelected(opt.id)}
              className={`h-[70px] flex-row items-center justify-between rounded-xl px-3 ${
                selected === opt.id
                  ? 'border-2 border-mint-500 bg-white'
                  : 'border border-warm-200 bg-white'
              }`}
            >
              <View style={{ gap: 4 }}>
                <Text
                  className={`text-base ${selected === opt.id ? 'font-black' : 'font-bold'} text-primary-600`}
                  style={{
                    fontFamily:
                      selected === opt.id ? 'PlusJakartaSans-Black' : 'PlusJakartaSans-Bold',
                    fontVariationSettings: selected === opt.id ? "'wght' 900" : undefined,
                  }}
                >
                  {opt.label}
                </Text>
                <Text
                  className="text-[13px] text-warm-600"
                  style={{ fontFamily: 'PlusJakartaSans-Regular' }}
                >
                  {opt.description}
                </Text>
              </View>
              <View
                className={`rounded-full ${selected === opt.id ? 'bg-mint-500' : 'border border-warm-300 bg-white'}`}
                style={{ width: 22, height: 22 }}
              />
            </Pressable>
          ))}
        </View>
      </View>

      <View className="flex-1" />

      <Pressable
        onPress={() => router.replace('/(root)/(tabs)')}
        className="h-[54px] items-center justify-center rounded-2xl bg-primary-600"
      >
        <Text
          className="text-base font-extrabold text-white"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
        >
          Finalizar
        </Text>
      </Pressable>
    </View>
  );
}
