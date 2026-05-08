import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

export default function SignUpEmailScreen(): JSX.Element {
  const router = useRouter();
  const params = useLocalSearchParams<{ fullName?: string }>();
  const fullName = params.fullName ?? '';
  const [email, setEmail] = useState('');

  return (
    <View className="flex-1 justify-between bg-cream-50 px-6 py-10">
      <View>
        <Text className="text-xs font-semibold uppercase tracking-wide text-primary-500">
          01f · Cuenta · Email
        </Text>
        <Text className="mt-3 text-3xl font-bold text-primary-900">Cual es tu email?</Text>
        <Text className="mt-3 text-base text-gray-600">
          Te enviamos confirmaciones y notificaciones importantes.
        </Text>
        <TextInput
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          placeholder="tu@email.com"
          className="mt-8 rounded-xl border border-gray-300 bg-white px-4 py-3"
        />
      </View>

      <Pressable
        disabled={!email.includes('@')}
        onPress={() => {
          router.push({ pathname: '/(auth)/sign-up-phone', params: { fullName, email } });
        }}
        className="rounded-xl bg-primary-600 px-4 py-3 disabled:opacity-40"
      >
        <Text className="text-center font-semibold text-white">Continuar</Text>
      </Pressable>
    </View>
  );
}
