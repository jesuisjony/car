import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function ProfileEditScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('Cecilia Greirson');
  const [email, setEmail] = useState('cecilia@example.com');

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
            Editar perfil
          </Text>
        </View>

        <View style={{ gap: 12 }}>
          <View style={{ gap: 4 }}>
            <Text
              className="text-sm font-bold text-warm-600"
              style={{ fontFamily: 'PlusJakartaSans-Bold' }}
            >
              Nombre
            </Text>
            <TextInput
              value={name}
              onChangeText={setName}
              className="h-[52px] rounded-xl border border-warm-200 bg-white px-4 text-base font-bold text-primary-600"
              style={{ fontFamily: 'PlusJakartaSans-Bold' }}
            />
          </View>
          <View style={{ gap: 4 }}>
            <Text
              className="text-sm font-bold text-warm-600"
              style={{ fontFamily: 'PlusJakartaSans-Bold' }}
            >
              Email
            </Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              className="h-[52px] rounded-xl border border-warm-200 bg-white px-4 text-base font-bold text-primary-600"
              style={{ fontFamily: 'PlusJakartaSans-Bold' }}
            />
          </View>
        </View>
      </View>

      <View className="flex-1" />

      <Pressable
        onPress={() => router.back()}
        className="h-[54px] items-center justify-center rounded-2xl bg-primary-600"
      >
        <Text
          className="text-base font-extrabold text-white"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
        >
          Guardar cambios
        </Text>
      </Pressable>
    </View>
  );
}
