import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthHeader, AuthProgressBar } from '../../src/components/auth';

export default function SignUpNameScreen(): JSX.Element {
  const router = useRouter();
  const params = useLocalSearchParams<{ mode?: string }>();
  const mode = params.mode === 'social' ? 'social' : 'email';
  const insets = useSafeAreaInsets();
  const [fullName, setFullName] = useState('');

  return (
    <View
      className="flex-1 bg-cream-50 px-6"
      style={{ paddingTop: insets.top + 18, paddingBottom: Math.max(insets.bottom, 16) + 24 }}
    >
      <View style={{ gap: 24 }}>
        <AuthHeader stepText="Paso 1 de 5" onBackPress={() => router.back()} />
        <AuthProgressBar step={1} total={5} />

        <View style={{ gap: 8, marginTop: 24 }}>
          <Text
            className="text-[34px] font-black text-primary-600"
            style={{
              fontFamily: 'PlusJakartaSans-Black',
              fontVariationSettings: "'wght' 900",
              lineHeight: 40,
            }}
          >
            ¿Cómo te llamás?
          </Text>
          <Text
            className="text-[15px] font-semibold text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-SemiBold', lineHeight: 22 }}
          >
            Usá el nombre de tu documento. Lo vamos a mostrar en tu perfil.
          </Text>
        </View>

        <TextInput
          value={fullName}
          onChangeText={setFullName}
          autoCapitalize="words"
          placeholder="Nombre y apellido"
          className="h-[60px] rounded-xl border border-primary-600 bg-white px-4 text-lg font-extrabold text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
          placeholderTextColor="#9FAFC5"
        />
      </View>

      <View className="flex-1" />

      <Pressable
        disabled={fullName.trim().length < 2}
        onPress={() => {
          if (mode === 'social') {
            router.push({ pathname: '/(auth)/sign-up-phone', params: { fullName, mode } });
            return;
          }
          router.push({ pathname: '/(auth)/sign-up-email', params: { fullName } });
        }}
        className="h-[54px] items-center justify-center rounded-2xl bg-primary-600 disabled:opacity-40"
      >
        <Text
          className="text-base font-extrabold text-white"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
        >
          Continuar
        </Text>
      </Pressable>
    </View>
  );
}
