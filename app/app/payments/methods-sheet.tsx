import { useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usePaymentMethods } from '../../src/lib/payments';

export default function PaymentsMethodsSheetScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data, isLoading } = usePaymentMethods();
  const methods = data?.items ?? [];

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
          Métodos de pago
        </Text>
        <Text
          className="text-[15px] text-warm-600"
          style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 22 }}
        >
          Administrá tus tarjetas y cuentas.
        </Text>
      </View>

      {isLoading ? (
        <Text
          className="text-center text-base font-bold text-warm-500"
          style={{ fontFamily: 'PlusJakartaSans-Bold' }}
        >
          Cargando...
        </Text>
      ) : null}

      <View style={{ gap: 12 }}>
        {methods.map((m) => (
          <View
            key={m.id}
            className="flex-row items-center justify-between rounded-2xl border border-warm-200 bg-white p-4"
          >
            <Text
              className="text-base font-extrabold text-primary-600"
              style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
            >
              {m.label} {m.last4 ? `···· ${m.last4}` : ''}
            </Text>
            {m.default ? (
              <View className="rounded-full bg-mint-100 px-3 py-1">
                <Text
                  className="text-xs font-extrabold text-mint-600"
                  style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
                >
                  Predeterminado
                </Text>
              </View>
            ) : null}
          </View>
        ))}
      </View>

      <Pressable
        onPress={() => router.push('/payments/add-card')}
        className="h-[54px] items-center justify-center rounded-2xl border-2 border-primary-600 bg-white"
      >
        <Text
          className="text-base font-extrabold text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
        >
          + Agregar tarjeta
        </Text>
      </Pressable>
    </ScrollView>
  );
}
