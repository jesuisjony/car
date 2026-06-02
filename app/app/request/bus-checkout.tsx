import type { BusPassengerDetails, BusPaymentMethod } from '@car/shared';
import { Icon, type IconName } from '@car/ui';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { createBusCheckout, useBusTrip } from '../../src/lib/bus';
import { useAppOverlay } from '../../src/providers/AppOverlayProvider';
import { useRequestFormStore } from '../../src/store/requestForm';
import {
  InfoRow,
  PrimaryButton,
  RequestHeader,
  RequestScreen,
  TripSummaryCard,
  requestColors,
} from '../../src/components/request/PaperRequestFlow';
import { tDynamic } from '../../src/i18n';
import { formatPriceCents, getCurrentNumberLocale } from '../../src/lib/i18n/format';

const paymentMethods: Array<{
  id: BusPaymentMethod;
  titleKey: string;
  subtitleKey: string;
  iconName: IconName;
}> = [
  {
    id: 'card',
    titleKey: 'request.busPayCard',
    subtitleKey: 'request.busPayCardSubtitle',
    iconName: 'creditCard',
  },
  {
    id: 'mercado_pago',
    titleKey: 'request.busPayMercadoPago',
    subtitleKey: 'request.busPayMercadoPagoSubtitle',
    iconName: 'wallet',
  },
  {
    id: 'modo',
    titleKey: 'request.busPayModo',
    subtitleKey: 'request.busPayModoSubtitle',
    iconName: 'phone',
  },
  {
    id: 'transfer',
    titleKey: 'request.busPayTransfer',
    subtitleKey: 'request.busPayTransferSubtitle',
    iconName: 'landmark',
  },
];

const passengerTypeLabels: Record<string, string> = {
  adult: 'request.passengerAdult',
  kid: 'request.passengerKid',
  older: 'request.passengerOlder',
};

const passengerGenderLabels: Record<string, string> = {
  female: 'request.genderFemale',
  male: 'request.genderMale',
  non_binary: 'request.genderNonBinary',
  prefer_not_to_say: 'request.genderPreferNot',
};

type PassengerSeatSummary = {
  seatNumber: string;
  passenger: BusPassengerDetails | undefined;
};

function hasPassengerDetails(
  passengerSeat: PassengerSeatSummary,
): passengerSeat is { seatNumber: string; passenger: BusPassengerDetails } {
  return Boolean(passengerSeat.passenger);
}

