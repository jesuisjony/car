import { useRouter } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function PaymentsReceiptScreen(): JSX.Element {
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
          Movimientos
        </Text>
        <View className="w-10" />
      </View>

      <View className="rounded-2xl border border-warm-200 bg-white p-4" style={{ gap: 12 }}>
        {[
          { label: 'Viaje a Pinamar', amount: '- ARS 2.500', date: '17 may' },
          { label: 'Retiro a Palermo', amount: '- ARS 2.200', date: '15 may' },
          { label: 'Recarga billetera', amount: '+ ARS 10.000', date: '10 may' },
        ].map((item, i) => (
          <View key={i} className="flex-row items-center justify-between py-2">
            <View>
              <Text
                className="text-base font-bold text-primary-600"
                style={{ fontFamily: 'PlusJakartaSans-Bold' }}
              >
                {item.label}
              </Text>
              <Text
                className="text-[13px] text-warm-600"
                style={{ fontFamily: 'PlusJakartaSans-Regular' }}
              >
                {item.date}
              </Text>
            </View>
            <Text
              className={`text-base font-black ${item.amount.startsWith('+') ? 'text-mint-600' : 'text-primary-600'}`}
              style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
            >
              {item.amount}
            </Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
