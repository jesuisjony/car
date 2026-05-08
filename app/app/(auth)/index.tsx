import { Link } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

export default function AuthWelcomeScreen(): JSX.Element {
  return (
    <View className="flex-1 justify-between bg-cream-50 px-6 py-10">
      <View>
        <Text className="text-xs font-semibold uppercase tracking-wide text-primary-500">
          01 · Bienvenida
        </Text>
        <Text className="mt-3 text-4xl font-bold text-primary-900">Seguí con tu viaje</Text>
        <Text className="mt-3 text-base leading-6 text-gray-600">
          Para reservar este viaje necesitamos crear tu cuenta o iniciar sesión.
        </Text>
      </View>

      <View className="gap-3">
        <Link href="/(auth)/sign-up" asChild>
          <Pressable className="rounded-xl bg-primary-600 px-4 py-3">
            <Text className="text-center font-semibold text-white">Crear cuenta</Text>
          </Pressable>
        </Link>

        <Link href="/(auth)/sign-in" asChild>
          <Pressable className="rounded-xl border border-primary-200 bg-white px-4 py-3">
            <Text className="text-center font-semibold text-primary-900">Ya tengo cuenta</Text>
          </Pressable>
        </Link>
      </View>
    </View>
  );
}
