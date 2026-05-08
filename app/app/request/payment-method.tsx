import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { useAppOverlay } from '../../src/providers/AppOverlayProvider';

import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function RequestPaymentMethodScreen(): JSX.Element {
  const router = useRouter();
  const { showPaymentResult } = useAppOverlay();

  return (
    <FlowScaffoldScreen
      eyebrow="04i · Solicitar · Elegir método"
      title="Elegí método de pago"
      description="Guardamos el método ahora y solo procesamos el cobro si el conductor acepta tu solicitud."
      nextHref="/request/status"
      nextLabel="Confirmar solicitud"
      backHref="/request/baggage"
    >
      <View className="gap-3">
        <Pressable
          className="rounded-xl border border-primary-200 bg-white px-4 py-3"
          onPress={() => {
            showPaymentResult({
              status: 'failed',
              title: 'No pudimos guardar el método',
              message: 'Verifica los datos e intenta nuevamente. Aún no se te cobró nada.',
            });
          }}
        >
          <Text className="text-center font-semibold text-primary-900">
            Simular error del método
          </Text>
        </Pressable>
        <Pressable
          className="rounded-xl border border-mint-500 bg-mint-50 px-4 py-3"
          onPress={() => {
            showPaymentResult({
              status: 'success',
              title: 'Método confirmado',
              message:
                'Tu solicitud fue enviada. Solo procesaremos el cobro si el conductor acepta el viaje.',
            });
            router.push('/request/status');
          }}
        >
          <Text className="text-center font-semibold text-mint-700">
            Guardar método y enviar solicitud
          </Text>
        </Pressable>
      </View>
    </FlowScaffoldScreen>
  );
}
