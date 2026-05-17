import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useUser, useUserVerifications } from '../../src/lib/user';

export default function RequestDriverProfileScreen(): JSX.Element {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const insets = useSafeAreaInsets();
  const { data: userData } = useUser(id ?? '');
  const { data: verificationsData } = useUserVerifications(id ?? '');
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
        className="text-[22px] text-gray-800"
        style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        onPress={() => router.back()}
      >
        ‹
      </Text>

      <View className="items-center" style={{ gap: 12 }}>
        <View className="flex size-20 items-center justify-center rounded-full border-2 border-primary-700 bg-accent-50">
          <Text
            className="text-2xl font-bold text-gray-800"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            {user?.initials ?? '—'}
          </Text>
        </View>
        <View className="items-center" style={{ gap: 4 }}>
          <Text
            className="text-2xl font-bold text-gray-800"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            {user?.name ?? 'Conductor'}
          </Text>
          <Text className="text-sm text-gray-600" style={{ fontFamily: 'PlusJakartaSans-Regular' }}>
            {user?.location ?? '—'} · {user?.rating ?? '—'} · {user?.tripCount ?? 0} viajes
          </Text>
        </View>
      </View>

      <View className="rounded-2xl border border-gray-200 bg-white p-4">
        <Text
          className="text-base text-gray-700"
          style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 24 }}
        >
          {user?.bio ?? 'Sin descripción.'}
        </Text>
      </View>

      <View className="rounded-2xl border border-gray-200 bg-white p-4" style={{ gap: 12 }}>
        <Text
          className="text-sm font-black tracking-widest text-gray-500"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        >
          VERIFICACIONES
        </Text>
        {verifications.map((v, i) => (
          <View key={i} className="flex-row items-center justify-between">
            <Text
              className="text-base font-semibold text-gray-800"
              style={{ fontFamily: 'PlusJakartaSans-Bold' }}
            >
              {v.label}
            </Text>
            <View className={`size-3 rounded-md ${v.done ? 'bg-primary-700' : 'bg-gray-300'}`} />
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
