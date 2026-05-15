import { Link } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function AuthWelcomeScreen(): JSX.Element {
  const insets = useSafeAreaInsets();

  return (
    <View
      className="flex-1 bg-cream-50 px-6"
      style={{ paddingTop: insets.top + 32, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
    >
      <View className="flex-1 justify-center" style={{ gap: 24 }}>
        <View className="flex size-24 items-center justify-center rounded-[26px] bg-primary-600">
          <Text
            className="text-[34px] font-black text-white"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            A
          </Text>
        </View>

        <View style={{ gap: 8 }}>
          <Text
            className="text-[42px] font-black text-primary-600"
            style={{
              fontFamily: 'PlusJakartaSans-Black',
              fontVariationSettings: "'wght' 900",
              lineHeight: 46,
            }}
          >
            Compartí el viaje.
          </Text>
          <Text
            className="text-base font-semibold text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-SemiBold', lineHeight: 24 }}
          >
            Movete por Buenos Aires y alrededores compartiendo gastos con personas verificadas.
          </Text>
        </View>
      </View>

      <View style={{ gap: 12 }}>
        <Link href="/(auth)/sign-up" asChild>
          <Pressable className="h-[54px] items-center justify-center rounded-lg bg-primary-600">
            <Text
              className="text-base font-extrabold text-white"
              style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
            >
              Crear cuenta
            </Text>
          </Pressable>
        </Link>

        <Link href="/(auth)/sign-in" asChild>
          <Pressable className="h-[52px] items-center justify-center rounded-lg border border-warm-200 bg-white">
            <Text
              className="text-[15px] font-extrabold text-primary-600"
              style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
            >
              Ya tengo cuenta
            </Text>
          </Pressable>
        </Link>
      </View>
    </View>
  );
}
