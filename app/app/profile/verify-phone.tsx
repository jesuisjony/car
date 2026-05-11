import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function ProfileVerifyPhoneScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [code, setCode] = useState('');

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
            Verificar teléfono
          </Text>
          <Text
            className="text-[15px] text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 22 }}
          >
            Te enviamos un código SMS a +54 11 1234 5678
          </Text>
        </View>

        <TextInput
          value={code}
          onChangeText={setCode}
          keyboardType="number-pad"
          maxLength={6}
          placeholder="Código de 6 dígitos"
          className="h-[60px] rounded-xl border border-primary-600 bg-white px-4 text-center text-2xl font-extrabold text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold', letterSpacing: 8 }}
          placeholderTextColor="#9FAFC5"
        />
      </View>

      <View className="flex-1" />

      <Pressable
        disabled={code.trim().length !== 6}
        onPress={() => router.back()}
        className="h-[54px] items-center justify-center rounded-2xl bg-primary-600 disabled:opacity-40"
      >
        <Text
          className="text-base font-extrabold text-white"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
        >
          Verificar
        </Text>
      </Pressable>
    </View>
  );
}
