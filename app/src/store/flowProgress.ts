import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';

const FLOW_PROGRESS_STORAGE_KEY = 'car.flow.progress';

type FlowExperience = 'offer' | 'request' | null;

type StoredProgress = {
  onboardingStep: string | null;
  offerStep: string | null;
  preferredExperience: FlowExperience;
};

type FlowProgressState = {
  hydrated: boolean;
  onboardingStep: string | null;
  offerStep: string | null;
  preferredExperience: FlowExperience;
  hydrate: () => Promise<void>;
  setOnboardingStep: (step: string | null) => void;
  setOfferStep: (step: string | null) => void;
  setPreferredExperience: (experience: FlowExperience) => void;
  clearOfferProgress: () => void;
};

async function saveProgress(progress: StoredProgress): Promise<void> {
  const serialized = JSON.stringify(progress);

  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem(FLOW_PROGRESS_STORAGE_KEY, serialized);
    return;
  }

  await SecureStore.setItemAsync(FLOW_PROGRESS_STORAGE_KEY, serialized);
}

async function readProgress(): Promise<StoredProgress | null> {
  const value =
    typeof window !== 'undefined' && window.localStorage
      ? window.localStorage.getItem(FLOW_PROGRESS_STORAGE_KEY)
      : await SecureStore.getItemAsync(FLOW_PROGRESS_STORAGE_KEY);

  if (!value) {
    return null;
  }

  const parsed = JSON.parse(value) as Partial<StoredProgress>;

  return {
    onboardingStep: parsed.onboardingStep ?? null,
    offerStep: parsed.offerStep ?? null,
    preferredExperience: parsed.preferredExperience ?? null,
  };
}

function persistFromState(state: FlowProgressState): void {
  void saveProgress({
    onboardingStep: state.onboardingStep,
    offerStep: state.offerStep,
    preferredExperience: state.preferredExperience,
  });
}

export const useFlowProgressStore = create<FlowProgressState>((set, get) => ({
  hydrated: false,
  onboardingStep: null,
  offerStep: null,
  preferredExperience: null,
  hydrate: async () => {
    const saved = await readProgress();

    if (!saved) {
      set({ hydrated: true });
      return;
    }

    set({
      hydrated: true,
      onboardingStep: saved.onboardingStep,
      offerStep: saved.offerStep,
      preferredExperience: saved.preferredExperience,
    });
  },
  setOnboardingStep: (step) => {
    set({ onboardingStep: step });
    persistFromState(get());
  },
  setOfferStep: (step) => {
    set({ offerStep: step });
    persistFromState(get());
  },
  setPreferredExperience: (experience) => {
    set({ preferredExperience: experience });
    persistFromState(get());
  },
  clearOfferProgress: () => {
    set({ offerStep: null, preferredExperience: 'request' });
    persistFromState(get());
  },
}));

export async function hydrateFlowProgressStore(): Promise<void> {
  await useFlowProgressStore.getState().hydrate();
}
