import { useRouter } from 'expo-router';
import type React from 'react';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { LuggageCapacity, TripPreferences } from '@car/shared';
import { Icon, PrimaryButton, type IconName } from '@car/ui';

import {
  OfferCard,
  OfferHeader,
  OfferProgressBar,
  OfferTitleBlock,
  offerColors,
} from '../../src/components/offer/PaperOfferFlow';
import { useAuthSession } from '../../src/lib/auth';
import { useDriverDashboard } from '../../src/lib/driver';
import { formatLocalizedCurrencyAmount } from '../../src/lib/priceFormat';
import { createTrip } from '../../src/lib/trips';
import { useCurrentUser } from '../../src/lib/user';
import { useOfferFormStore } from '../../src/store/offerForm';
import { tDynamic } from '../../src/i18n';
import { TripPreferenceIcons } from '../../src/components/TripPreferenceIcons';

function formatBaggageSummary(baggage: LuggageCapacity): string {
  const parts = [
    baggage.small > 0 ? `${baggage.small} mochila${baggage.small === 1 ? '' : 's'}` : null,
    baggage.medium > 0 ? `${baggage.medium} cabina${baggage.medium === 1 ? '' : 's'}` : null,
    baggage.large > 0 ? `${baggage.large} grande${baggage.large === 1 ? '' : 's'}` : null,
  ].filter((part): part is string => part != null);

  return parts.length > 0 ? parts.join(' · ') : tDynamic('luggage.none');
}

function formatTripPreferencesSummary(preferences: TripPreferences): string {
  const allowedCount = Object.values(preferences).filter(Boolean).length;

  return tDynamic('tripPreferences.allowedCount', { count: allowedCount });
}

function parseShortDate(value: string): Date | null {
  const [dayValue, monthValue, yearValue] = value.split('/');
  const day = Number(dayValue);
  const month = Number(monthValue);
  const year = Number(yearValue);

  if (!Number.isInteger(day) || !Number.isInteger(month) || !Number.isInteger(year)) {
    return null;
  }

  const fullYear = year < 100 ? 2000 + year : year;
  const date = new Date(fullYear, month - 1, day);

  if (date.getFullYear() !== fullYear || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null;
  }

  return date;
}

function buildDepartureAt(date: string, time: string): string | null {
  const departure = parseShortDate(date);
  const [hoursValue, minutesValue] = time.split(':');
  const hours = Number(hoursValue);
  const minutes = Number(minutesValue);

  if (
    !departure ||
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return null;
  }

  departure.setHours(hours, minutes, 0, 0);

  return departure.toISOString();
}

function priceToCents(value: string): number | null {
  const amount = Number(value);

  if (!Number.isFinite(amount) || amount <= 0) {
    return null;
  }

  return Math.round(amount * 100);
}

