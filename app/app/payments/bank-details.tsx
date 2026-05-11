import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function PaymentsBankDetailsScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [bank, setBank] = useState('');
  const [account, setAccount] = useState('');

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
            className="text-2xl font-black text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            Datos bancarios
          </Text>
          <Text
            className="text-[15px] text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-Regular', lineHeight: 22 }}
          >
            Para recibir tus retiros de manera segura.
          </Text>
        </View>

        <View style={{ gap: 12 }}>
          <View style={{ gap: 4 }}>
            <Text
              className="text-sm font-bold text-warm-600"
              style={{ fontFamily: 'PlusJakartaSans-Bold' }}
            >
              Banco
            </Text>
            <TextInput
              value={bank}
              onChangeText={setBank}
              placeholder="Ej: Santander"
              className="h-[52px] rounded-xl border border-warm-200 bg-white px-4 text-base font-bold text-primary-600"
              style={{ fontFamily: 'PlusJakartaSans-Bold' }}
              placeholderTextColor="#9FAFC5"
            />
          </View>
          <View style={{ gap: 4 }}>
            <Text
              className="text-sm font-bold text-warm-600"
              style={{ fontFamily: 'PlusJakartaSans-Bold' }}
            >
              CBU / Alias
            </Text>
            <TextInput
              value={account}
              onChangeText={setAccount}
              placeholder="Ej: 0000000000000000000000"
              className="h-[52px] rounded-xl border border-warm-200 bg-white px-4 text-base font-bold text-primary-600"
              style={{ fontFamily: 'PlusJakartaSans-Bold' }}
              placeholderTextColor="#9FAFC5"
            />
          </View>
        </View>
      </View>

      <View className="h-8" />

      <Pressable
        disabled={!bank.trim() || !account.trim()}
        onPress={() => router.back()}
        className="h-[54px] items-center justify-center rounded-2xl bg-primary-600 disabled:opacity-40"
      >
        <Text
          className="text-base font-extrabold text-white"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
        >
          Guardar
        </Text>
      </Pressable>
    </ScrollView>
  );
}
