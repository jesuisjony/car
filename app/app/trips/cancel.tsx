import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function TripsCancelScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View
      className="flex-1 bg-cream-50 px-6"
      style={{ paddingTop: insets.top + 24, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
    >
      <View className="flex-1 items-center justify-center" style={{ gap: 24 }}>
        <View className="flex size-24 items-center justify-center rounded-full bg-peach-100">
          <Text
            className="text-[40px] font-black text-peach-500"
            style={{ fontFamily: 'PlusJakartaSans-Black' }}
          >
            ✕
          </Text>
        </View>

        <View className="items-center" style={{ gap: 8 }}>
          <Text
            className="text-center text-3xl font-black text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            Cancelar viaje
          </Text>
          <Text
            className="text-center text-[15px] text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 22 }}
          >
            ¿Estás seguro? El conductor será notificado.
          </Text>
        </View>
      </View>

      <View style={{ gap: 12 }}>
        <Pressable
          onPress={() => router.replace('/(root)/(tabs)')}
          className="h-[54px] items-center justify-center rounded-2xl bg-peach-500"
        >
          <Text
            className="text-base font-extrabold text-white"
            style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          >
            Sí, cancelar
          </Text>
        </Pressable>
        <Pressable
          onPress={() => router.back()}
          className="h-[54px] items-center justify-center rounded-2xl border-2 border-primary-600 bg-white"
        >
          <Text
            className="text-base font-extrabold text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          >
            Volver
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
