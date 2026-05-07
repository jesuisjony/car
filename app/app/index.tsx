import { Redirect } from 'expo-router';

import { useSessionStore } from '../src/store/session';

export default function IndexScreen(): JSX.Element {
  const accessToken = useSessionStore((state) => state.accessToken);

  if (accessToken) {
    return <Redirect href="/(root)/(tabs)" />;
  }

  return <Redirect href="/(auth)/sign-in" />;
}
