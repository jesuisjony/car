import { Redirect } from 'expo-router';

export default function RequestIndexScreen(): JSX.Element {
  return <Redirect href="/(root)/(tabs)" />;
}
