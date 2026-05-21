import { AppHeader } from '../AppHeader';

interface OnboardingHeaderProps {
  stepText?: string;
  onBackPress?: () => void;
}

export function OnboardingHeader({ stepText, onBackPress }: OnboardingHeaderProps): JSX.Element {
  return <AppHeader title={stepText} onBackPress={onBackPress} />;
}
