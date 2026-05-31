import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon, type IconName } from '@car/ui';

import {
  PrimaryButton,
  RequestHeader,
  RequestScreen,
  SectionLabel,
  TripSummaryCard,
  requestColors,
} from '../../src/components/request/PaperRequestFlow';
import { apiRequest } from '../../src/lib/api';
import { formatPriceCents, getCurrentNumberLocale } from '../../src/lib/i18n/format';
import { tDynamic } from '../../src/i18n';
import type { BaggageOption } from '../../src/store/requestForm';
import { useRequestFormStore } from '../../src/store/requestForm';

type SelectedTripSummary = {
  id: string;
  originCity: string;
  destinationCity: string;
  departureAt: string;
  seatPriceArsCents: number;
  driverName?: string;
};

type BaggageItem = {
  id: BaggageOption;
  titleKey: string;
  subtitleKey: string;
  iconName: IconName;
};

const baggageItems: BaggageItem[] = [
  {
    id: 'backpack',
    titleKey: 'request.baggageBackpack',
    subtitleKey: 'request.baggageBackpackSubtitle',
    iconName: 'backpack',
  },
  {
    id: 'carry-on',
    titleKey: 'request.baggageCarryOn',
    subtitleKey: 'request.baggageCarryOnSubtitle',
    iconName: 'briefcase',
  },
  {
    id: 'large-suitcase',
    titleKey: 'request.baggageLargeSuitcase',
    subtitleKey: 'request.baggageLargeSuitcaseSubtitle',
    iconName: 'luggage',
  },
];

export default function RequestBaggageScreen(): JSX.Element {
  const router = useRouter();

  const { baggage, date, origin, destination, selectedTripId, setBaggage } = useRequestFormStore();
  const { data } = useQuery({
    queryKey: ['trips', selectedTripId, 'car-summary'],
    queryFn: () =>
      apiRequest<{
        trip: SelectedTripSummary;
      }>(`/trips/${selectedTripId}`),
    enabled: Boolean(selectedTripId),
  });
  const [selectedBaggage, setSelectedBaggage] = useState<BaggageOption[]>(baggage);
  const trip = data?.trip;

  const backToTripDetail = (): void => {
    router.back();
  };

  const continueFlow = (): void => {
    setBaggage(selectedBaggage);
    router.push('/request/payment-method');
  };

  const toggleBaggage = (baggageId: BaggageOption): void => {
    setSelectedBaggage((current) =>
      current.includes(baggageId)
        ? current.filter((item) => item !== baggageId)
        : [...current, baggageId],
    );
  };

  const departureDate = trip ? new Date(trip.departureAt) : null;
  const tripOrigin = trip?.originCity ?? (origin || 'Buenos Aires');
  const tripDestination = trip?.destinationCity ?? (destination || 'Pinamar');
  const tripDate =
    departureDate?.toLocaleDateString(getCurrentNumberLocale(), {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }) ??
    date ??
    tDynamic('common.today');
  const tripTime =
    departureDate?.toLocaleTimeString(getCurrentNumberLocale(), {
      hour: '2-digit',
      minute: '2-digit',
    }) ?? '—';
  const tripDriverName = trip?.driverName ?? tDynamic('request.driver');
  const tripPrice = trip != null ? formatPriceCents(trip.seatPriceArsCents) : '—';

  return (
    <RequestScreen>
      <RequestHeader title={tDynamic('request.baggage')} onBackPress={backToTripDetail} />

      <View style={styles.titleGroup}>
        <Text style={styles.eyebrow}>{tDynamic('request.baggage').toLocaleUpperCase()}</Text>
        <Text style={styles.title}>{tDynamic('request.baggageQuestion')}</Text>
        <Text style={styles.description}>{tDynamic('request.baggageRequestSubtitle')}</Text>
      </View>

      <TripSummaryCard
        origin={tripOrigin}
        destination={tripDestination}
        date={tripDate}
        time={tripTime}
        driverName={tripDriverName}
        price={tripPrice}
      />

      <View style={styles.sectionHeader}>
        <SectionLabel>{tDynamic('request.selectBaggage')}</SectionLabel>
        <Text style={styles.sectionMeta}>
          {selectedBaggage.length === 0
            ? tDynamic('request.canChooseSeveral')
            : tDynamic('request.selectedCount', { count: selectedBaggage.length })}
        </Text>
      </View>

      <View style={styles.card}>
        {baggageItems.map((item) => {
          const selected = selectedBaggage.includes(item.id);

          return (
            <Pressable
              key={item.id}
              onPress={() => toggleBaggage(item.id)}
              style={[styles.row, selected ? styles.rowSelected : null]}
            >
              <View style={styles.iconBox}>
                <Icon
                  name={item.iconName}
                  size={20}
                  color={requestColors.primary}
                  strokeWidth={2.2}
                />
              </View>
              <View style={styles.rowTextGroup}>
                <Text style={styles.rowTitle}>{tDynamic(item.titleKey)}</Text>
                <Text style={styles.rowSubtitle}>{tDynamic(item.subtitleKey)}</Text>
              </View>
              <View style={[styles.selectionMark, selected ? styles.selectionMarkActive : null]}>
                {selected ? <View style={styles.selectionTick} /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.spacer} />

      <PrimaryButton size="lg" onPress={continueFlow}>
        {tDynamic('request.continueToPayment')}
      </PrimaryButton>
      <Text style={styles.footerNote}>{tDynamic('request.notChargedYet')}</Text>
    </RequestScreen>
  );
}

const styles = StyleSheet.create({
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
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  sectionMeta: {
    color: requestColors.tertiary,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
  },
  card: {
    gap: 10,
    padding: 16,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 18,
    backgroundColor: requestColors.surface,
  },
  row: {
    minHeight: 70,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 16,
    backgroundColor: requestColors.surface,
  },
  rowSelected: {
    borderColor: requestColors.action,
    backgroundColor: requestColors.subtle,
  },
  iconBox: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 14,
    backgroundColor: requestColors.muted,
  },
  rowTextGroup: {
    flex: 1,
    gap: 3,
  },
  rowTitle: {
    color: requestColors.primary,
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '900',
  },
  rowSubtitle: {
    color: requestColors.secondary,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
  selectionMark: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: requestColors.disabledBorder,
    borderRadius: 8,
    backgroundColor: requestColors.surface,
  },
  selectionMarkActive: {
    borderColor: requestColors.accentBorder,
    backgroundColor: requestColors.accent,
  },
  selectionTick: {
    width: 8,
    height: 14,
    marginTop: -2,
    borderRightWidth: 2.5,
    borderBottomWidth: 2.5,
    borderColor: requestColors.primary,
    transform: [{ rotate: '45deg' }],
  },
  spacer: {
    flexGrow: 1,
  },
  footerNote: {
    color: requestColors.secondary,
    textAlign: 'center',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
  },
});
