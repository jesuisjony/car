import { useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const threads = [
  {
    id: '1',
    name: 'Cecilia Greirson',
    message: '¿Nos encontramos en la puerta principal?',
    time: '10:30',
    unread: true,
  },
  {
    id: '2',
    name: 'Marcos Díaz',
    message: 'Perfecto, te espero ahí.',
    time: 'Ayer',
    unread: false,
  },
  {
    id: '3',
    name: 'Lucía Fernández',
    message: 'Gracias por el viaje.',
    time: 'Lun',
    unread: false,
  },
];

export default function MessagesScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();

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
      <Text
        className="text-2xl font-black text-primary-600"
        style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
      >
        Mensajes
      </Text>

      <View style={{ gap: 0 }}>
        {threads.map((t, i) => (
          <Pressable
            key={t.id}
            onPress={() => router.push(`/messages/${t.id}`)}
            className={`rounded-2xl border border-warm-200 bg-white p-4 ${i < threads.length - 1 ? 'mb-3' : ''}`}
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
                    {t.name
                      .split(' ')
                      .map((n) => n[0])
                      .join('')}
                  </Text>
                </View>
                <View style={{ gap: 2 }}>
                  <Text
                    className="text-base font-extrabold text-primary-600"
                    style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
                  >
                    {t.name}
                  </Text>
                  <Text
                    className={`text-sm ${t.unread ? 'font-bold text-primary-600' : 'text-warm-500'}`}
                    style={{
                      fontFamily: t.unread ? 'PlusJakartaSans-Bold' : 'PlusJakartaSans-Regular',
                    }}
                  >
                    {t.message}
                  </Text>
                </View>
              </View>
              <View className="items-end" style={{ gap: 4 }}>
                <Text
                  className="text-xs font-semibold text-warm-500"
                  style={{ fontFamily: 'PlusJakartaSans-SemiBold' }}
                >
                  {t.time}
                </Text>
                {t.unread ? <View className="size-2.5 rounded-full bg-peach-500" /> : null}
              </View>
            </View>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}
