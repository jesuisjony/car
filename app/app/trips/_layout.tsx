import { Stack } from 'expo-router';

export default function TripsLayout(): JSX.Element {
  return <Stack screenOptions={{ animation: 'slide_from_right', headerShown: false }} />;
}
