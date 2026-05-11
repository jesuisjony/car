import { useRouter } from 'expo-router';
import { useState } from 'react';

import { OptionList, StepScreen } from '@car/ui';
import { useAppOverlay } from '../../src/providers/AppOverlayProvider';

import { useRequestFormStore } from '../../src/store/requestForm';

type PaymentMethodId = 'card' | 'mercado-pago' | 'cash';

export default function RequestPaymentMethodScreen(): JSX.Element {
  const router = useRouter();
  const { showPaymentResult } = useAppOverlay();
  const { paymentMethod, setPaymentMethod } = useRequestFormStore();
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodId>(
    paymentMethod ?? 'mercado-pago',
  );

  return (
    <StepScreen
      eyebrow="04i · Solicitar · Elegir método"
      title="Elegí método de pago"
      description="Guardamos el método ahora y solo procesamos el cobro si el conductor acepta tu solicitud."
      onPrimaryPress={() => {
        setPaymentMethod(selectedMethod);
        showPaymentResult({
          status: 'success',
          title: 'Método confirmado',
          message:
            'Tu solicitud fue enviada. Solo procesaremos el cobro si el conductor acepta el viaje.',
        });
        router.push('/request/status');
      }}
      primaryLabel="Confirmar solicitud"
      onSecondaryPress={() => {
        router.push('/request/baggage');
      }}
    >
      <OptionList
        options={[
          {
            id: 'mercado-pago',
            label: 'Mercado Pago',
            description: 'Débito, crédito o saldo en cuenta',
          },
          {
            id: 'card',
            label: 'Tarjeta guardada',
            description: 'Visa terminada en 4421',
          },
          {
            id: 'cash',
            label: 'Efectivo',
            description: 'Pagás al iniciar el viaje',
          },
        ]}
        selectedId={selectedMethod}
        onSelect={setSelectedMethod}
      />
    </StepScreen>
  );
}
