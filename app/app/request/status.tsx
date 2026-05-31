import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { StyleSheet, Text, View } from 'react-native';

import { Icon } from '@car/ui';

import { apiRequest } from '../../src/lib/api';
import { useRequestFormStore } from '../../src/store/requestForm';
import {
  InfoRow,
  PrimaryButton,
  RequestHeader,
  RequestScreen,
  SecondaryButton,
  requestColors,
} from '../../src/components/request/PaperRequestFlow';
import { tDynamic } from '../../src/i18n';
import { formatCurrencyAmount, getCurrentNumberLocale } from '../../src/lib/i18n/format';

type SelectedTripSummary = {
  id: string;
  originCity: string;
  destinationCity: string;
  departureAt: string;
  seatPriceArsCents: number;
  driverName?: string;
};

export default function RequestStatusScreen(): JSX.Element {
  const router = useRouter();
  const { selectedTripId } = useRequestFormStore();
  const { data } = useQuery({
    queryKey: ['trips', selectedTripId, 'request-status'],
    queryFn: () =>
      apiRequest<{
        trip: SelectedTripSummary;
      }>(`/trips/${selectedTripId}`),
    enabled: Boolean(selectedTripId),
  });
  const trip = data?.trip;
  const departureDate = trip?.departureAt ? new Date(trip.departureAt) : null;
  const departureTime =
    departureDate?.toLocaleTimeString(getCurrentNumberLocale(), {
      hour: '2-digit',
      minute: '2-digit',
    }) ?? '18:45';

  return (
    <RequestScreen>
      <RequestHeader onBackPress={() => router.back()} />

      <View style={styles.hero}>
        <View style={styles.successMark}>
          <Icon name="circleCheck" size={44} color={requestColors.primary} strokeWidth={2.25} />
        </View>
        <View style={styles.titleGroup}>
          <Text style={styles.title}>{tDynamic('request.requestSent')}</Text>
          <Text style={styles.subtitle}>
            {tDynamic('request.requestSentSubtitle', {
              driver: trip?.driverName ?? tDynamic('request.theDriver'),
            })}
          </Text>
        </View>
      </View>

      <View style={styles.summaryCard}>
        <InfoRow
          label={tDynamic('request.route')}
          value={`${trip?.originCity ?? 'Buenos Aires'} → ${trip?.destinationCity ?? 'Pinamar'}`}
        />
        <View style={styles.divider} />
        <InfoRow label={tDynamic('request.departure')} value={departureTime} />
        <View style={styles.divider} />
        <InfoRow
          label={tDynamic('offer.price')}
          value={formatCurrencyAmount((trip?.seatPriceArsCents ?? 250000) / 100, 'ARS')}
        />
      </View>

      <View style={styles.noticeCard}>
        <Text style={styles.noticeTitle}>{tDynamic('request.whatNext')}</Text>
        <Text style={styles.noticeText}>{tDynamic('request.requestWhatNextDescription')}</Text>
      </View>

      <View style={styles.actions}>
        <PrimaryButton onPress={() => router.push('/trips')}>
          {tDynamic('request.viewMyTrips')}
        </PrimaryButton>
        <SecondaryButton onPress={() => router.push('/request')}>
          {tDynamic('request.closeDemo')}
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
