import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { OptionList, SectionCard, StepScreen } from '@car/ui';
import { useSessionStore } from '../../src/store/session';

import { useRequestFormStore } from '../../src/store/requestForm';

type BaggageOptionId = 'backpack' | 'carry-on' | 'large-suitcase';

export default function RequestBaggageScreen(): JSX.Element {
  const router = useRouter();
  const accessToken = useSessionStore((state) => state.accessToken);
  const { baggage, setBaggage } = useRequestFormStore();
  const [selectedBaggage, setSelectedBaggage] = useState<BaggageOptionId>(baggage ?? 'carry-on');

  return (
    <StepScreen
      eyebrow="04h · Solicitar · Equipaje"
      title="Confirmá tu equipaje"
      description="El conductor confirma el espacio disponible antes de aceptar la solicitud."
      onPrimaryPress={() => {
        setBaggage(selectedBaggage);
        router.push(accessToken ? '/request/payment-method' : '/(auth)');
      }}
      primaryLabel={accessToken ? 'Continuar al pago' : 'Crear cuenta para continuar'}
      onSecondaryPress={() => {
        router.push('/request/results');
      }}
      footerNote="Todavía no se te cobra."
    >
      <SectionCard title="Opciones">
        <Text className="text-small text-gray-700">
          Indicá el tamaño principal para asegurar lugar.
        </Text>
      </SectionCard>

      <OptionList
        options={[
          {
            id: 'backpack',
            label: 'Mochila',
            description: 'Equipaje liviano y compacto',
          },
          {
            id: 'carry-on',
            label: 'Carry-on',
            description: 'Valija de cabina',
          },
          {
            id: 'large-suitcase',
            label: 'Valija grande',
            description: 'Sujeto a disponibilidad del baúl',
          },
        ]}
        selectedId={selectedBaggage}
        onSelect={setSelectedBaggage}
      />

      <View className="rounded-xl bg-mint-50 p-3">
        <Text className="text-caption text-mint-700">
          Si aún no tenés cuenta, te pedimos crearla al continuar.
        </Text>
      </View>
    </StepScreen>
  );
}
