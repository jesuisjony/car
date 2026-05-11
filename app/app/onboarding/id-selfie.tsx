import { useRouter } from 'expo-router';

import { PrimaryButton, StepScreen } from '@car/ui';
import { useOnboardingStep } from '../../src/hooks/useFlowStep';
import { useFlowProgressStore } from '../../src/store/flowProgress';

export default function OnboardingIdSelfieScreen(): JSX.Element {
  const router = useRouter();
  useOnboardingStep('id-selfie');
  const setOnboardingStep = useFlowProgressStore((state) => state.setOnboardingStep);

  return (
    <StepScreen
      eyebrow="02f · ID · Selfie"
      title="Selfie de verificación"
      description="Compararemos tu selfie con el documento para completar el onboarding."
      primarySlot={
        <PrimaryButton
          onPress={() => {
            setOnboardingStep(null);
            router.push('/(root)/(tabs)');
          }}
        >
          Finalizar
        </PrimaryButton>
      }
      onSecondaryPress={() => {
        router.push('/onboarding/id-back');
      }}
      footerNote="Al finalizar, vas al inicio con verificación pendiente en revisión."
    />
  );
}
