import { useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TopGlassScrollOverlay, topGlassScrollPaddingTop } from '../../src/components/GlassChrome';
import { getBottomTabScrollPadding } from '../../src/components/layout/BottomTabScrollSpacer';
import type { ThreadItem } from '../../src/lib/chat';
import { useThreads } from '../../src/lib/chat';
import { getCurrentNumberLocale } from '../../src/lib/i18n/format';
import { tDynamic } from '../../src/i18n';

type MessageThreadRowProps = {
  thread: ThreadItem;
  isLast: boolean;
  onPress: () => void;
};

function formatThreadTime(value: string | null): string {
  if (!value) {
    return '';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '';
  }

  return new Intl.DateTimeFormat(getCurrentNumberLocale(), {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function MessageThreadRow({ thread, isLast, onPress }: MessageThreadRowProps): JSX.Element {
  return (
    <Pressable
      testID={`message-thread-${thread.id}`}
      onPress={onPress}
      className={`rounded-2xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface p-4 dark:border-dark-border dark:bg-dark-surface ${isLast ? '' : 'mb-3'}`}
    >
      <View className="flex-row items-center" style={{ gap: 12 }}>
        <View
          className="flex size-12 items-center justify-center rounded-full border-2 border-primary-600 dark:border-dark-primary dark:border-dark-primary bg-primary-100 dark:border-dark-action dark:bg-dark-muted"
          style={{ flexShrink: 0 }}
        >
          <Text
            className="text-sm font-black text-primary-600 dark:text-dark-primary"
            style={{
              fontFamily: 'PlusJakartaSans-Black',
              fontVariationSettings: "'wght' 900",
            }}
          >
            {thread.participantInitials}
          </Text>
        </View>

        <View className="flex-1 flex-row items-start" style={{ minWidth: 0, gap: 12 }}>
          <View className="flex-1" style={{ minWidth: 0, gap: 2 }}>
            <Text
              className="text-base font-extrabold text-primary-600 dark:text-dark-primary"
              numberOfLines={1}
              ellipsizeMode="tail"
              style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
            >
              {thread.participantName}
            </Text>
            <Text
              className={`text-sm ${
                thread.unread
                  ? 'font-bold text-primary-600 dark:text-dark-primary'
                  : 'text-gray-500 dark:text-dark-tertiary'
              }`}
              numberOfLines={1}
              ellipsizeMode="tail"
              style={{
                fontFamily: thread.unread ? 'PlusJakartaSans-Bold' : 'PlusJakartaSans-Regular',
              }}
            >
              {thread.lastMessage}
            </Text>
          </View>

          <View className="items-end" style={{ flexShrink: 0, gap: 6, minWidth: 42 }}>
            <Text
              className="text-xs font-semibold text-gray-500 dark:text-dark-tertiary"
              numberOfLines={1}
              style={{ fontFamily: 'PlusJakartaSans-SemiBold' }}
            >
              {formatThreadTime(thread.lastMessageAt)}
            </Text>
            {thread.unread ? (
              <View className="size-2.5 rounded-full bg-gray-50 dark:bg-dark-muted0 dark:bg-dark-primary" />
            ) : null}
          </View>
        </View>
      </View>
    </Pressable>
  );
}

export default function MessagesScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  // Using tDynamic to avoid deep instantiation error
  const { data, isLoading } = useThreads();
  const threads = data?.items ?? [];

  if (isLoading) {
    return (
      <View testID="messages-screen" className="flex-1 bg-cream-50 dark:bg-dark-bg">
        <View
          className="flex-1 items-center justify-center"
          style={{ paddingTop: topGlassScrollPaddingTop(insets.top) }}
        >
          <Text
            className="text-base font-bold text-gray-500 dark:text-dark-tertiary"
            style={{ fontFamily: 'PlusJakartaSans-Bold' }}
          >
            {tDynamic('common.loading')}
          </Text>
        </View>
        <TopGlassScrollOverlay title={tDynamic('tabs.messages')} />
      </View>
    );
  }

  if (threads.length === 0) {
    return (
      <View testID="messages-screen" className="flex-1 bg-cream-50 dark:bg-dark-bg">
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingTop: topGlassScrollPaddingTop(insets.top),
            paddingBottom: getBottomTabScrollPadding(insets.bottom),
            paddingHorizontal: 24,
            gap: 16,
            flexGrow: 1,
          }}
        >
          <View className="flex-1 items-center justify-center" style={{ gap: 16, minHeight: 320 }}>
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
        </ScrollView>
        <TopGlassScrollOverlay title={tDynamic('tabs.messages')} />
      </View>
    );
  }

  return (
    <View testID="messages-screen" className="flex-1 bg-cream-50 dark:bg-dark-bg">
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingTop: topGlassScrollPaddingTop(insets.top),
          paddingBottom: getBottomTabScrollPadding(insets.bottom),
          paddingHorizontal: 24,
          gap: 16,
        }}
      >
        <View style={{ gap: 0 }}>
          {threads.map((t, i) => (
            <MessageThreadRow
              key={t.id}
              thread={t}
              isLast={i === threads.length - 1}
              onPress={() => router.push(`/messages/${t.id}`)}
            />
          ))}
        </View>
      </ScrollView>

      <TopGlassScrollOverlay title={tDynamic('tabs.messages')} />
    </View>
  );
}
