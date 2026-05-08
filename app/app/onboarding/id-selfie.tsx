import { Link } from 'expo-router';
import { Pressable, Text } from 'react-native';

import { useOnboardingStep } from '../../src/hooks/useFlowStep';
import { useFlowProgressStore } from '../../src/store/flowProgress';
import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function OnboardingIdSelfieScreen(): JSX.Element {
  useOnboardingStep('id-selfie');
  const setOnboardingStep = useFlowProgressStore((state) => state.setOnboardingStep);

  return (
    <FlowScaffoldScreen
      eyebrow="02f · ID · Selfie"
      title="Selfie de verificación"
      description="Compararemos tu selfie con el documento para completar el onboarding."
      backHref="/onboarding/id-back"
      footerNote="Al finalizar, vas al inicio con verificación pendiente en revisión."
    >
      <Link href="/(root)/(tabs)" asChild>
        <Pressable
          className="rounded-xl bg-primary-600 px-4 py-3"
          onPress={() => {
            setOnboardingStep(null);
          }}
        >
          <Text className="text-center font-semibold text-white">Finalizar</Text>
        </Pressable>
      </Link>
    </FlowScaffoldScreen>
  );
}
