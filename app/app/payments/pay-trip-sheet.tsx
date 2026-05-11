import { useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usePaymentMethods } from '../../src/lib/payments';
import { useRequestFormStore } from '../../src/store/requestForm';

export default function PaymentsPayTripSheetScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data } = usePaymentMethods();
  const methods = data?.items ?? [];
  const { origin, destination } = useRequestFormStore();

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
        className="text-[22px] text-primary-600"
        style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        onPress={() => router.back()}
      >
        ‹
      </Text>

      <View style={{ gap: 8 }}>
        <Text
          className="text-2xl font-black text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
        >
          Pagar viaje
        </Text>
        <Text
          className="text-[15px] text-warm-600"
          style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 22 }}
        >
          {origin || 'Origen'} → {destination || 'Destino'}
        </Text>
      </View>

      <View style={{ gap: 12 }}>
        {methods.map((m) => (
          <Pressable
            key={m.id}
            onPress={() => {}}
            className={`flex-row items-center justify-between rounded-2xl border p-4 ${
              m.default ? 'border-primary-600 bg-white' : 'border-warm-200 bg-white'
            }`}
          >
            <Text
              className="text-base font-extrabold text-primary-600"
              style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
            >
              {m.label} {m.last4 ? `···· ${m.last4}` : ''}
            </Text>
            {m.default ? (
              <View className="size-4 rounded-full border-4 border-primary-600 bg-white" />
            ) : (
              <View className="size-4 rounded-full border-2 border-warm-300 bg-white" />
            )}
          </Pressable>
        ))}
      </View>

      <Pressable
        onPress={() => router.push('/payments/methods-sheet')}
        className="h-[54px] items-center justify-center rounded-2xl border-2 border-primary-600 bg-white"
      >
        <Text
          className="text-base font-extrabold text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
        >
          + Agregar método
        </Text>
      </Pressable>

      <View className="h-4" />

      <Pressable
        onPress={() => router.back()}
        className="h-[54px] items-center justify-center rounded-2xl bg-primary-600"
      >
        <Text
          className="text-base font-extrabold text-white"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
        >
          Confirmar pago
        </Text>
      </Pressable>
    </ScrollView>
  );
}
