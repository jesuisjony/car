import { useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTripsHistory } from '../../src/lib/trips';

function BackArrow({ onPress }: { onPress: () => void }): JSX.Element {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} className="h-10 w-10 justify-center">
      <Text
        className="text-[28px] text-primary-600"
        style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
      >
        ‹
      </Text>
    </Pressable>
  );
}

export default function TripsHistoryScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data, isLoading } = useTripsHistory();
  const trips = data?.items ?? [];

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
      <BackArrow onPress={() => router.back()} />

      <Text
        className="text-2xl font-black text-primary-600"
        style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
      >
        Historial de viajes
      </Text>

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
            onPress={() => router.push(`/trips/receipts?tripId=${t.id}`)}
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
                  {t.date}
                </Text>
              </View>
              <View className="items-end" style={{ gap: 4 }}>
                <Text
                  className={`text-xs font-semibold ${
                    t.status === 'completed' ? 'text-success' : 'text-gray-400'
                  }`}
                  style={{ fontFamily: 'PlusJakartaSans-SemiBold' }}
                >
                  {t.status === 'completed' ? 'Completado' : 'Cancelado'}
                </Text>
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
      </View>
    </ScrollView>
  );
}
