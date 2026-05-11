import { useRouter } from 'expo-router';
import { Text } from 'react-native';

import { SectionCard, StepScreen } from '@car/ui';

export default function ProfileVerificationsScreen(): JSX.Element {
  const router = useRouter();

  return (
    <StepScreen
      eyebrow="07c · Perfil · Verificaciones"
      title="Verificaciones"
      description="Aquí verás el estado actual de tus verificaciones. Solo mostraremos acciones de recuperación cuando alguna venza o falle."
      onSecondaryPress={() => {
        router.push('/(root)/(tabs)/profile');
      }}
    >
      <SectionCard title="Identidad">
        <Text className="text-small text-gray-700">En revisión</Text>
        <Text className="text-caption leading-5 text-gray-500">
          Cuando la revisión finalice, actualizaremos este estado y te avisaremos desde la app.
        </Text>
      </SectionCard>

      <SectionCard title="Teléfono">
        <Text className="text-small text-mint-700">Verificado</Text>
        <Text className="text-caption leading-5 text-gray-500">
          Si cambia tu número o una verificación expira, podrás revalidarlo desde aquí.
        </Text>
      </SectionCard>

      <SectionCard title="Vehículo">
        <Text className="text-small text-gray-700">Disponible solo para conductores</Text>
        <Text className="text-caption leading-5 text-gray-500">
          Esta sección se habilita cuando comienzas el flujo para ofrecer un viaje.
        </Text>
      </SectionCard>
    </StepScreen>
  );
}