export default function BusCheckoutScreen(): JSX.Element {
  const router = useRouter();
  const { showPaymentResult } = useAppOverlay();
  const {
    selectedBusTripId,
    selectedBusSeatTypeId,
    selectedBusSeatNumbers,
    passengerDetails,
    busPaymentMethod,
    setBusPaymentMethod,
  } = useRequestFormStore();
  const [selectedPaymentMethod, setSelectedPaymentMethod] =
    useState<BusPaymentMethod>(busPaymentMethod);
  const [submitting, setSubmitting] = useState(false);
  const { data } = useBusTrip(selectedBusTripId);
  const trip = data?.trip;
  const selectedSeatType = trip?.seatPrices.find(
    (seatType) => seatType.id === selectedBusSeatTypeId,
  );
  const departure = trip ? new Date(trip.departureAt) : null;
  const price = selectedSeatType
    ? formatPriceCents(selectedSeatType.priceArsCents * selectedBusSeatNumbers.length)
    : '—';
  const passengerSeatDetails = selectedBusSeatNumbers.map((seatNumber, index) => ({
    seatNumber,
    passenger: passengerDetails[index],
  }));

  const confirmCheckout = async (): Promise<void> => {
    const checkoutPassengers = passengerSeatDetails.filter(hasPassengerDetails);

    if (
      !trip ||
      !selectedSeatType ||
      selectedBusSeatNumbers.length === 0 ||
      checkoutPassengers.length !== selectedBusSeatNumbers.length
    ) {
      Alert.alert(tDynamic('request.missingData'), tDynamic('request.missingBusCheckoutData'));
      return;
    }

    setSubmitting(true);
    try {
      setBusPaymentMethod(selectedPaymentMethod);
      await createBusCheckout({
        tripId: trip.id,
        seatTypeId: selectedSeatType.id,
        passengers: checkoutPassengers,
        paymentMethod: selectedPaymentMethod,
      });
      const issuedSeats = selectedBusSeatNumbers.join(', ');
      showPaymentResult({
        status: 'success',
        title:
          selectedBusSeatNumbers.length === 1
            ? tDynamic('request.busTicketConfirmed')
            : tDynamic('request.busTicketsConfirmed'),
        message: tDynamic('request.busTicketsIssuedMessage', {
          count: selectedBusSeatNumbers.length,
          company: trip.company.name,
          seats: issuedSeats,
        }),
      });
      router.push('/request');
    } catch (error) {
      Alert.alert(
        tDynamic('request.busTicketConfirmError'),
        error instanceof Error ? error.message : tDynamic('offer.verificationErrorBody'),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <RequestScreen>
      <RequestHeader title="Checkout" onBackPress={() => router.back()} />

      <TripSummaryCard
        origin={trip?.originCity}
        destination={trip?.destinationCity}
        date={
          departure?.toLocaleDateString(getCurrentNumberLocale(), {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
          }) ?? tDynamic('common.today')
        }
        time={
          departure?.toLocaleTimeString(getCurrentNumberLocale(), {
            hour: '2-digit',
            minute: '2-digit',
          }) ?? '—'
        }
        driverName={trip?.company.name ?? tDynamic('request.busCompany')}
        price={price}
      />

      <View style={styles.summaryCard}>
        <InfoRow
          label={tDynamic('request.passengers')}
          value={tDynamic('request.passengerCount', { count: selectedBusSeatNumbers.length || 0 })}
        />
        <View style={styles.divider} />
        <InfoRow
          label={tDynamic('request.seats')}
          value={`${selectedSeatType?.label ?? '—'} · ${selectedBusSeatNumbers.join(', ') || '—'}`}
        />
        {passengerSeatDetails.map(({ seatNumber, passenger }, index) => (
          <View key={seatNumber} style={styles.passengerSummary}>
            <View style={styles.divider} />
            <InfoRow
              label={tDynamic('request.passengerNumber', { number: index + 1 })}
              value={passenger?.name || '—'}
            />
            <View style={styles.divider} />
            <InfoRow
              label={tDynamic('request.type')}
              value={
                passenger
                  ? tDynamic(
                      passengerTypeLabels[passenger.passengerType] ?? passenger.passengerType,
                    )
                  : '—'
              }
            />
            <View style={styles.divider} />
            <InfoRow label={tDynamic('request.birth')} value={passenger?.dateOfBirth || '—'} />
            <View style={styles.divider} />
            <InfoRow
              label={tDynamic('request.nationality')}
              value={passenger?.nationality || '—'}
            />
            <View style={styles.divider} />
            <InfoRow
              label={tDynamic('request.gender')}
              value={
                passenger
                  ? tDynamic(passengerGenderLabels[passenger.gender] ?? passenger.gender)
                  : '—'
              }
            />
            <View style={styles.divider} />
            <InfoRow
              label={tDynamic('request.document')}
              value={
                passenger
                  ? `${passenger.document.type.toUpperCase()} ${passenger.document.number || '—'}`
                  : '—'
              }
            />
            <View style={styles.divider} />
            <InfoRow label={tDynamic('request.seat')} value={seatNumber} />
          </View>
        ))}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>{tDynamic('request.payWith')}</Text>
        <View style={styles.paymentList}>
          {paymentMethods.map((method) => {
            const selected = method.id === selectedPaymentMethod;

            return (
              <Pressable
                testID={`bus-checkout-payment-method-${method.id}`}
                key={method.id}
                onPress={() => setSelectedPaymentMethod(method.id)}
                style={[styles.paymentRow, selected ? styles.paymentRowSelected : null]}
              >
                <View style={styles.paymentIcon}>
                  <Icon name={method.iconName} size={20} color={requestColors.primary} />
                </View>
                <View style={styles.paymentTextGroup}>
                  <Text style={styles.paymentTitle}>{tDynamic(method.titleKey)}</Text>
                  <Text style={styles.paymentSubtitle}>{tDynamic(method.subtitleKey)}</Text>
                </View>
                {selected ? (
                  <Icon name="circleCheck" size={20} color={requestColors.primary} />
                ) : (
                  <View style={styles.paymentRadio} />
                )}
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.futureCard}>
        <Text style={styles.futureTitle}>{tDynamic('common.comingSoon')}</Text>
        <Text style={styles.futureText}>{tDynamic('request.busPromosComingSoon')}</Text>
      </View>

      <PrimaryButton
        testID="bus-checkout-confirm-button"
        size="lg"
        loading={submitting}
        loadingLabel={tDynamic('common.loading')}
        onPress={() => void confirmCheckout()}
      >
        {tDynamic('request.confirmBusTicket')}
      </PrimaryButton>
    </RequestScreen>
  );
}

const styles = StyleSheet.create({
  summaryCard: {
    gap: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 20,
    backgroundColor: requestColors.surface,
  },
  divider: {
    height: 1,
    backgroundColor: requestColors.border,
  },
  passengerSummary: {
    gap: 12,
  },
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
  paymentList: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 16,
    backgroundColor: requestColors.surface,
  },
  paymentRow: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: requestColors.border,
  },
  paymentRowSelected: {
    backgroundColor: requestColors.subtle,
  },
  paymentIcon: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: requestColors.muted,
  },
  paymentTextGroup: {
    flex: 1,
    gap: 2,
  },
  paymentTitle: {
    color: requestColors.primary,
    fontSize: 15,
    lineHeight: 19,
    fontWeight: '900',
  },
  paymentSubtitle: {
    color: requestColors.secondary,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
  },
  paymentRadio: {
    width: 20,
    height: 20,
    borderWidth: 1.5,
    borderColor: requestColors.border,
    borderRadius: 999,
  },
  futureCard: {
    gap: 5,
    padding: 14,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 18,
    backgroundColor: requestColors.subtle,
  },
  futureTitle: {
    color: requestColors.primary,
    fontSize: 15,
    lineHeight: 19,
    fontWeight: '900',
  },
  futureText: {
    color: requestColors.secondary,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700',
  },
});
