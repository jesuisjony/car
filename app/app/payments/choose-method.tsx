import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function PaymentsChooseMethodScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();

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
            Elegir método
          </Text>
        </View>

        <View style={{ gap: 12 }}>
          <Pressable className="h-[70px] flex-row items-center justify-between rounded-xl border-2 border-primary bg-white px-4">
            <Text
              className="text-base font-black text-primary-600"
              style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
            >
              dLocal
            </Text>
            <View
              className="size-[22px] rounded-full bg-primary"
              style={{ width: 22, height: 22 }}
            />
          </Pressable>
          <Pressable
            onPress={() => router.push('/payments/add-card')}
            className="h-[70px] flex-row items-center justify-between rounded-xl border border-gray-200 bg-white px-4"
          >
            <Text
              className="text-base font-bold text-primary-600"
              style={{ fontFamily: 'PlusJakartaSans-Bold' }}
            >
              Agregar tarjeta
            </Text>
            <Text className="text-2xl text-gray-600">+</Text>
          </Pressable>
        </View>
      </View>

      <View className="flex-1" />

      <Pressable
        onPress={() => router.push('/payments/confirm-payment')}
        className="h-[54px] items-center justify-center rounded-2xl bg-primary-600"
      >
        <Text
          className="text-base font-extrabold text-white"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
        >
          Confirmar
        </Text>
      </Pressable>
    </View>
  );
}
