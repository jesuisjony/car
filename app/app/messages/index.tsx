import { useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TopGlassScrollOverlay, topGlassScrollPaddingTop } from '../../src/components/GlassChrome';
import { useThreads } from '../../src/lib/chat';

export default function MessagesScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data, isLoading } = useThreads();
  const threads = data?.items ?? [];

  if (isLoading) {
    return (
      <View className="flex-1 bg-cream-50">
        <View
          className="flex-1 items-center justify-center"
          style={{ paddingTop: topGlassScrollPaddingTop(insets.top) }}
        >
          <Text
            className="text-base font-bold text-gray-500"
            style={{ fontFamily: 'PlusJakartaSans-Bold' }}
          >
            Cargando...
          </Text>
        </View>
        <TopGlassScrollOverlay title="Mensajes" />
      </View>
    );
  }

  if (threads.length === 0) {
    return (
      <View className="flex-1 bg-cream-50">
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingTop: topGlassScrollPaddingTop(insets.top),
            paddingBottom: Math.max(insets.bottom, 16) + 100,
            paddingHorizontal: 24,
            gap: 16,
            flexGrow: 1,
          }}
        >
          <View className="flex-1 items-center justify-center" style={{ gap: 16, minHeight: 320 }}>
            <Text
              className="text-center text-lg font-extrabold text-gray-500"
              style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
            >
              No tenés mensajes aún
            </Text>
            <Text
              className="text-center text-body text-gray-600"
              style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 22 }}
            >
              Cuando confirmes un viaje vas a poder chatear con el conductor o pasajero.
            </Text>
          </View>
        </ScrollView>
        <TopGlassScrollOverlay title="Mensajes" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-cream-50">
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingTop: topGlassScrollPaddingTop(insets.top),
          paddingBottom: Math.max(insets.bottom, 16) + 100,
          paddingHorizontal: 24,
          gap: 16,
        }}
      >
        <View style={{ gap: 0 }}>
          {threads.map((t, i) => (
            <Pressable
              key={t.id}
              onPress={() => router.push(`/messages/${t.id}`)}
              className={`rounded-2xl border border-gray-200 bg-white p-4 ${
                i < threads.length - 1 ? 'mb-3' : ''
              }`}
            >
              <View className="flex-row items-start justify-between">
                <View className="flex-row items-center" style={{ gap: 12 }}>
                  <View className="flex size-12 items-center justify-center rounded-full border-2 border-primary-600 bg-primary-100">
                    <Text
                      className="text-sm font-black text-primary-600"
                      style={{
                        fontFamily: 'PlusJakartaSans-Black',
                        fontVariationSettings: "'wght' 900",
                      }}
                    >
                      {t.participantInitials}
                    </Text>
                  </View>
                  <View style={{ gap: 2 }}>
                    <Text
                      className="text-base font-extrabold text-primary-600"
                      style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
                    >
                      {t.participantName}
                    </Text>
                    <Text
                      className={`text-sm ${t.unread ? 'font-bold text-primary-600' : 'text-gray-500'}`}
                      style={{
                        fontFamily: t.unread ? 'PlusJakartaSans-Bold' : 'PlusJakartaSans-Regular',
                      }}
                    >
                      {t.lastMessage}
                    </Text>
                  </View>
                </View>
                <View className="items-end" style={{ gap: 4 }}>
                  <Text
                    className="text-xs font-semibold text-gray-500"
                    style={{ fontFamily: 'PlusJakartaSans-SemiBold' }}
                  >
                    {t.lastMessageTime}
                  </Text>
                  {t.unread ? <View className="size-2.5 rounded-full bg-gray-500" /> : null}
                </View>
              </View>
            </Pressable>
          ))}
        </View>
      </ScrollView>

      <TopGlassScrollOverlay title="Mensajes" />
    </View>
  );
}
