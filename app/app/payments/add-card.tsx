import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function PaymentsAddCardScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [cardNumber, setCardNumber] = useState('');

  return (
    <View
      className="flex-1 bg-cream-50 px-6"
      style={{ paddingTop: insets.top + 24, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
    >
      <View style={{ gap: 24 }}>
        <Text
          className="text-[22px] text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          onPress={() => router.back()}
        >
          ‹
        </Text>

        <View style={{ gap: 8 }}>
          <Text
            className="text-3xl font-black text-primary-600"
            style={{
              fontFamily: 'PlusJakartaSans-Black',
              fontVariationSettings: "'wght' 900",
              lineHeight: 36,
            }}
          >
            Agregar tarjeta
          </Text>
          <Text
            className="text-[15px] text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 23 }}
          >
            Guardamos métodos para futuros pagos y reservas.
          </Text>
        </View>

        <TextInput
          value={cardNumber}
          onChangeText={setCardNumber}
          keyboardType="number-pad"
          placeholder="0000 0000 0000 0000"
          maxLength={19}
          className="h-[60px] rounded-xl border border-primary-600 bg-white px-4 text-lg font-extrabold tracking-[2px] text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          placeholderTextColor="#9FAFC5"
        />
      </View>

      <View className="flex-1" />

      <Pressable
        disabled={cardNumber.replace(/\s/g, '').length < 16}
        onPress={() => router.push('/payments/choose-method')}
        className="h-[54px] items-center justify-center rounded-2xl bg-primary-600 disabled:opacity-40"
      >
        <Text
          className="text-base font-extrabold text-white"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
        >
          Guardar tarjeta
        </Text>
      </Pressable>
    </View>
  );
}
