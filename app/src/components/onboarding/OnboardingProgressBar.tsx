import { View } from 'react-native';

interface OnboardingProgressBarProps {
  step: number;
  total: number;
}

export function OnboardingProgressBar({ step, total }: OnboardingProgressBarProps): JSX.Element {
  const progress = Math.max(0, Math.min(1, step / total));

  return (
    <View className="mt-4 h-0.5 w-full rounded-full bg-warm-200">
      <View className="h-0.5 rounded-full bg-mint-500" style={{ width: `${progress * 100}%` }} />
    </View>
  );
}
