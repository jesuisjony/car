import { AppHeader } from '../AppHeader';

interface AuthHeaderProps {
  stepText?: string;
  onBackPress?: () => void;
}

export function AuthHeader({ stepText, onBackPress }: AuthHeaderProps): JSX.Element {
  return <AppHeader title={stepText} onBackPress={onBackPress} />;
}
