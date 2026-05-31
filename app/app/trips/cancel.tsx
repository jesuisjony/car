import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tDynamic } from '../../src/i18n';

export default function TripsCancelScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View
      className="flex-1 bg-cream-50 dark:bg-dark-bg px-6"
      style={{ paddingTop: insets.top + 24, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
    >
      <View className="flex-1 items-center justify-center" style={{ gap: 24 }}>
        <View className="flex size-24 items-center justify-center rounded-full bg-gray-100 dark:bg-dark-muted">
          <Text
            className="text-[40px] font-black text-gray-500 dark:text-dark-tertiary"
            style={{ fontFamily: 'PlusJakartaSans-Black' }}
          >
            ✕
          </Text>
        </View>

        <View className="items-center" style={{ gap: 8 }}>
          <Text
            className="text-center text-3xl font-black text-primary-600 dark:text-dark-primary"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            {tDynamic('trips.cancelTrip')}
          </Text>
          <Text
            className="text-center text-body text-gray-600 dark:text-dark-secondary"
            style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 22 }}
          >
            {tDynamic('trips.cancelTripNotice')}
          </Text>
        </View>
      </View>

      <View style={{ gap: 12 }}>
        <Pressable
          onPress={() => router.replace('/(root)/(tabs)')}
          className="h-[54px] items-center justify-center rounded-2xl bg-gray-50 dark:bg-dark-muted0"
        >
          <Text
            className="text-base font-extrabold text-white"
            style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          >
            {tDynamic('trips.confirmCancel')}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => router.back()}
          className="h-[54px] items-center justify-center rounded-2xl border-2 border-primary-600 dark:border-dark-primary dark:border-dark-primary bg-white dark:bg-dark-surface"
        >
          <Text
            className="text-base font-extrabold text-primary-600 dark:text-dark-primary"
            style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          >
            {tDynamic('common.back')}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