export default function OfferPickupReviewScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user: sessionUser } = useAuthSession();
  const { data: userData } = useCurrentUser();
  const { data: dashboardData, refetch: refetchDriverDashboard } = useDriverDashboard();
  const { origin, destination, date, time, seats, baggage, tripPreferences, price, meetingPoint } =
    useOfferFormStore();
  const [isPublishing, setIsPublishing] = useState(false);
  const userId = sessionUser?.id ?? userData?.user?.id ?? '';
  const missingRequirements = dashboardData?.profile.missingRequirements ?? [];
  const hasMissingRequirements = missingRequirements.length > 0 || !dashboardData;

  const handlePublishPress = async (): Promise<void> => {
    if (isPublishing) {
      return;
    }

    if (!userId) {
      Alert.alert(
        tDynamic('offer.publishErrorLoginTitle'),
        tDynamic('offer.publishErrorLoginBody'),
      );
      return;
    }

    setIsPublishing(true);

    try {
      const latestDashboard = (await refetchDriverDashboard()).data ?? dashboardData;
      const activeMissingRequirements = latestDashboard?.profile.missingRequirements ?? [
        'identity',
      ];

      if (activeMissingRequirements.length === 0) {
        const departureAt = buildDepartureAt(date, time);
        const seatPriceArsCents = priceToCents(price);

        if (!origin.trim() || !destination.trim() || !departureAt || !seatPriceArsCents) {
          Alert.alert(
            tDynamic('offer.publishErrorDataTitle'),
            tDynamic('offer.publishErrorDataBody'),
          );
          return;
        }

        await createTrip({
          originCity: origin.trim(),
          destinationCity: destination.trim(),
          departureAt,
          availableSeats: seats,
          luggageCapacity: baggage,
          tripPreferences,
          seatPriceArsCents,
        });

        router.replace('/offer/review-pending?result=trip-created');
        return;
      }

      if (activeMissingRequirements.includes('identity')) {
        router.push('/verification/license-choice?entryPoint=offer_publish');
        return;
      }

      await refetchDriverDashboard();
      router.replace('/offer/review-pending');
    } catch (error) {
      Alert.alert(
        tDynamic('offer.publishErrorGenericTitle'),
        error instanceof Error ? error.message : tDynamic('offer.verificationErrorBody'),
      );
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: insets.top + 24, paddingBottom: Math.max(insets.bottom, 16) + 112 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <OfferHeader stepText={tDynamic('offer.reviewStep')} onBackPress={() => router.back()} />
        <OfferProgressBar step={10} total={10} />
        <OfferTitleBlock
          title={tDynamic('offer.reviewTripQuestion')}
          subtitle={tDynamic('offer.reviewTripSubtitle')}
        />

        <OfferCard style={styles.tripCard}>
          <View style={styles.routeHeader}>
            <View style={styles.routeCopy}>
              <Text style={styles.cardEyebrow}>{tDynamic('trips.trip').toUpperCase()}</Text>
              <Text style={styles.routeTitle} numberOfLines={2}>
                {origin || tDynamic('offer.origin')} →{' '}
                {destination || tDynamic('offer.destination')}
              </Text>
            </View>
            <View style={styles.priceBadge}>
              <Text style={styles.priceLabel}>{tDynamic('offer.perPassenger').toUpperCase()}</Text>
              <View style={styles.priceValueRow}>
                <Text style={styles.priceValue}>{formatLocalizedCurrencyAmount('ARS', price)}</Text>
                <View style={styles.freePill}>
                  <Text style={styles.freePillText}>{tDynamic('common.free')}</Text>
                </View>
              </View>
            </View>
          </View>

          <View style={styles.divider} />

          <ReviewDetailRow
            iconName="calendar"
            label={tDynamic('offer.departure')}
            value={`${date || tDynamic('offer.date')} · ${time || tDynamic('offer.time')}`}
            onPress={() => router.push('/offer/schedule')}
          />
          <ReviewDetailRow
            iconName="user"
            label={tDynamic('offer.seatsAndLuggage')}
            value={`${seats} ${tDynamic(seats === 1 ? 'offer.seatLower' : 'offer.seatsLower')} · ${formatBaggageSummary(baggage)}`}
            onPress={() => router.push('/offer/seats')}
          />
          <ReviewDetailRow
            iconName="settings"
            label={tDynamic('tripPreferences.title')}
            value={formatTripPreferencesSummary(tripPreferences)}
            onPress={() => router.push('/offer/trip-preferences')}
            trailing={
              <TripPreferenceIcons
                preferences={tripPreferences}
                color={offerColors.primary}
                disabledColor={offerColors.tertiary}
                backgroundColor={offerColors.muted}
                borderColor={offerColors.border}
              />
            }
          />
          <ReviewDetailRow
            iconName="mapPin"
            label={tDynamic('offer.meetingPointTitle')}
            value={meetingPoint || tDynamic('offer.toBeDefined')}
            onPress={() => router.push('/offer/meeting-point')}
          />
        </OfferCard>

        <VerificationNotice
          verified={!hasMissingRequirements}
          text={
            hasMissingRequirements
              ? tDynamic('offer.publishVerificationNotice')
              : tDynamic('offer.publishVerifiedNotice')
          }
        />
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) + 16 }]}>
        <PrimaryButton size="lg" onPress={() => void handlePublishPress()} disabled={isPublishing}>
          {isPublishing ? tDynamic('common.loading') : tDynamic('offer.publishTrip')}
        </PrimaryButton>
      </View>
    </View>
  );
}

