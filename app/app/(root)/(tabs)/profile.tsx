import { Link } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { SectionCard } from '@car/ui';

import { signOut } from '../../../src/lib/auth';

export default function ProfileTab(): JSX.Element {
  return (
    <View testID="profile-screen" className="flex-1 bg-cream-50 px-5 py-12">
      <Text testID="profile-screen-title" className="text-2xl font-bold text-primary-900">
        07a · Perfil · Resumen
      </Text>
      <Text className="mt-2 text-gray-600">
        Gestiona verificaciones, vehículo y ajustes de cuenta.
      </Text>

      <View className="mt-6 gap-3">
        <SectionCard title="Perfil">
          <Link href="/profile/edit" className="text-sm font-semibold text-primary-700">
            Editar perfil
          </Link>
          <Link
            href="/profile/verifications"
            className="mt-2 text-sm font-semibold text-primary-700"
          >
            Verificaciones
          </Link>
          <Link href="/profile/settings" className="mt-2 text-sm font-semibold text-primary-700">
            Ajustes
          </Link>
        </SectionCard>

        <SectionCard title="Vehículo">
          <Link href="/profile/vehicle-summary" className="text-sm font-semibold text-primary-700">
            Resumen de vehículo
          </Link>
          <Link
            href="/profile/public-driver"
            className="mt-2 text-sm font-semibold text-primary-700"
          >
            Perfil público conductor
          </Link>
          <Link
            href="/profile/public-passenger"
            className="mt-2 text-sm font-semibold text-primary-700"
          >
            Perfil público pasajero
          </Link>
        </SectionCard>
      </View>

      <Pressable
        testID="profile-sign-out-button"
        className="mt-6 rounded-xl bg-gray-800 px-4 py-3"
        onPress={() => {
          void signOut();
        }}
      >
        <Text className="text-center font-semibold text-white">Cerrar sesión</Text>
      </Pressable>
    </View>
  );
}
