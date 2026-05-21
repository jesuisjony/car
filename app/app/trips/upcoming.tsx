import { useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TopGlassScrollOverlay, topGlassScrollPaddingTop } from '../../src/components/GlassChrome';
import { useTripsUpcoming } from '../../src/lib/trips';

export default function TripsUpcomingScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data, isLoading } = useTripsUpcoming();
  const trips = data?.items ?? [];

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
        {router.canGoBack() ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.back()}
            className="h-10 w-10 justify-center"
          >
            <Text
              className="text-[28px] text-primary-600"
              style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
            >
              ‹
            </Text>
          </Pressable>
        ) : null}

        {isLoading ? (
          <Text
            className="text-center text-base font-bold text-gray-500"
            style={{ fontFamily: 'PlusJakartaSans-Bold' }}
          >
            Cargando...
          </Text>
        ) : null}

        <View style={{ gap: 12 }}>
          {trips.map((t) => (
            <Pressable
              key={t.id}
              onPress={() => router.push(`/trips/${t.id}`)}
              className="rounded-2xl border border-gray-200 bg-white p-4"
            >
              <View className="flex-row items-start justify-between">
                <View style={{ gap: 4, flex: 1 }}>
                  <Text
                    className="text-base font-extrabold text-primary-600"
                    style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
                  >
                    {t.origin} → {t.destination}
                  </Text>
                  <Text
                    className="text-sm text-gray-500"
                    style={{ fontFamily: 'PlusJakartaSans-Regular' }}
                  >
                    {t.date} · {t.departureTime}
                  </Text>
                  <Text
                    className="text-xs text-gray-500"
                    style={{ fontFamily: 'PlusJakartaSans-Regular' }}
                  >
                    {t.driverName}
                  </Text>
                </View>
                <View className="items-end" style={{ gap: 4 }}>
                  <View className="rounded-full bg-accent-100 px-3 py-1">
                    <Text
                      className="text-xs font-extrabold text-accent-700"
                      style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
                    >
                      Confirmado
                    </Text>
                  </View>
                  <Text
                    className="text-sm font-bold text-primary-600"
                    style={{ fontFamily: 'PlusJakartaSans-Bold' }}
                  >
                    {t.currency} {t.price.toLocaleString('es-AR')}
                  </Text>
                </View>
              </View>
            </Pressable>
          ))}
          {trips.length === 0 && !isLoading ? (
            <Text
              className="text-center text-base font-bold text-gray-500"
              style={{ fontFamily: 'PlusJakartaSans-Bold' }}
            >
              No tenés viajes programados.
            </Text>
          ) : null}
        </View>
      </ScrollView>

      <TopGlassScrollOverlay title="Próximos viajes" />
    </View>
  );
}