function ReviewDetailRow({
  iconName,
  label,
  value,
  onPress,
  trailing,
}: {
  iconName: IconName;
  label: string;
  value: string;
  onPress: () => void;
  trailing?: React.ReactNode;
}): JSX.Element {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.detailRow}>
      <View style={styles.detailIcon}>
        <Icon name={iconName} size={17} color={offerColors.secondary} strokeWidth={2.4} />
      </View>
      <View style={styles.detailCopy}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={styles.detailValue} numberOfLines={2}>
          {value}
        </Text>
      </View>
      {trailing}
      <Icon name="chevronRight" size={18} color={offerColors.tertiary} strokeWidth={2.5} />
    </Pressable>
  );
}

function VerificationNotice({ verified, text }: { verified: boolean; text: string }): JSX.Element {
  return (
    <View style={[styles.notice, verified ? styles.verifiedNotice : styles.pendingNotice]}>
      <View style={[styles.noticeIcon, verified ? styles.verifiedNoticeIcon : null]}>
        <Icon
          name={verified ? 'circleCheck' : 'shieldCheck'}
          size={17}
          color={verified ? offerColors.surface : offerColors.primary}
          strokeWidth={2.6}
        />
      </View>
      <Text style={styles.noticeText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: offerColors.app,
  },
  scroll: {
    flex: 1,
    minHeight: 0,
  },
  scrollContent: {
    gap: 24,
    paddingHorizontal: 24,
  },
  footer: {
    flexShrink: 0,
    paddingHorizontal: 24,
    paddingTop: 12,
    backgroundColor: offerColors.app,
  },
  tripCard: {
    gap: 14,
    padding: 18,
  },
  routeHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 14,
  },
  routeCopy: {
    minWidth: 0,
    flex: 1,
    gap: 5,
  },
  cardEyebrow: {
    color: offerColors.tertiary,
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
    lineHeight: 15,
  },
  routeTitle: {
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 22,
    fontWeight: '900',
    lineHeight: 27,
  },
  priceBadge: {
    alignItems: 'flex-end',
    borderRadius: 16,
    backgroundColor: offerColors.accent,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  priceLabel: {
    color: offerColors.secondary,
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 9,
    lineHeight: 12,
  },
  priceValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  priceValue: {
    color: offerColors.secondary,
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 14,
    fontWeight: '900',
    lineHeight: 19,
    textDecorationLine: 'line-through',
  },
  freePill: {
    borderRadius: 999,
    backgroundColor: offerColors.action,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  freePillText: {
    color: offerColors.surface,
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 10,
    fontWeight: '900',
    lineHeight: 13,
  },
  divider: {
    height: 1,
    backgroundColor: offerColors.border,
  },
  detailRow: {
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  detailIcon: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    backgroundColor: offerColors.muted,
  },
  detailCopy: {
    minWidth: 0,
    flex: 1,
    gap: 2,
  },
  detailLabel: {
    color: offerColors.tertiary,
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 11,
    lineHeight: 15,
  },
  detailValue: {
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-ExtraBold',
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 20,
  },
  notice: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  pendingNotice: {
    borderColor: offerColors.border,
    backgroundColor: offerColors.subtle,
  },
  verifiedNotice: {
    borderColor: offerColors.accentBorder,
    backgroundColor: offerColors.surface,
  },
  noticeIcon: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    backgroundColor: offerColors.accent,
  },
  verifiedNoticeIcon: {
    backgroundColor: offerColors.action,
  },
  noticeText: {
    minWidth: 0,
    flex: 1,
    color: offerColors.secondary,
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 13,
    lineHeight: 19,
  },
});
