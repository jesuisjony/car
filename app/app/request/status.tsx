import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Icon } from '@car/ui';

import { useTrip } from '../../src/lib/trips';
import { useRequestFormStore } from '../../src/store/requestForm';
import {
  InfoRow,
  PrimaryButton,
  RequestHeader,
  RequestScreen,
  SecondaryButton,
  requestColors,
} from '../../src/components/request/PaperRequestFlow';
import { formatCurrencyAmount } from '../../src/lib/i18n/format';

export default function RequestStatusScreen(): JSX.Element {
  const router = useRouter();
  const { selectedTripId } = useRequestFormStore();
  const { data } = useTrip(selectedTripId ?? 'trip-401');
  const trip = data?.trip;

  return (
    <RequestScreen>
      <RequestHeader onBackPress={() => router.back()} />

      <View style={styles.hero}>
        <View style={styles.successMark}>
          <Icon name="circleCheck" size={44} color={requestColors.primary} strokeWidth={2.25} />
        </View>
        <View style={styles.titleGroup}>
          <Text style={styles.title}>Solicitud enviada</Text>
          <Text style={styles.subtitle}>
            {trip?.driverName ?? 'El conductor'} recibió tu solicitud. Te avisamos apenas la acepte.
          </Text>
        </View>
      </View>

      <View style={styles.summaryCard}>
        <InfoRow
          label="Ruta"
          value={`${trip?.origin ?? 'Buenos Aires'} → ${trip?.destination ?? 'Pinamar'}`}
        />
        <View style={styles.divider} />
        <InfoRow label="Salida" value={trip?.departureTime ?? '18:45'} />
        <View style={styles.divider} />
        <InfoRow
          label="Precio"
          value={formatCurrencyAmount(trip?.price ?? 2500, trip?.currency ?? 'ARS')}
        />
      </View>

      <View style={styles.noticeCard}>
        <Text style={styles.noticeTitle}>Qué sigue</Text>
        <Text style={styles.noticeText}>
          El asiento queda reservado cuando el conductor acepta. Si no responde, podés elegir otro
          viaje sin costo.
        </Text>
      </View>

      <View style={styles.actions}>
        <PrimaryButton onPress={() => router.push('/trips')}>Ver mis viajes</PrimaryButton>
        <SecondaryButton
          onPress={() => router.push(`/request/rating?tripId=${selectedTripId ?? ''}`)}
        >
          Cerrar demo
        </SecondaryButton>
      </View>
    </RequestScreen>
  );
}

const styles = StyleSheet.create({
  hero: {
    alignItems: 'center',
    gap: 18,
    paddingTop: 12,
  },
  successMark: {
    width: 96,
    height: 96,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: requestColors.accentBorder,
    borderRadius: 999,
    backgroundColor: requestColors.accent,
  },
  titleGroup: {
    alignItems: 'center',
    gap: 8,
  },
  title: {
    color: requestColors.primary,
    textAlign: 'center',
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '900',
  },
  subtitle: {
    color: requestColors.secondary,
    textAlign: 'center',
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '600',
  },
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
  noticeCard: {
    gap: 6,
    padding: 16,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 20,
    backgroundColor: requestColors.subtle,
  },
  noticeTitle: {
    color: requestColors.primary,
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '900',
  },
  noticeText: {
    color: requestColors.secondary,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  actions: {
    marginTop: 'auto',
    gap: 12,
  },
});
