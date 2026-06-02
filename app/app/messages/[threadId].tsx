import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '../../src/components/AppHeader';
import { usePlaceholderTextColor } from '../../src/lib/themeColors';
import { getCurrentNumberLocale } from '../../src/lib/i18n/format';
import { tDynamic } from '../../src/i18n';

import { useAppOverlay } from '../../src/providers/AppOverlayProvider';
import { useThreadMessages, useSendMessage } from '../../src/lib/chat';

function formatMessageTime(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '';
  }

  return new Intl.DateTimeFormat(getCurrentNumberLocale(), {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export default function MessageThreadScreen(): JSX.Element {
  const router = useRouter();
  const { threadId } = useLocalSearchParams<{ threadId: string }>();
  const insets = useSafeAreaInsets();
  const [input, setInput] = useState('');
  const placeholderTextColor = usePlaceholderTextColor();
  const { showMessageActions } = useAppOverlay();

  const { data, isLoading } = useThreadMessages(threadId);
  const sendMessage = useSendMessage(threadId);
  const messages = data?.items ?? [];

  const handleSend = () => {
    if (!input.trim()) return;
    sendMessage.mutate(input.trim(), {
      onSuccess: () => setInput(''),
    });
  };

  return (
    <View className="flex-1 bg-cream-50 dark:bg-dark-bg">
      <View
        className="flex-row items-center justify-between border-b border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface px-4 dark:border-dark-border dark:bg-dark-surface"
        style={{ paddingTop: insets.top + 12, paddingBottom: 12 }}
      >
        <AppHeader onBackPress={() => router.back()} />
        <View className="items-center" style={{ gap: 2 }}>
          <Text
            className="text-body font-black text-primary-600 dark:text-dark-primary"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            {isLoading ? tDynamic('common.loading') : tDynamic('messages.conversation')}
          </Text>
          <Text
            className="text-xs font-semibold text-gray-500 dark:text-dark-tertiary"
            style={{ fontFamily: 'PlusJakartaSans-SemiBold' }}
          >
            {tDynamic('messages.online')}
          </Text>
        </View>
        <View className="flex-row items-center gap-3">
          <Pressable onPress={() => router.push('/messages/trip-context')}>
            <Text
              className="text-sm font-extrabold text-primary-600 dark:text-dark-primary"
              style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
            >
              {tDynamic('messages.trip')}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              showMessageActions({
                onViewTrip: () => router.push('/messages/trip-context'),
              })
            }
          >
            <Text
              className="text-sm font-extrabold text-gray-600 dark:text-dark-secondary"
              style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
            >
              {tDynamic('messages.more')}
            </Text>
          </Pressable>
        </View>
      </View>

      <ScrollView className="flex-1 px-4" contentContainerStyle={{ paddingVertical: 16, gap: 12 }}>
        {messages.map((m) => (
          <View key={m.id} className={`max-w-[80%] ${m.fromMe ? 'self-end' : 'self-start'}`}>
            <View
              className={`rounded-2xl px-4 py-3 ${
                m.fromMe
                  ? 'rounded-tr-md bg-primary-600 dark:bg-dark-action'
                  : 'rounded-tl-md border border-gray-200 dark:border-dark-border bg-white dark:border-dark-border dark:bg-dark-surface'
              }`}
            >
              <Text
                className={`text-body leading-[22px] ${
                  m.fromMe
                    ? 'text-white dark:text-dark-inverse'
                    : 'text-primary-600 dark:text-dark-primary'
                }`}
                style={{ fontFamily: 'PlusJakartaSans-Regular' }}
              >
                {m.text ?? tDynamic('messages.imageAttachment')}
              </Text>
            </View>
            <Text
              className={`mt-1 text-xs text-gray-500 dark:text-dark-tertiary ${
                m.fromMe ? 'text-right' : 'text-left'
              }`}
              style={{ fontFamily: 'PlusJakartaSans-Regular' }}
            >
              {formatMessageTime(m.createdAt)}
            </Text>
          </View>
        ))}
      </ScrollView>

      <View
        className="flex-row items-center border-t border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface px-4 py-3 dark:border-dark-border dark:bg-dark-surface"
        style={{ paddingBottom: Math.max(insets.bottom, 8) + 8 }}
      >
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder={tDynamic('messages.typeMessage')}
          className="mr-3 h-11 flex-1 rounded-xl border border-gray-200 dark:border-dark-border bg-cream-50 px-4 text-base text-primary-600 dark:border-dark-border dark:bg-dark-muted dark:text-dark-primary"
          style={{ fontFamily: 'PlusJakartaSans-Regular' }}
          placeholderTextColor={placeholderTextColor}
          onSubmitEditing={handleSend}
        />
        <Pressable
          disabled={!input.trim() || sendMessage.isPending}
          onPress={handleSend}
          className="flex size-11 items-center justify-center rounded-xl bg-primary-600 disabled:opacity-40 dark:bg-dark-action"
        >
          <Text className="text-lg font-bold text-white dark:text-dark-inverse">↑</Text>
        </Pressable>
      </View>
    </View>
  );
}
