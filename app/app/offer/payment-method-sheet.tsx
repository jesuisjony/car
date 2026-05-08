import { Link } from 'expo-router';
import { Text } from 'react-native';

import { SectionCard } from '@car/ui';

import { useOfferStep } from '../../src/hooks/useFlowStep';
import { FlowScaffoldScreen } from '../../src/components/flow/FlowScaffoldScreen';

export default function OfferPaymentMethodSheetScreen(): JSX.Element {
  useOfferStep('payment-method-sheet');

  return (
    <FlowScaffoldScreen
      eyebrow="03u · Ofrecer · Método de pago sheet"
      title="Método para procesar pagos"
      description="Elegí tarjeta o cuenta bancaria para continuar."
      nextHref="/offer/pickup-review"
      nextLabel="Continuar"
      backHref="/offer/price"
    >
      <SectionCard title="Opciones">
        <Link href="/offer/add-card-sheet" className="text-sm font-semibold text-primary-700">
          Agregar tarjeta
        </Link>
        <Link
          href="/offer/bank-details-sheet"
          className="mt-2 text-sm font-semibold text-primary-700"
        >
          Cargar datos bancarios
        </Link>
        <Text className="mt-2 text-xs text-gray-500">
          También podés volver y agregar saldo desde el flujo de precio.
        </Text>
      </SectionCard>
    </FlowScaffoldScreen>
  );
}
