import { Stack } from 'expo-router';
import { View } from 'react-native';

export default function PaymentsLayout(): JSX.Element {
  return (
    <View className="flex-1 bg-bg dark:bg-dark-bg">
      <Stack screenOptions={{ animation: 'slide_from_right', headerShown: false }} />
    </View>
  );
}
