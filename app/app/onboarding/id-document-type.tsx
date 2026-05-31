import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OnboardingHeader, OnboardingProgressBar } from '../../src/components/onboarding';
import { tDynamic } from '../../src/i18n';

type DocTypeId = 'dni' | 'other-doc' | 'passport';

interface DocOption {
  id: DocTypeId;
  labelKey: string;
  descriptionKey: string;
}

export default function IdDocumentTypeScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [selected, setSelected] = useState<DocTypeId>('dni');

  const options: DocOption[] = [
    {
      id: 'dni',
      labelKey: 'onboarding.argentineDni',
      descriptionKey: 'onboarding.frontBackRequired',
    },
    {
      id: 'other-doc',
      labelKey: 'onboarding.argentineDocument',
      descriptionKey: 'onboarding.validIdDescription',
    },
    {
      id: 'passport',
      labelKey: 'onboarding.foreignPassport',
      descriptionKey: 'onboarding.photoPage',
    },
  ];

  return (
    <View
      className="flex-1 bg-cream-50 dark:bg-dark-bg px-6"
      style={{ paddingTop: insets.top + 10, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
    >
      <View style={{ gap: 24 }}>
        <OnboardingHeader
          stepText={tDynamic('auth.stepOf', { step: 3, total: 6 })}
          onBackPress={() => router.back()}
        />
        <OnboardingProgressBar step={3} total={6} />

        <View style={{ gap: 8, marginTop: 16 }}>
          <Text
            className="text-3xl font-black text-primary-600 dark:text-dark-primary"
            style={{
              fontFamily: 'PlusJakartaSans-Black',
              fontVariationSettings: "'wght' 900",
              lineHeight: 36,
            }}
          >
            {tDynamic('onboarding.documentTypeQuestion')}
          </Text>
          <Text
            className="text-body text-gray-600 dark:text-dark-secondary"
            style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 23 }}
          >
            {tDynamic('onboarding.documentTypeSubtitle')}
          </Text>
        </View>

        <View style={{ gap: 12 }}>
          {options.map((opt) => (
            <Pressable
              key={opt.id}
              onPress={() => setSelected(opt.id)}
              className={`h-[70px] flex-row items-center justify-between rounded-xl px-3 ${
                selected === opt.id
                  ? 'border-2 border-primary bg-white dark:bg-dark-surface'
                  : 'border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface'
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
                  {tDynamic(opt.labelKey)}
                </Text>
                <Text
                  className="text-small text-gray-600 dark:text-dark-secondary"
                  style={{ fontFamily: 'PlusJakartaSans-Regular' }}
                >
                  {tDynamic(opt.descriptionKey)}
                </Text>
              </View>
              <View
                className={`rounded-full ${selected === opt.id ? 'bg-primary' : 'border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-surface'}`}
                style={{ width: 22, height: 22 }}
              />
            </Pressable>
          ))}
        </View>
      </View>

      <View className="flex-1" />

      <Pressable
        onPress={() => router.push('/onboarding/id-front')}
        className="h-[54px] items-center justify-center rounded-2xl bg-primary-600"
      >
        <Text
          className="text-base font-extrabold text-white"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
        >
          {tDynamic('common.continue')}
        </Text>
      </Pressable>
    </View>
  );
}
