import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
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
import { formatPriceCents, getCurrentNumberLocale } from '../../src/lib/i18n/format';
import { useAppOverlay } from '../../src/providers/AppOverlayProvider';
import { useAuthSession } from '../../src/lib/auth';
import { isIdentityInReview, isIdentityVerified } from '../../src/lib/identityVerification';
import { getDiditKycStatus } from '../../src/lib/verification';
import { tDynamic } from '../../src/i18n';
import type { PaymentMethod } from '../../src/store/requestForm';
import { useRequestFormStore } from '../../src/store/requestForm';

type SelectedTripSummary = {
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
    queryKey: ['trips', selectedTripId, 'car-payment-summary'],
    queryFn: () =>
      apiRequest<{
        trip: SelectedTripSummary;
      }>(`/trips/${selectedTripId}`),
    enabled: Boolean(selectedTripId),
  });
  const diditStatusQuery = useQuery({
    queryKey: ['verification', 'kyc-status', user?.id],
    queryFn: () => getDiditKycStatus(user?.id ?? ''),
    enabled: Boolean(isAuthenticated && user?.id),
  });

  const trip = data?.trip;
  const departureDate = trip?.departureAt ? new Date(trip.departureAt) : null;
  const tripTime = departureDate
    ? departureDate.toLocaleTimeString(getCurrentNumberLocale(), {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';
  const tripPrice = trip ? formatPriceCents(trip.seatPriceArsCents) : '—';

  const startVerification = useCallback(async (): Promise<void> => {
    if (!user?.id || isStartingVerification) {
      return;
    }

    setIsStartingVerification(true);
    try {
      router.push(
        '/verification/license-choice?entryPoint=request_checkout&next=/request/payment-method',
      );
    } finally {
      setIsStartingVerification(false);
    }
  }, [isStartingVerification, router, user?.id]);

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
      title: tDynamic('request.paymentProcessed'),
      message: tDynamic('request.paymentProcessedMessage'),
    });
    router.push('/request/status');
  };

  return (
    <RequestScreen>
      <RequestHeader title={tDynamic('request.chooseMethod')} onBackPress={() => router.back()} />

      <TripSummaryCard
        origin={trip?.originCity ?? origin}
        destination={trip?.destinationCity ?? destination}
        date={
          departureDate?.toLocaleDateString(getCurrentNumberLocale(), {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
          }) ?? date
        }
        time={tripTime}
        driverName={trip?.driverName ?? tDynamic('request.driver')}
        price={tripPrice}
      />

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>{tDynamic('request.payWith')}</Text>
        <PaymentMethodList
          selectedId={selectedMethod}
          onSelect={(id) => setSelectedMethod(id as PaymentMethod)}
        />
      </View>

      <PrimaryButton size="lg" onPress={confirmPayment}>
        {isStartingVerification
          ? tDynamic('request.openingVerification')
          : isAuthenticated
            ? tDynamic('request.confirmPayment')
            : tDynamic('request.createAccountToConfirm')}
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
