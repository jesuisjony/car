import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { BusSeatMap } from '../../src/components/bus/BusSeatMap';
import { useBusTrip } from '../../src/lib/bus';
import { MAX_BUS_PASSENGERS, useRequestFormStore } from '../../src/store/requestForm';
import {
  PrimaryButton,
  RequestHeader,
  RequestScreen,
  requestColors,
} from '../../src/components/request/PaperRequestFlow';
import { tDynamic } from '../../src/i18n';

export default function BusSeatPickerScreen(): JSX.Element {
  const router = useRouter();
  const {
    selectedBusTripId,
    selectedBusSeatTypeId,
    selectedBusSeatNumbers,
    setSelectedBusSeatNumbers,
  } = useRequestFormStore();
  const { data, isLoading } = useBusTrip(selectedBusTripId);
  const trip = data?.trip;
  const selectedSeatType = trip?.seatPrices.find(
    (seatType) => seatType.id === selectedBusSeatTypeId,
  );
  const selectedSeatCount = selectedBusSeatNumbers.length;

  const toggleSeatNumber = (seatNumber: string): void => {
    if (selectedBusSeatNumbers.includes(seatNumber)) {
      setSelectedBusSeatNumbers(selectedBusSeatNumbers.filter((number) => number !== seatNumber));
      return;
    }

    if (selectedBusSeatNumbers.length < MAX_BUS_PASSENGERS) {
      setSelectedBusSeatNumbers([...selectedBusSeatNumbers, seatNumber]);
    }
  };

  if (isLoading || !trip) {
    return (
      <RequestScreen centered>
        <Text style={styles.loadingText}>{tDynamic('request.loadingSeats')}</Text>
      </RequestScreen>
    );
  }

  return (
    <RequestScreen>
      <RequestHeader title={tDynamic('request.chooseSeat')} onBackPress={() => router.back()} />

      <View style={styles.titleGroup}>
        <Text style={styles.eyebrow}>{tDynamic('request.seats').toLocaleUpperCase()}</Text>
        <Text style={styles.title}>{tDynamic('request.chooseDeckAndSeat')}</Text>
        <Text style={styles.description}>
          {tDynamic('request.seatPickerDescription', {
            type: selectedSeatType?.label.toLowerCase() ?? tDynamic('request.availableSeats'),
            count: MAX_BUS_PASSENGERS,
          })}
        </Text>
      </View>

      <View style={styles.selectionSummary}>
        <Text style={styles.selectionSummaryTitle}>
          {selectedSeatCount === 1
            ? tDynamic('request.oneSeatSelected')
            : tDynamic('request.seatsSelected', { count: selectedSeatCount })}
        </Text>
        <Text style={styles.selectionSummaryText}>
          {selectedSeatCount > 0
            ? selectedBusSeatNumbers.join(', ')
            : tDynamic('request.chooseAtLeastOneSeat')}
        </Text>
      </View>

      <BusSeatMap
        trip={trip}
        selectedSeatTypeId={selectedBusSeatTypeId}
        selectedSeatNumbers={selectedBusSeatNumbers}
        maxSelectable={MAX_BUS_PASSENGERS}
        onToggleSeatNumber={toggleSeatNumber}
      />

      <PrimaryButton
        testID="bus-seats-continue-button"
        size="lg"
        disabled={selectedSeatCount === 0}
        onPress={() => router.push('/request/bus-passenger')}
      >
        {tDynamic('request.continueWithPassengers')}
      </PrimaryButton>
    </RequestScreen>
  );
}

const styles = StyleSheet.create({
  loadingText: {
    color: requestColors.secondary,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '800',
  },
  titleGroup: {
    gap: 8,
  },
  eyebrow: {
    color: requestColors.tertiary,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  title: {
    color: requestColors.primary,
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '900',
  },
  description: {
    color: requestColors.secondary,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '700',
  },
  selectionSummary: {
    gap: 4,
    padding: 14,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 18,
    backgroundColor: requestColors.surface,
  },
  selectionSummaryTitle: {
    color: requestColors.primary,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '900',
  },
  selectionSummaryText: {
    color: requestColors.secondary,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
});
