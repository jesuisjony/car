import { useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '../../src/components/AppHeader';

import { signOut } from '../../src/lib/auth';

export default function ProfileSettingsScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const items = [
    { label: 'Editar perfil', onPress: () => router.push('/profile/edit') },
    { label: 'Verificaciones', onPress: () => router.push('/profile/verifications') },
    { label: 'Vehículo', onPress: () => router.push('/profile/vehicle-brand') },
    { label: 'Equipaje del conductor', onPress: () => router.push('/profile/luggage-preferences') },
    { label: 'Métodos de pago', onPress: () => router.push('/payments/methods') },
    { label: 'Billetera', onPress: () => router.push('/payments/wallet') },
    { label: 'Cerrar sesión', onPress: () => void signOut() },
  ];

  return (
    <ScrollView
      className="flex-1 bg-cream-50 dark:bg-dark-bg"
      contentContainerStyle={{
        paddingTop: insets.top + 24,
        paddingBottom: Math.max(insets.bottom, 16) + 32,
        paddingHorizontal: 24,
        gap: 16,
      }}
    >
      <AppHeader title="Configuración" onBackPress={() => router.back()} />

      <View className="rounded-2xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface overflow-hidden">
        {items.map((item, i) => (
          <Pressable
            key={i}
            onPress={item.onPress}
            className={`h-14 flex-row items-center justify-between px-4 ${
              i < items.length - 1 ? 'border-b border-gray-200 dark:border-dark-border' : ''
            }`}
          >
            <Text
              className="text-base font-bold text-primary-600 dark:text-dark-primary"
              style={{ fontFamily: 'PlusJakartaSans-Bold' }}
            >
              {item.label}
            </Text>
            <Text className="text-xl text-gray-400 dark:text-dark-tertiary">›</Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}
