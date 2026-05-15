import { useEffect } from 'react';

import { useFlowProgressStore } from '../store/flowProgress';

export function useOnboardingStep(step: string): void {
  const setOnboardingStep = useFlowProgressStore((state) => state.setOnboardingStep);

  useEffect(() => {
    setOnboardingStep(step);
  }, [setOnboardingStep, step]);
}

export function useOfferStep(step: string): void {
  const setOfferStep = useFlowProgressStore((state) => state.setOfferStep);
  const setPreferredExperience = useFlowProgressStore((state) => state.setPreferredExperience);

  useEffect(() => {
    setOfferStep(step);
    setPreferredExperience('offer');
  }, [setOfferStep, setPreferredExperience, step]);
}
