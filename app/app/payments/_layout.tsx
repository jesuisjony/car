import { Stack } from 'expo-router';

export default function PaymentsLayout(): JSX.Element {
  return <Stack screenOptions={{ animation: 'slide_from_right', headerShown: false }} />;
}
