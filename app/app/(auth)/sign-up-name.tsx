import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

export default function SignUpNameScreen(): JSX.Element {
  const router = useRouter();
  const params = useLocalSearchParams<{ mode?: string }>();
  const mode = params.mode === 'social' ? 'social' : 'email';
  const [fullName, setFullName] = useState('');

  return (
    <View className="flex-1 justify-between bg-cream-50 px-6 py-10">
      <View>
        <Text className="text-xs font-semibold uppercase tracking-wide text-primary-500">
          01e · Cuenta · Nombre
        </Text>
        <Text className="mt-3 text-3xl font-bold text-primary-900">
          Cómo querés que te llamemos?
        </Text>
        <Text className="mt-3 text-base text-gray-600">
          Este nombre se mostrará en viajes y mensajes.
        </Text>
        <TextInput
          value={fullName}
          onChangeText={setFullName}
          autoCapitalize="words"
          placeholder="Nombre y apellido"
          className="mt-8 rounded-xl border border-gray-300 bg-white px-4 py-3"
        />
      </View>

      <Pressable
        disabled={fullName.trim().length < 2}
        onPress={() => {
          if (mode === 'social') {
            router.push({ pathname: '/(auth)/sign-up-phone', params: { fullName, mode } });
            return;
          }

          router.push({ pathname: '/(auth)/sign-up-email', params: { fullName } });
        }}
        className="rounded-xl bg-primary-600 px-4 py-3 disabled:opacity-40"
      >
        <Text className="text-center font-semibold text-white">Continuar</Text>
      </Pressable>
    </View>
  );
}
