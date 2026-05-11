import { useRouter } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useUser, useUserVerifications } from '../../src/lib/user';

export default function RequestDriverProfileScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data: userData } = useUser('user-cecilia');
  const { data: verificationsData } = useUserVerifications('user-cecilia');
  const user = userData?.user;
  const verifications = verificationsData?.verifications ?? [];

  return (
    <ScrollView
      className="flex-1 bg-cream-50"
      contentContainerStyle={{
        paddingTop: insets.top + 24,
        paddingBottom: Math.max(insets.bottom, 16) + 32,
        paddingHorizontal: 24,
        gap: 24,
      }}
    >
      <Text
        className="text-[22px] text-primary-600"
        style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        onPress={() => router.back()}
      >
        ‹
      </Text>

      <View className="items-center" style={{ gap: 12 }}>
        <View className="flex size-20 items-center justify-center rounded-full border-2 border-primary-600 bg-primary-100">
          <Text
            className="text-2xl font-black text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            {user?.initials ?? 'CG'}
          </Text>
        </View>
        <View className="items-center" style={{ gap: 4 }}>
          <Text
            className="text-2xl font-black text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            {user?.name ?? 'Cecilia Greirson'}
          </Text>
          <Text className="text-sm text-warm-600" style={{ fontFamily: 'PlusJakartaSans-Regular' }}>
            {user?.location ?? 'Palermo, Buenos Aires'} · {user?.rating} · {user?.tripCount} viajes
          </Text>
        </View>
      </View>

      <View className="rounded-2xl border border-warm-200 bg-white p-4">
        <Text
          className="text-base text-warm-700"
          style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 24 }}
        >
          {user?.bio ?? 'Viajo seguido hacia Retiro y Aeroparque.'}
        </Text>
      </View>

      <View className="rounded-2xl border border-warm-200 bg-white p-4" style={{ gap: 12 }}>
        <Text
          className="text-sm font-black tracking-widest text-gray-500"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        >
          VERIFICACIONES
        </Text>
        {verifications.map((v, i) => (
          <View key={i} className="flex-row items-center justify-between">
            <Text
              className="text-base font-bold text-primary-600"
              style={{ fontFamily: 'PlusJakartaSans-Bold' }}
            >
              {v.label}
            </Text>
            <View className={`size-3 rounded-md ${v.done ? 'bg-mint-500' : 'bg-gray-300'}`} />
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
