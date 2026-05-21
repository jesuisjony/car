import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { BusSeatMap } from '../../src/components/bus/BusSeatMap';
import { useBusTrip } from '../../src/lib/bus';
import { useRequestFormStore } from '../../src/store/requestForm';
import {
  PrimaryButton,
  RequestHeader,
  RequestScreen,
  requestColors,
} from '../../src/components/request/PaperRequestFlow';

export default function BusSeatPickerScreen(): JSX.Element {
  const router = useRouter();
  const {
    selectedBusTripId,
    selectedBusSeatTypeId,
    selectedBusSeatNumber,
    setSelectedBusSeatNumber,
  } = useRequestFormStore();
  const { data, isLoading } = useBusTrip(selectedBusTripId);
  const trip = data?.trip;
  const selectedSeatType = trip?.seatPrices.find(
    (seatType) => seatType.id === selectedBusSeatTypeId,
  );

  if (isLoading || !trip) {
    return (
      <RequestScreen centered>
        <Text style={styles.loadingText}>Cargando asientos...</Text>
      </RequestScreen>
    );
  }

  return (
    <RequestScreen>
      <RequestHeader title="Elegir asiento" onBackPress={() => router.back()} />

      <View style={styles.titleGroup}>
        <Text style={styles.eyebrow}>ASIENTOS</Text>
        <Text style={styles.title}>Elegí piso y asiento</Text>
        <Text style={styles.description}>
          Estás viendo butacas {selectedSeatType?.label.toLowerCase() ?? 'disponibles'}. Los
          asientos ocupados o de otra categoría aparecen bloqueados.
        </Text>
      </View>

      <BusSeatMap
        trip={trip}
        selectedSeatTypeId={selectedBusSeatTypeId}
        selectedSeatNumber={selectedBusSeatNumber}
        onSelectSeatNumber={setSelectedBusSeatNumber}
      />

      <PrimaryButton
        size="lg"
        disabled={!selectedBusSeatNumber}
        onPress={() => router.push('/request/bus-passenger')}
      >
        Continuar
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
});
