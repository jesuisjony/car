import { Link } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { centsToArs } from '@car/shared';
import { PrimaryButton, SectionCard } from '@car/ui';

import { getOnboardingResumeHref } from '../../../src/lib/flowRoutes';
import { useFlowProgressStore } from '../../../src/store/flowProgress';

export default function HomeTab(): JSX.Element {
  const onboardingStep = useFlowProgressStore((state) => state.onboardingStep);

  return (
    <View testID="home-screen" className="flex-1 bg-cream-50 px-5 py-12">
      <Text testID="home-screen-title" className="text-2xl font-bold text-primary-900">
        Inicio
      </Text>
      <Text className="mt-3 text-base text-gray-600">
        Elegí entre solicitar un viaje o publicar tu próximo recorrido.
      </Text>

      {onboardingStep ? (
        <SectionCard title="Completa tu verificación">
          <Text className="text-sm text-gray-600">
            Retoma el paso pendiente y segui con el onboarding donde lo dejaste.
          </Text>
          <Link href={getOnboardingResumeHref(onboardingStep)} asChild>
            <Pressable className="mt-3 rounded-xl bg-primary-600 px-4 py-3">
              <Text className="text-center font-semibold text-white">Continuar verificación</Text>
            </Pressable>
          </Link>
        </SectionCard>
      ) : null}

      <View className="mt-8 rounded-2xl bg-brand-50 p-4">
        <Text className="text-sm font-semibold text-brand-950">Costo sugerido</Text>
        <Text className="mt-2 text-2xl font-bold text-brand-700">{centsToArs(18500)}</Text>
        <Text className="mt-2 text-xs text-slate-500">
          No se cobra hasta que el conductor confirme.
        </Text>
      </View>

      <View className="mt-6 gap-3">
        <Link href="/request" asChild>
          <PrimaryButton>Solicitar viaje</PrimaryButton>
        </Link>
        <Link href="/offer" asChild>
          <Pressable className="rounded-xl border border-primary-200 bg-white px-4 py-3">
            <Text className="text-center font-semibold text-primary-900">Ofrecer viaje</Text>
          </Pressable>
        </Link>
      </View>
    </View>
  );
}
