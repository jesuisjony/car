import { useRouter } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCurrentUser, useUserVerifications } from '../../src/lib/user';

export default function ProfileVerificationsScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data: userData } = useCurrentUser();
  const userId = userData?.user?.id;
  const { data, isLoading } = useUserVerifications(userId ?? '');
  const verifications = data?.verifications ?? [];

  return (
    <ScrollView
      className="flex-1 bg-cream-50"
      contentContainerStyle={{
        paddingTop: insets.top + 24,
        paddingBottom: Math.max(insets.bottom, 16) + 32,
        paddingHorizontal: 24,
        gap: 16,
      }}
    >
      <View className="flex-row items-center justify-between">
        <Text
          className="text-[22px] text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          onPress={() => router.back()}
        >
          ‹
        </Text>
        <Text
          className="text-[15px] font-black text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        >
          Verificaciones
        </Text>
        <View className="w-10" />
      </View>

      {isLoading ? (
        <Text
          className="text-center text-base font-bold text-warm-500"
          style={{ fontFamily: 'PlusJakartaSans-Bold' }}
        >
          Cargando...
        </Text>
      ) : null}

      <View className="rounded-2xl border border-warm-200 bg-white overflow-hidden">
        {verifications.map((v, i) => (
          <View
            key={i}
            className={`h-14 flex-row items-center justify-between px-4 ${
              i < verifications.length - 1 ? 'border-b border-warm-200' : ''
            }`}
          >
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
