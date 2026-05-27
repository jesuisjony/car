import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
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
import { formatPriceCents, getCurrentNumberLocale } from '../../src/lib/i18n/format';
import { useAppOverlay } from '../../src/providers/AppOverlayProvider';
import { useAuthSession } from '../../src/lib/auth';
import {
  isIdentityInReview,
  isIdentityVerified,
  resumeDiditIdentityVerification,
} from '../../src/lib/identityVerification';
import { getDiditKycStatus } from '../../src/lib/verification';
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

  const { data } = useQuery({
    queryKey: ['rides', selectedTripId, 'payment-summary'],
    queryFn: () =>
      apiRequest<{
        ride: SelectedRideSummary;
      }>(`/rides/${selectedTripId}`),
    enabled: Boolean(selectedTripId),
  });
  const diditStatusQuery = useQuery({
    queryKey: ['verification', 'kyc-status', user?.id],
    queryFn: () => getDiditKycStatus(user?.id ?? ''),
    enabled: Boolean(isAuthenticated && user?.id),
  });

  const ride = data?.ride;
  const departureDate = ride?.departureAt ? new Date(ride.departureAt) : null;
  const tripTime = departureDate
    ? departureDate.toLocaleTimeString(getCurrentNumberLocale(), {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';
  const tripPrice = ride ? formatPriceCents(ride.seatPriceArsCents) : '—';

  const startVerification = useCallback(async (): Promise<void> => {
    if (!user?.id || isStartingVerification) {
      return;
    }

    setIsStartingVerification(true);
    try {
      const resumeUrl = diditStatusQuery.data?.verificationUrl;
      const result = resumeUrl
        ? await resumeDiditIdentityVerification({
            sessionToken: diditStatusQuery.data?.sessionToken,
            verificationUrl: resumeUrl,
          })
        : null;

      if (!result) {
        router.push('/verification/license-choice');
        return;
      }

      if (result.type === 'failed') {
        Alert.alert('No pudimos abrir Didit', result.message);
      }
    } finally {
      setIsStartingVerification(false);
    }
  }, [
    diditStatusQuery.data?.sessionToken,
    diditStatusQuery.data?.verificationUrl,
    isStartingVerification,
    router,
    user?.id,
  ]);

  const confirmPayment = async (): Promise<void> => {
    if (!isAuthenticated) {
      router.push({ pathname: '/(auth)/sign-up', params: { next: '/request/payment-method' } });
      return;
    }

    const latestKycStatus = user?.id
      ? ((await diditStatusQuery.refetch()).data ?? diditStatusQuery.data)
      : null;
    const localVerificationStatus = latestKycStatus?.localStatus ?? null;
    const identityVerified =
      isIdentityVerified(user?.verificationStatus) || isIdentityVerified(localVerificationStatus);
    const identityInReview =
      isIdentityInReview(user?.verificationStatus) || isIdentityInReview(localVerificationStatus);

    if (user?.id && !identityVerified) {
      if (identityInReview) {
        router.replace('/(root)/(tabs)');
        return;
      }

      await startVerification();
      const refreshedKycStatus = (await diditStatusQuery.refetch()).data;

      if (isIdentityInReview(refreshedKycStatus?.localStatus)) {
        router.replace('/(root)/(tabs)');
      }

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
          departureDate?.toLocaleDateString(getCurrentNumberLocale(), {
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
