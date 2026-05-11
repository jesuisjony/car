import { useRouter } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function RequestDriverProfileScreen(): JSX.Element {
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
      {/* Header */}
      <View className="flex-row items-center justify-between">
        <Text
          className="text-[22px] text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          onPress={() => router.back()}
        >
          ‹
        </Text>
        <View className="rounded-full bg-mint-100 px-3 py-1.5">
          <Text
            className="text-xs font-black text-mint-700"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            Verificado
          </Text>
        </View>
      </View>

      {/* Avatar + info */}
      <View className="flex-row items-center gap-3.5">
        <View className="flex size-[78px] items-center justify-center rounded-[39px] border-2 border-primary-600 bg-primary-100">
          <Text
            className="text-[28px] font-black text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            CG
          </Text>
        </View>
        <View className="flex-1">
          <Text
            className="text-2xl font-black text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            Cecilia Greirson
          </Text>
          <Text
            className="mt-1.5 text-[15px] text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-Regular' }}
          >
            Palermo, Buenos Aires
          </Text>
          <Text
            className="mt-1.5 text-sm font-black text-mint-600"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            4,9 · 27 viajes
          </Text>
        </View>
      </View>

      {/* Bio */}
      <View className="rounded-[22px] border border-warm-200 bg-white p-4">
        <Text
          className="text-base text-warm-700"
          style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 24 }}
        >
          Viajo seguido hacia Retiro y Aeroparque. Coordino el punto de encuentro por mensaje antes
          de salir.
        </Text>
      </View>

      {/* Info banner */}
      <View className="rounded-[22px] border border-primary-200 bg-primary-50 p-3.5">
        <Text
          className="text-[13px] font-extrabold text-primary-500"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold', lineHeight: 18 }}
        >
          Los viajes de Car son una actividad no profesional y sin fines lucrativos
        </Text>
      </View>

      {/* Verifications */}
      <View className="rounded-[22px] border border-warm-200 bg-white overflow-hidden">
        <View className="h-12 flex-row items-center justify-between border-b border-warm-200 px-4.5">
          <Text
            className="text-[15px] font-black text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            Identidad validada
          </Text>
          <View className="size-3 rounded-md bg-mint-500" />
        </View>
        <View className="h-12 flex-row items-center justify-between border-b border-warm-200 px-4.5">
          <Text
            className="text-[15px] font-black text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            Licencia de conducir
          </Text>
          <View className="size-3 rounded-md bg-mint-500" />
        </View>
        <View className="h-12 flex-row items-center justify-between border-b border-warm-200 px-4.5">
          <Text
            className="text-[15px] font-black text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            Vehículo verificado
          </Text>
          <View className="size-3 rounded-md bg-mint-500" />
        </View>
        <View className="h-12 flex-row items-center justify-between px-4.5">
          <Text
            className="text-[15px] font-black text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            Antecedentes penales
          </Text>
          <View className="size-3 rounded-md bg-gray-300" />
        </View>
      </View>
    </ScrollView>
  );
}
