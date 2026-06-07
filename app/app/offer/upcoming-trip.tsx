import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Icon, getPressedFeedbackStyle } from '@car/ui';

import {
  OfferButton,
  OfferCard,
  OfferHeader,
  OfferScreen,
  OfferTitleBlock,
  offerColors,
} from '../../src/components/offer/PaperOfferFlow';
import { getCurrentLanguage, i18n, tDynamic } from '../../src/i18n';
import { useDriverUpcoming } from '../../src/lib/driver';

function formatCurrency(currency: string, value: number): string {
  return `${currency} ${Math.round(value).toLocaleString(getCurrentLanguage())}`;
}

function formatPluralPath(baseKey: string, count: number): string {
  const category = new Intl.PluralRules(getCurrentLanguage()).select(count);
  const pluralKey = `${baseKey}.${category}`;

  if (i18n.exists(pluralKey)) {
    return tDynamic(pluralKey, { count });
  }

  return tDynamic(`${baseKey}.other`, { count });
}

type RequestDecision = 'approved' | 'rejected';

export default function OfferUpcomingTripScreen(): JSX.Element {
  const router = useRouter();
  const { tripId } = useLocalSearchParams<{ tripId?: string | string[] }>();
  const { data, isLoading } = useDriverUpcoming();
  const [requestDecisions, setRequestDecisions] = useState<Record<string, RequestDecision>>({});
  const resolvedTripId = Array.isArray(tripId) ? tripId[0] : tripId;
  const fallbackTrip = resolvedTripId
    ? undefined
    : (data?.items.find((item) => (item.pendingRequestCount ?? 0) > 0) ?? data?.items[0]);
  const trip =
    typeof resolvedTripId === 'string'
      ? data?.items.find((item) => item.id === resolvedTripId)
      : fallbackTrip;
  const pendingRequests = trip?.pendingRequests ?? [];
  const approvedRequestCount = Object.values(requestDecisions).filter(
    (decision) => decision === 'approved',
  ).length;

  if (isLoading) {
    return (
      <OfferScreen scroll>
        <OfferHeader onBackPress={() => router.back()} stepText={tDynamic('common.loading')} />
        <OfferCard>
          <Text
            style={{
              color: offerColors.secondary,
              fontFamily: 'PlusJakartaSans-Regular',
              fontSize: 16,
              lineHeight: 22,
            }}
          >
            {tDynamic('common.loading')}
          </Text>
        </OfferCard>
      </OfferScreen>
    );
  }

  if (!trip) {
    return (
      <OfferScreen
        scroll
        footer={
          <OfferButton variant="secondary" onPress={() => router.back()}>
            {tDynamic('common.back')}
          </OfferButton>
        }
      >
        <OfferHeader onBackPress={() => router.back()} stepText={tDynamic('common.errorGeneric')} />
        <OfferCard>
          <Text
            style={{
              color: offerColors.secondary,
              fontFamily: 'PlusJakartaSans-Regular',
              fontSize: 16,
              lineHeight: 22,
            }}
          >
            {tDynamic('common.errorGeneric')}
          </Text>
        </OfferCard>
      </OfferScreen>
    );
  }

  return (
    <OfferScreen
      scroll
      footer={
        <View style={{ gap: 12 }}>
          <OfferButton onPress={() => router.push('/offer/start-trip')}>
            {tDynamic('trips.startTrip')}
          </OfferButton>
          <OfferButton variant="secondary" onPress={() => router.back()}>
            {tDynamic('trips.cancelTrip')}
          </OfferButton>
        </View>
      }
    >
      <OfferHeader onBackPress={() => router.back()} stepText={tDynamic('verification.pending')} />

      <OfferTitleBlock
        title={`${trip.origin} → ${trip.destination}`}
        subtitle={`${trip.date} · ${trip.departureTime} · ${formatPluralPath('trips.seatsAvailable', trip.availableSeats)}`}
        compact
      />

      <TripRoutePreview origin={trip.origin} destination={trip.destination} />

      <TripTimeGrid
        departureTime={trip.departureTime}
        arrivalTime={trip.arrivalTime}
        duration={trip.duration}
        seats={`${trip.seats - trip.availableSeats + approvedRequestCount}/${trip.seats}`}
      />

      <OfferCard style={{ gap: 14 }}>
        <TripSummaryRow
          label={tDynamic('offer.pricePerSeat')}
          value={formatCurrency(trip.currency, trip.price)}
        />
        {typeof trip.totalAmount === 'number' ? (
          <>
            <View style={{ height: 1, backgroundColor: offerColors.border }} />
            <TripSummaryRow
              label={tDynamic('offer.availableBalance')}
              value={formatCurrency(trip.currency, trip.totalAmount)}
            />
          </>
        ) : null}
        {trip.conditions.length > 0 ? (
          <>
            <View style={{ height: 1, backgroundColor: offerColors.border }} />
            <View style={{ gap: 10 }}>
              <Text
                style={{
                  color: offerColors.primary,
                  fontFamily: 'PlusJakartaSans-Black',
                  fontSize: 14,
                  lineHeight: 18,
                }}
              >
                {tDynamic('tripPreferences.title')}
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {trip.conditions.map((condition) => (
                  <View
                    key={condition}
                    style={{
                      borderWidth: 1,
                      borderColor: offerColors.border,
                      borderRadius: 999,
                      backgroundColor: offerColors.subtle,
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                    }}
                  >
                    <Text
                      style={{
                        color: offerColors.primary,
                        fontFamily: 'PlusJakartaSans-Bold',
                        fontSize: 12,
                        lineHeight: 16,
                      }}
                    >
                      {condition}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          </>
        ) : null}
      </OfferCard>

      <OfferCard style={{ gap: 12 }}>
        <Text
          style={{
            color: offerColors.secondary,
            fontFamily: 'PlusJakartaSans-Black',
            fontSize: 12,
            letterSpacing: 1.2,
            lineHeight: 16,
          }}
        >
          {tDynamic('trips.passengers')}
        </Text>
        {pendingRequests.length > 0 ? (
          pendingRequests.map((request) => {
            const decision = requestDecisions[request.id];

            return (
              <View
                key={request.id}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  borderRadius: 18,
                  backgroundColor: offerColors.subtle,
                  padding: 14,
                }}
              >
                <View
                  style={{
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: offerColors.action,
                  }}
                >
                  <Text
                    style={{
                      color: offerColors.surface,
                      fontFamily: 'PlusJakartaSans-Black',
                      fontSize: 13,
                      lineHeight: 17,
                    }}
                  >
                    {request.passengerInitials}
                  </Text>
                </View>

                <View style={{ flex: 1, gap: 3 }}>
                  <Text
                    numberOfLines={1}
                    style={{
                      color: offerColors.primary,
                      fontFamily: 'PlusJakartaSans-Bold',
                      fontSize: 15,
                      lineHeight: 20,
                    }}
                  >
                    {request.passengerName}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={{
                      color: offerColors.secondary,
                      fontFamily: 'PlusJakartaSans-Regular',
                      fontSize: 13,
                      lineHeight: 18,
                    }}
                  >
                    {decision === 'approved'
                      ? tDynamic('offer.requestApproved')
                      : decision === 'rejected'
                        ? tDynamic('offer.requestRejected')
                        : formatPluralPath('trips.seatsToConfirm', request.seatsReserved)}
                  </Text>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={tDynamic('offer.rejectRequest')}
                    onPress={() =>
                      setRequestDecisions((current) => ({
                        ...current,
                        [request.id]: 'rejected',
                      }))
                    }
                    style={({ pressed }) => [
                      {
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: 40,
                        height: 40,
                        borderWidth: 1,
                        borderColor:
                          decision === 'rejected' ? offerColors.action : offerColors.border,
                        borderRadius: 20,
                        backgroundColor:
                          decision === 'rejected' ? offerColors.action : offerColors.surface,
                      },
                      getPressedFeedbackStyle(pressed),
                    ]}
                  >
                    <Icon
                      name="x"
                      size={19}
                      color={decision === 'rejected' ? offerColors.surface : offerColors.primary}
                      preserveColor
                      strokeWidth={2.7}
                    />
                  </Pressable>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={tDynamic('offer.approveRequest')}
                    onPress={() =>
                      setRequestDecisions((current) => ({
                        ...current,
                        [request.id]: 'approved',
                      }))
                    }
                    style={({ pressed }) => [
                      {
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: 40,
                        height: 40,
                        borderWidth: 1,
                        borderColor:
                          decision === 'approved' ? offerColors.action : offerColors.accent,
                        borderRadius: 20,
                        backgroundColor:
                          decision === 'approved' ? offerColors.action : offerColors.accent,
                      },
                      getPressedFeedbackStyle(pressed),
                    ]}
                  >
                    <Icon
                      name="check"
                      size={20}
                      color={decision === 'approved' ? offerColors.surface : offerColors.primary}
                      preserveColor
                      strokeWidth={2.8}
                    />
                  </Pressable>
                </View>
              </View>
            );
          })
        ) : (
          <Text
            style={{
              color: offerColors.secondary,
              fontFamily: 'PlusJakartaSans-Regular',
              fontSize: 16,
              lineHeight: 22,
            }}
          >
            {tDynamic('offer.noPendingRequests')}
          </Text>
        )}
      </OfferCard>
    </OfferScreen>
  );
}

function TripRoutePreview({
  origin,
  destination,
}: {
  origin: string;
  destination: string;
}): JSX.Element {
  return (
    <View
      style={{
        height: 104,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: offerColors.border,
        borderRadius: 22,
        backgroundColor: offerColors.muted,
      }}
    >
      <View
        style={{
          position: 'absolute',
          left: 36,
          right: 36,
          top: 52,
          height: 3,
          borderRadius: 999,
          backgroundColor: offerColors.surface,
          transform: [{ rotate: '-8deg' }],
        }}
      />
      <View
        style={{
          position: 'absolute',
          left: 56,
          top: 43,
          width: 20,
          height: 20,
          borderWidth: 4,
          borderColor: offerColors.surface,
          borderRadius: 999,
          backgroundColor: offerColors.action,
        }}
      />
      <View
        style={{
          position: 'absolute',
          right: 56,
          top: 43,
          width: 20,
          height: 20,
          borderWidth: 4,
          borderColor: offerColors.surface,
          borderRadius: 999,
          backgroundColor: offerColors.accent,
        }}
      />
      <View
        style={{
          position: 'absolute',
          left: 18,
          right: 18,
          bottom: 14,
          flexDirection: 'row',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <Text
          numberOfLines={1}
          style={{
            flex: 1,
            color: offerColors.primary,
            fontFamily: 'PlusJakartaSans-Black',
            fontSize: 13,
            lineHeight: 17,
          }}
        >
          {origin}
        </Text>
        <Text
          numberOfLines={1}
          style={{
            flex: 1,
            color: offerColors.primary,
            fontFamily: 'PlusJakartaSans-Black',
            fontSize: 13,
            lineHeight: 17,
            textAlign: 'right',
          }}
        >
          {destination}
        </Text>
      </View>
    </View>
  );
}

function TripTimeGrid({
  departureTime,
  arrivalTime,
  duration,
  seats,
}: {
  departureTime: string;
  arrivalTime: string;
  duration: string;
  seats: string;
}): JSX.Element {
  return (
    <View
      style={{
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: offerColors.border,
        borderRadius: 18,
        backgroundColor: offerColors.surface,
      }}
    >
      <View style={{ minHeight: 82, flexDirection: 'row' }}>
        <TripTimeCell
          label={tDynamic('request.departure').toLocaleUpperCase()}
          value={departureTime}
        />
        <View style={{ width: 1, backgroundColor: offerColors.border }} />
        <TripTimeCell label={tDynamic('request.arrival').toLocaleUpperCase()} value={arrivalTime} />
      </View>
      <View style={{ height: 1, backgroundColor: offerColors.border }} />
      <View style={{ minHeight: 58, flexDirection: 'row', backgroundColor: offerColors.subtle }}>
        <TripMetricCell label={tDynamic('request.estimatedTripTime')} value={duration} />
        <View style={{ width: 1, backgroundColor: offerColors.border }} />
        <TripMetricCell label={tDynamic('offer.seatsOffered')} value={seats} />
      </View>
    </View>
  );
}

function TripTimeCell({ label, value }: { label: string; value: string }): JSX.Element {
  return (
    <View style={{ flex: 1, justifyContent: 'center', gap: 6, paddingHorizontal: 16 }}>
      <Text
        style={{
          color: offerColors.tertiary,
          fontFamily: 'PlusJakartaSans-Black',
          fontSize: 12,
          letterSpacing: 0.5,
          lineHeight: 14,
        }}
      >
        {label}
      </Text>
      <Text
        style={{
          color: offerColors.primary,
          fontFamily: 'PlusJakartaSans-Black',
          fontSize: 22,
          lineHeight: 27,
        }}
      >
        {value}
      </Text>
    </View>
  );
}

function TripMetricCell({ label, value }: { label: string; value: string }): JSX.Element {
  return (
    <View style={{ flex: 1, justifyContent: 'center', gap: 4, paddingHorizontal: 14 }}>
      <Text
        style={{
          color: offerColors.tertiary,
          fontFamily: 'PlusJakartaSans-Black',
          fontSize: 11,
          letterSpacing: 0.5,
          lineHeight: 13,
        }}
      >
        {label}
      </Text>
      <Text
        style={{
          color: offerColors.primary,
          fontFamily: 'PlusJakartaSans-Black',
          fontSize: 15,
          lineHeight: 19,
        }}
      >
        {value}
      </Text>
    </View>
  );
}

function TripSummaryRow({ label, value }: { label: string; value: string }): JSX.Element {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 16,
      }}
    >
      <Text
        style={{
          flex: 1,
          color: offerColors.secondary,
          fontFamily: 'PlusJakartaSans-Bold',
          fontSize: 14,
          lineHeight: 19,
        }}
      >
        {label}
      </Text>
      <Text
        style={{
          color: offerColors.primary,
          fontFamily: 'PlusJakartaSans-Black',
          fontSize: 18,
          lineHeight: 23,
          textAlign: 'right',
        }}
      >
        {value}
      </Text>
    </View>
  );
}
