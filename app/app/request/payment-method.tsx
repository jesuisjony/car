import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';

import {
  PaymentMethodList,
  PrimaryButton,
  RequestHeader,
  RequestScreen,
  TripSummaryCard,
  requestColors,
} from '../../src/components/request/PaperRequestFlow';
import { apiRequest } from '../../src/lib/api';
import { useAppOverlay } from '../../src/providers/AppOverlayProvider';
import { useAuthSession } from '../../src/lib/auth';
import {
  isIdentityVerified,
  triggerDiditIdentityVerification,
} from '../../src/lib/identityVerification';
import type { PaymentMethod } from '../../src/store/requestForm';
import { useRequestFormStore } from '../../src/store/requestForm';

type SelectedRideSummary = {
  id: string;
  originCity: string;
  destinationCity: string;
  departureAt: string;
  seatPriceArsCents: number;
  driverName?: string;
};

export default function RequestPaymentMethodScreen(): JSX.Element {
  const router = useRouter();
  const { showPaymentResult } = useAppOverlay();
  const { isAuthenticated, user } = useAuthSession();
  const { paymentMethod, setPaymentMethod, selectedTripId, origin, destination, date } =
    useRequestFormStore();
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>(paymentMethod);
  const [isStartingVerification, setIsStartingVerification] = useState(false);
  const didAutoStartVerification = useRef(false);

  const { data } = useQuery({
    queryKey: ['rides', selectedTripId, 'payment-summary'],
    queryFn: () =>
      apiRequest<{
        ride: SelectedRideSummary;
      }>(`/rides/${selectedTripId}`),
    enabled: Boolean(selectedTripId),
  });

  const ride = data?.ride;
  const departureDate = ride?.departureAt ? new Date(ride.departureAt) : null;
  const tripTime = departureDate
    ? departureDate.toLocaleTimeString('es-AR', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';
  const tripPrice = ride ? `ARS ${(ride.seatPriceArsCents / 100).toLocaleString('es-AR')}` : '—';

  const startVerification = useCallback(async (): Promise<void> => {
    if (!user?.id || isStartingVerification) {
      return;
    }

    setIsStartingVerification(true);
    try {
      await triggerDiditIdentityVerification(user.id);
    } finally {
      setIsStartingVerification(false);
    }
  }, [isStartingVerification, user?.id]);

  useEffect(() => {
    if (
      !isAuthenticated ||
      !user?.id ||
      isIdentityVerified(user.verificationStatus) ||
      didAutoStartVerification.current
    ) {
      return;
    }

    didAutoStartVerification.current = true;
    void startVerification();
  }, [isAuthenticated, startVerification, user?.id, user?.verificationStatus]);

  const confirmPayment = async (): Promise<void> => {
    if (!isAuthenticated) {
      router.push({ pathname: '/(auth)/sign-up', params: { next: '/request/payment-method' } });
      return;
    }

    if (user?.id && !isIdentityVerified(user.verificationStatus)) {
      await startVerification();
      return;
    }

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
      <RequestHeader title="Elegir método" onBackPress={() => router.back()} />

      <TripSummaryCard
        origin={ride?.originCity ?? origin}
        destination={ride?.destinationCity ?? destination}
        date={
          departureDate?.toLocaleDateString('es-AR', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
          }) ?? date
        }
        time={tripTime}
        driverName={ride?.driverName ?? 'Conductor'}
        price={tripPrice}
      />

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>PAGAR CON</Text>
        <PaymentMethodList
          selectedId={selectedMethod}
          onSelect={(id) => setSelectedMethod(id as PaymentMethod)}
        />
      </View>

      <PrimaryButton size="lg" onPress={confirmPayment}>
        {isStartingVerification
          ? 'Abriendo verificación...'
          : isAuthenticated
            ? 'Confirmar pago'
            : 'Crear cuenta para confirmar'}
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
});
