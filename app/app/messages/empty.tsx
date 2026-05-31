import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { tDynamic } from '../../src/i18n';

export default function MessagesEmptyScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View
      className="flex-1 bg-cream-50 dark:bg-dark-bg px-6"
      style={{ paddingTop: insets.top + 24, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
    >
      <Text
        className="text-2xl font-black text-primary-600 dark:text-dark-primary"
        style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
      >
        {tDynamic('tabs.messages')}
      </Text>

      <View className="flex-1 items-center justify-center" style={{ gap: 16 }}>
        <Text
          className="text-center text-lg font-extrabold text-gray-500 dark:text-dark-tertiary"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
        >
          {tDynamic('messages.noMessagesYet')}
        </Text>
        <Text
          className="text-center text-body text-gray-600 dark:text-dark-secondary"
          style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 22 }}
        >
          {tDynamic('messages.startChattingAfterTrip')}
        </Text>
      </View>

      <Pressable
        onPress={() => router.push('/(root)/(tabs)')}
        className="h-[54px] items-center justify-center rounded-2xl bg-primary-600"
      >
        <Text
          className="text-base font-extrabold text-white"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
        >
          {tDynamic('messages.exploreTrips')}
        </Text>
      </Pressable>
    </View>
  );
}
