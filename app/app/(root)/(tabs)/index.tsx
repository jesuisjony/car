import { Text, View } from 'react-native';

import { centsToArs } from '@car/shared';

export default function HomeTab(): JSX.Element {
  return (
    <View testID="home-screen" className="flex-1 bg-white px-5 py-12">
      <Text testID="home-screen-title" className="text-2xl font-bold text-slate-900">
        Long-distance carpooling, built for Argentina.
      </Text>
      <Text className="mt-3 text-base text-slate-600">
        Publish seats, request rides, and keep trust signals clear with verifications and community ratings.
      </Text>

      <View className="mt-8 rounded-2xl bg-brand-50 p-4">
        <Text className="text-sm font-semibold text-brand-950">Suggested shared cost</Text>
        <Text className="mt-2 text-2xl font-bold text-brand-700">{centsToArs(18500)}</Text>
        <Text className="mt-2 text-xs text-slate-500">No platform lock-in for early-stage growth.</Text>
      </View>
    </View>
  );
}
