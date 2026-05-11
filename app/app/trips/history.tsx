import { useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const trips = [
  {
    id: '1',
    origin: 'Retiro, Buenos Aires',
    destination: 'Mar del Plata',
    date: '15 Dic 2025',
    status: 'Completado',
    price: 'ARS 12.400',
  },
  {
    id: '2',
    origin: 'La Plata',
    destination: 'Córdoba',
    date: '10 Nov 2025',
    status: 'Completado',
    price: 'ARS 28.000',
  },
  {
    id: '3',
    origin: 'Rosario',
    destination: 'Buenos Aires',
    date: '5 Oct 2025',
    status: 'Cancelado',
    price: '-',
  },
];

export default function TripsHistoryScreen(): JSX.Element {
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
        Historial de viajes
      </Text>

      <View style={{ gap: 12 }}>
        {trips.map((t) => (
          <Pressable
            key={t.id}
            onPress={() => router.push(`/trips/receipts`)}
            className="rounded-2xl border border-warm-200 bg-white p-4"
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
                  className="text-sm text-warm-500"
                  style={{ fontFamily: 'PlusJakartaSans-Regular' }}
                >
                  {t.date}
                </Text>
              </View>
              <View className="items-end" style={{ gap: 4 }}>
                <Text
                  className={`text-xs font-semibold ${t.status === 'Completado' ? 'text-mint-500' : 'text-gray-400'}`}
                  style={{ fontFamily: 'PlusJakartaSans-SemiBold' }}
                >
                  {t.status}
                </Text>
                <Text
                  className="text-sm font-bold text-primary-600"
                  style={{ fontFamily: 'PlusJakartaSans-Bold' }}
                >
                  {t.price}
                </Text>
              </View>
            </View>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}
