import { Text, View } from 'react-native';

import { SectionCard } from '@car/ui';

import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';
import { useSessionStore } from '../../src/store/session';

export default function RequestBaggageScreen(): JSX.Element {
  const accessToken = useSessionStore((state) => state.accessToken);

  return (
    <FlowScaffoldScreen
      eyebrow="04h · Solicitar · Equipaje"
      title="Confirmá tu equipaje"
      description="El conductor confirma el espacio disponible antes de aceptar la solicitud."
      nextHref={accessToken ? '/request/payment-method' : '/(auth)'}
      nextLabel={accessToken ? 'Continuar al pago' : 'Crear cuenta para continuar'}
      backHref="/request/demo-trip"
      footerNote="Todavía no se te cobra."
    >
      <SectionCard title="Opciones">
        <Text className="text-sm text-gray-700">Mochila, carry-on o valija grande.</Text>
      </SectionCard>

      <View className="rounded-xl bg-mint-50 p-3">
        <Text className="text-xs text-mint-700">
          Si aún no tenés cuenta, te pedimos crearla al continuar.
        </Text>
      </View>
    </FlowScaffoldScreen>
  );
}
