import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  PaymentMethodList,
  PrimaryButton,
  RequestHeader,
  RequestScreen,
  TripSummaryCard,
  requestColors,
} from '../../src/components/request/PaperRequestFlow';
import { useAppOverlay } from '../../src/providers/AppOverlayProvider';
import type { PaymentMethod } from '../../src/store/requestForm';
import { useRequestFormStore } from '../../src/store/requestForm';

export default function RequestPaymentMethodScreen(): JSX.Element {
  const router = useRouter();
  const { showPaymentResult } = useAppOverlay();
  const { paymentMethod, setPaymentMethod } = useRequestFormStore();
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>(paymentMethod);

  const confirmPayment = (): void => {
    setPaymentMethod(selectedMethod);
    showPaymentResult({
      status: 'success',
      title: 'Pago procesado',
      message: 'Ya podés continuar. Le avisamos al conductor que solicitaste un asiento.',
    });
    router.push('/request/status');
  };

  return (
    <RequestScreen>
      <RequestHeader title="Elegir método" onBackPress={() => router.push('/request/baggage')} />

      <TripSummaryCard />

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>PAGAR CON</Text>
        <PaymentMethodList
          selectedId={selectedMethod}
          onSelect={(id) => setSelectedMethod(id as PaymentMethod)}
        />
      </View>

      <View style={styles.divider} />

      <PrimaryButton size="lg" onPress={confirmPayment}>
        Confirmar pago
      </PrimaryButton>
    </RequestScreen>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 8,
  },
  sectionLabel: {
    paddingLeft: 4,
    color: requestColors.secondary,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  divider: {
    flexGrow: 1,
    height: 1,
    backgroundColor: requestColors.border,
  },
});
