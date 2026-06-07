import { useQuery } from '@tanstack/react-query';
import type {
  BusAmenity,
  BusSeatPrice,
  BusTripDetail,
  LuggageCapacity,
  TripPreferences,
} from '@car/shared';
import { Icon, type IconName } from '@car/ui';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { apiRequest } from '../../lib/api';
import { useBusTrip } from '../../lib/bus';
import { RouteMap } from '../RouteMap';
import { useRequestFormStore } from '../../store/requestForm';
import {
  InfoRow,
  PrimaryButton,
  RequestBottomSheet,
  RequestHeader,
  RequestScreen,
  type RequestThemeColors,
  SecondaryButton,
  requestColors,
  useRequestThemeColors,
} from './PaperRequestFlow';
import { tDynamic, useTranslation } from '../../i18n';
import { formatPriceCents, getCurrentNumberLocale } from '../../lib/i18n/format';
import {
  formatTripClockTime,
  formatTripDurationLabel,
  getTripArrivalDate,
  parseTripDurationMinutes,
} from '../../lib/tripTime';
import {
  TripPreferenceIcon,
  TripPreferenceIcons,
  tripPreferenceItems,
} from '../TripPreferenceIcons';

type TripDetail = {
  id: string;
  originCity: string;
  destinationCity: string;
  originCoords: { latitude: number; longitude: number };
  destinationCoords: { latitude: number; longitude: number };
  routeCoordinates?: Array<{ latitude: number; longitude: number }>;
  departureAt: string;
  seatPriceArsCents: number;
  luggageCapacity: LuggageCapacity;
  tripPreferences: TripPreferences;
  driverId?: string;
  driverName?: string;
  driverInitials?: string;
  driverRating?: number;
  driverTripCount?: number;
  driverLocation?: string;
  duration?: string;
};

type LuggageCapacityRow = {
  iconName: Extract<IconName, 'backpack' | 'briefcase' | 'luggage'>;
  label: string;
  value: string;
};

function getLuggageCapacityRows(luggageCapacity: LuggageCapacity): LuggageCapacityRow[] {
  const rows: LuggageCapacityRow[] = [];

  if (luggageCapacity.small > 0) {
    rows.push({ iconName: 'backpack', label: 'Chico', value: `${luggageCapacity.small}` });
  }

  if (luggageCapacity.medium > 0) {
    rows.push({ iconName: 'briefcase', label: 'Mediano', value: `${luggageCapacity.medium}` });
  }

  if (luggageCapacity.large > 0) {
    rows.push({ iconName: 'luggage', label: 'Grande', value: `${luggageCapacity.large}` });
  }

  return rows.length > 0 ? rows : [{ iconName: 'backpack', label: 'Sin equipaje', value: '0' }];
}

function calculateDistanceMeters(
  from: { latitude: number; longitude: number },
  to: { latitude: number; longitude: number },
): number {
  const earthRadiusMeters = 6_371_000;
  const latitudeDeltaRadians = ((to.latitude - from.latitude) * Math.PI) / 180;
  const longitudeDeltaRadians = ((to.longitude - from.longitude) * Math.PI) / 180;
  const fromLatitudeRadians = (from.latitude * Math.PI) / 180;
  const toLatitudeRadians = (to.latitude * Math.PI) / 180;

  const a =
    Math.sin(latitudeDeltaRadians / 2) * Math.sin(latitudeDeltaRadians / 2) +
    Math.cos(fromLatitudeRadians) *
      Math.cos(toLatitudeRadians) *
      Math.sin(longitudeDeltaRadians / 2) *
      Math.sin(longitudeDeltaRadians / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(earthRadiusMeters * c);
}

function getRouteDistanceMeters(trip: TripDetail): number {
  const routeCoordinates = trip.routeCoordinates;

  if (routeCoordinates && routeCoordinates.length > 1) {
    let totalMeters = 0;

    for (let index = 1; index < routeCoordinates.length; index += 1) {
      const previousCoordinate = routeCoordinates[index - 1];
      const coordinate = routeCoordinates[index];

      if (previousCoordinate && coordinate) {
        totalMeters += calculateDistanceMeters(previousCoordinate, coordinate);
      }
    }

    return totalMeters;
  }

  return calculateDistanceMeters(trip.originCoords, trip.destinationCoords);
}

function formatDistanceLabel(distanceMeters: number): string {
  const distanceKm = distanceMeters / 1000;
  const maximumFractionDigits = distanceKm >= 10 ? 0 : 1;

  return `${new Intl.NumberFormat(getCurrentNumberLocale(), {
    maximumFractionDigits,
  }).format(distanceKm)} km`;
}

function formatUppercaseLabel(label: string): string {
  return label.toLocaleUpperCase(getCurrentNumberLocale());
}

function isBusTripId(tripId: string): boolean {
  return tripId.startsWith('bus-') || tripId.startsWith('p10:');
}

export function RequestTripDetailScreen({ tripId }: { tripId: string }): JSX.Element {
  if (isBusTripId(tripId)) {
    return <RequestBusTripDetailContent tripId={tripId} />;
  }

  return <RequestCarTripDetailContent tripId={tripId} />;
}

function RequestCarTripDetailContent({ tripId }: { tripId: string }): JSX.Element {
  const router = useRouter();
  const { t } = useTranslation();
  const colors = useRequestThemeColors();
  const { setSelectedTripId } = useRequestFormStore();
  const baggageNavigationLockedRef = useRef(false);
  const [isOpeningBaggage, setIsOpeningBaggage] = useState(false);
  const [isPreferencesSheetOpen, setIsPreferencesSheetOpen] = useState(false);

  useFocusEffect(
    useCallback(() => {
      baggageNavigationLockedRef.current = false;
      setIsOpeningBaggage(false);
    }, []),
  );

  const { data, isLoading } = useQuery({
    queryKey: ['trips', tripId, 'car-detail'],
    queryFn: () =>
      apiRequest<{
        trip: TripDetail;
      }>(`/trips/${tripId}`),
    enabled: Boolean(tripId),
  });

  const trip = data?.trip;

  if (isLoading || !trip) {
    return (
      <RequestScreen centered>
        <Text style={[styles.loadingText, { color: colors.secondary }]}>
          {tDynamic('common.loading')}
        </Text>
      </RequestScreen>
    );
  }

  const durationMinutes = parseTripDurationMinutes(trip.duration);
  const luggageRows = getLuggageCapacityRows(trip.luggageCapacity);
  const arrivalDate = durationMinutes
    ? getTripArrivalDate(trip.departureAt, durationMinutes)
    : null;
  const departureTime = formatTripClockTime(trip.departureAt);
  const arrivalTime = arrivalDate ? formatTripClockTime(arrivalDate) : '--:--';
  const estimatedDurationLabel = durationMinutes ? formatTripDurationLabel(durationMinutes) : '--';
  const totalDistanceLabel = formatDistanceLabel(getRouteDistanceMeters(trip));
  const driverProfileRoute = `/profile/public-driver?id=${trip.driverId ?? 'user-cecilia'}`;
  const driverName = trip.driverName ?? t('request.driver');

  const handleRequestTrip = (): void => {
    if (baggageNavigationLockedRef.current) {
      return;
    }

    baggageNavigationLockedRef.current = true;
    setIsOpeningBaggage(true);
    setSelectedTripId(trip.id);
    router.push('/request/baggage');
  };

  return (
    <>
      <RequestScreen>
        <RequestHeader onBackPress={() => router.back()} />

        <View style={styles.titleGroup}>
          <Text style={[styles.title, { color: colors.primary }]}>
            {t('request.driverCanTakeYou', { driver: driverName })}
          </Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            {trip.originCity} a {trip.destinationCity}
          </Text>
        </View>

        <View
          style={[styles.mapPreview, { borderColor: colors.border, backgroundColor: colors.muted }]}
        >
          <RouteMap
            origin={trip.originCoords}
            destination={trip.destinationCoords}
            routeCoordinates={trip.routeCoordinates}
          />
        </View>

        <View
          style={[styles.timeGrid, { borderColor: colors.border, backgroundColor: colors.surface }]}
        >
          <View style={styles.timeRow}>
            <View style={styles.timeCell}>
              <Text style={[styles.timeLabel, { color: colors.tertiary }]}>
                {formatUppercaseLabel(t('request.departure'))}
              </Text>
              <Text style={[styles.timeValue, { color: colors.primary }]}>{departureTime}</Text>
            </View>
            <View style={[styles.timeDivider, { backgroundColor: colors.border }]} />
            <View style={styles.timeCell}>
              <Text style={[styles.timeLabel, { color: colors.tertiary }]}>
                {formatUppercaseLabel(t('request.arrival'))}
              </Text>
              <Text style={[styles.timeValue, { color: colors.primary }]}>{arrivalTime}</Text>
            </View>
          </View>
          <View style={[styles.timeMetricDivider, { backgroundColor: colors.border }]} />
          <View style={[styles.timeMetricRow, { backgroundColor: colors.subtle }]}>
            <View style={styles.timeMetricCell}>
              <Text style={[styles.timeMetricLabel, { color: colors.tertiary }]}>
                {t('request.estimatedTripTime')}
              </Text>
              <Text style={[styles.timeMetricValue, { color: colors.primary }]}>
                {estimatedDurationLabel}
              </Text>
            </View>
            <View style={[styles.timeMetricVerticalDivider, { backgroundColor: colors.border }]} />
            <View style={styles.timeMetricCell}>
              <Text style={[styles.timeMetricLabel, { color: colors.tertiary }]}>
                {t('request.totalKilometers')}
              </Text>
              <Text style={[styles.timeMetricValue, { color: colors.primary }]}>
                {totalDistanceLabel}
              </Text>
            </View>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push(driverProfileRoute)}
          style={styles.driverCard}
        >
          <View
            style={[styles.avatar, { borderColor: colors.action, backgroundColor: colors.subtle }]}
          >
            <Text style={[styles.avatarText, { color: colors.primary }]}>
              {trip.driverInitials ?? 'CG'}
            </Text>
          </View>
          <View style={styles.driverTextGroup}>
            <Text style={[styles.driverName, { color: colors.primary }]}>{driverName}</Text>
            <Text style={[styles.driverMeta, { color: colors.secondary }]}>
              {trip.driverLocation ?? trip.originCity}
            </Text>
            <Text style={[styles.driverTrust, { color: colors.primary }]}>
              ★ {(trip.driverRating ?? 4.8).toFixed(1)} · {trip.driverTripCount ?? 34} viajes
            </Text>
          </View>
        </Pressable>

        <View
          style={[
            styles.noticeCard,
            { borderColor: colors.border, backgroundColor: colors.subtle },
          ]}
        >
          <Text style={[styles.noticeText, { color: colors.secondary }]}>
            Los viajes de Car son una actividad no profesional y sin fines lucrativos.
          </Text>
        </View>

        <View
          style={[
            styles.priceCard,
            { borderColor: colors.border, backgroundColor: colors.surface },
          ]}
        >
          <InfoRow label="Total por pasajero" value={formatPriceCents(trip.seatPriceArsCents)} />
          <View style={[styles.priceDivider, { backgroundColor: colors.border }]} />
          <View style={styles.luggageSection}>
            <Text style={[styles.luggageSectionTitle, { color: colors.secondary }]}>
              Equipaje disponible
            </Text>
            <View style={styles.luggageList}>
              {luggageRows.map((row) => (
                <View key={row.label} style={styles.luggageRow}>
                  <View style={styles.luggageLabelGroup}>
                    <View
                      style={[
                        styles.luggageIconSlot,
                        { borderColor: colors.border, backgroundColor: colors.subtle },
                      ]}
                    >
                      <Icon
                        name={row.iconName}
                        size={17}
                        color={colors.primary}
                        preserveColor
                        strokeWidth={2.25}
                      />
                    </View>
                    <Text style={[styles.luggageLabel, { color: colors.primary }]}>
                      {row.label}
                    </Text>
                  </View>
                  <Text style={[styles.luggageValue, { color: colors.primary }]}>
                    × {row.value}
                  </Text>
                </View>
              ))}
            </View>
          </View>
          <View style={[styles.priceDivider, { backgroundColor: colors.border }]} />
          <Pressable
            accessibilityRole="button"
            onPress={() => setIsPreferencesSheetOpen(true)}
            style={styles.preferenceSummaryRow}
          >
            <View style={styles.preferenceSummaryCopy}>
              <Text style={[styles.luggageSectionTitle, { color: colors.secondary }]}>
                {tDynamic('tripPreferences.title')}
              </Text>
              <Text style={[styles.preferenceSummaryText, { color: colors.tertiary }]}>
                {tDynamic('request.tripPreferencesTapForDetails')}
              </Text>
            </View>
            <TripPreferenceIcons
              preferences={trip.tripPreferences}
              color={colors.primary}
              disabledColor={colors.tertiary}
              backgroundColor={colors.muted}
              borderColor={colors.border}
            />
            <Icon
              name="chevronRight"
              size={18}
              color={colors.tertiary}
              preserveColor
              strokeWidth={2.5}
            />
          </Pressable>
        </View>

        <View style={styles.actions}>
          <PrimaryButton
            testID="request-trip-submit-button"
            onPress={handleRequestTrip}
            loading={isOpeningBaggage}
            loadingLabel={tDynamic('common.loading')}
          >
            {tDynamic('request.requestThisTrip')}
          </PrimaryButton>
          <SecondaryButton onPress={() => router.push(driverProfileRoute)}>
            {tDynamic('request.viewDriverProfile')}
          </SecondaryButton>
        </View>
      </RequestScreen>

      {isPreferencesSheetOpen ? (
        <RequestBottomSheet
          title={tDynamic('tripPreferences.title')}
          onClosePress={() => setIsPreferencesSheetOpen(false)}
        >
          <View style={styles.preferencesSheetList}>
            {tripPreferenceItems.map((item) => {
              const allowed = trip.tripPreferences[item.key];

              return (
                <View
                  key={item.key}
                  style={[
                    styles.preferenceSheetRow,
                    { borderColor: colors.border, backgroundColor: colors.surface },
                  ]}
                >
                  <TripPreferenceIcon
                    iconName={item.iconName}
                    allowed={allowed}
                    color={colors.primary}
                    disabledColor={colors.tertiary}
                    backgroundColor={colors.muted}
                    borderColor={colors.border}
                    size={44}
                  />
                  <View style={styles.preferenceSheetCopy}>
                    <Text style={[styles.preferenceSheetTitle, { color: colors.primary }]}>
                      {tDynamic(item.labelKey)}
                    </Text>
                    <Text style={[styles.preferenceSheetDescription, { color: colors.secondary }]}>
                      {tDynamic(allowed ? item.allowedKey : item.notAllowedKey)}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        </RequestBottomSheet>
      ) : null}
    </>
  );
}

function RequestBusTripDetailContent({ tripId }: { tripId: string }): JSX.Element {
  const router = useRouter();
  const {
    selectedBusSeatTypeId,
    setSelectedBusTripId,
    setSelectedBusSeatTypeId,
    setSelectedBusSeatNumbers,
  } = useRequestFormStore();
  const busTripQuery = useBusTrip(tripId);

  return (
    <BusTripDetailContent
      trip={busTripQuery.data?.trip}
      isLoading={busTripQuery.isLoading}
      selectedSeatTypeId={selectedBusSeatTypeId}
      onBackPress={() => router.back()}
      onSelectSeatType={(seatTypeId) => {
        setSelectedBusSeatTypeId(seatTypeId);
        setSelectedBusSeatNumbers([]);
      }}
      onContinue={(busTrip, seatType) => {
        setSelectedBusTripId(busTrip.id);
        setSelectedBusSeatTypeId(seatType.id);
        setSelectedBusSeatNumbers([]);
        router.push('/request/bus-seats');
      }}
    />
  );
}

function getAmenityLabel(amenity: BusAmenity): string {
  const labels: Record<BusAmenity, string> = {
    ticket: tDynamic('request.amenityDigitalTicket'),
    recline: tDynamic('request.amenityRecline'),
    air: tDynamic('request.amenityAir'),
    bathroom: tDynamic('request.amenityBathroom'),
    drinks: tDynamic('request.amenityDrinks'),
  };

  return labels[amenity];
}

function getAmenityIconName(amenity: BusAmenity): IconName {
  if (amenity === 'recline') return 'armchair';
  if (amenity === 'air') return 'wind';
  if (amenity === 'bathroom') return 'building2';
  if (amenity === 'drinks') return 'circleDollarSign';

  return 'ticket';
}

function getSeatTypePriceLabel(seatType: BusSeatPrice): string {
  return formatPriceCents(seatType.priceArsCents);
}

function getCheapestSeatType(seatTypes: BusSeatPrice[]): BusSeatPrice | undefined {
  return seatTypes.reduce<BusSeatPrice | undefined>((cheapest, seatType) => {
    if (!cheapest || seatType.priceArsCents < cheapest.priceArsCents) {
      return seatType;
    }

    return cheapest;
  }, undefined);
}

function BusTripDetailContent({
  trip,
  isLoading,
  selectedSeatTypeId,
  onBackPress,
  onSelectSeatType,
  onContinue,
}: {
  trip: BusTripDetail | undefined;
  isLoading: boolean;
  selectedSeatTypeId: string | null;
  onBackPress: () => void;
  onSelectSeatType: (seatTypeId: string) => void;
  onContinue: (trip: BusTripDetail, seatType: BusSeatPrice) => void;
}): JSX.Element {
  const colors = useRequestThemeColors();

  if (isLoading || !trip) {
    return (
      <RequestScreen centered>
        <Text style={[styles.loadingText, { color: colors.secondary }]}>
          {tDynamic('request.loadingTicket')}
        </Text>
      </RequestScreen>
    );
  }

  const departure = new Date(trip.departureAt);
  const arrival = new Date(trip.arrivalAt);
  const cheapestSeatType = getCheapestSeatType(trip.seatPrices);
  const activeSeatType =
    trip.seatPrices.find((seatType) => seatType.id === selectedSeatTypeId) ?? cheapestSeatType;

  return (
    <RequestScreen>
      <RequestHeader onBackPress={onBackPress} />

      <View style={styles.titleGroup}>
        <Text style={[styles.title, { color: colors.primary }]}>
          {trip.company.name} a {trip.destinationCity}
        </Text>
        <Text style={[styles.subtitle, { color: colors.secondary }]}>
          {trip.departureTerminal} → {trip.destinationTerminal}
        </Text>
      </View>

      <View
        style={[
          styles.busHeroCard,
          { borderColor: colors.border, backgroundColor: colors.surface },
        ]}
      >
        <View style={[styles.busHeroLogo, { backgroundColor: colors.action }]}>
          <Text style={[styles.busHeroLogoText, { color: colors.actionText }]}>
            {trip.company.logoText}
          </Text>
        </View>
        <View style={styles.busHeroCopy}>
          <Text style={[styles.busHeroTitle, { color: colors.primary }]}>{trip.company.name}</Text>
          <Text style={[styles.busHeroSubtitle, { color: colors.secondary }]}>
            {departure.toLocaleDateString(getCurrentNumberLocale(), {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })}{' '}
            ·{' '}
            {departure.toLocaleTimeString(getCurrentNumberLocale(), {
              hour: '2-digit',
              minute: '2-digit',
              hour12: false,
            })}{' '}
            -{' '}
            {arrival.toLocaleTimeString(getCurrentNumberLocale(), {
              hour: '2-digit',
              minute: '2-digit',
              hour12: false,
            })}
          </Text>
        </View>
      </View>

      <View style={styles.busSection}>
        <Text style={[styles.sectionTitle, { color: colors.primary }]}>Tipos de asiento</Text>
        <View style={styles.busSeatPriceList}>
          {trip.seatPrices.map((seatType) => {
            const selected = seatType.id === activeSeatType?.id;

            return (
              <Pressable
                key={seatType.id}
                onPress={() => onSelectSeatType(seatType.id)}
                style={[
                  styles.busSeatPriceRow,
                  {
                    borderColor: selected ? colors.action : colors.border,
                    backgroundColor: selected ? colors.subtle : colors.surface,
                  },
                ]}
              >
                <View
                  style={[
                    styles.selectionCircle,
                    {
                      borderColor: selected ? colors.action : colors.border,
                      backgroundColor: selected ? colors.accent : colors.surface,
                    },
                  ]}
                >
                  {selected ? (
                    <Icon
                      name="check"
                      size={14}
                      color={colors.accentText}
                      preserveColor
                      strokeWidth={3}
                    />
                  ) : null}
                </View>
                <View style={styles.busSeatPriceCopy}>
                  <Text style={[styles.busSeatPriceTitle, { color: colors.primary }]}>
                    {seatType.label}
                  </Text>
                  <Text style={[styles.busSeatPriceSubtitle, { color: colors.secondary }]}>
                    {seatType.description}
                  </Text>
                  <Text style={[styles.busSeatPriceAvailability, { color: colors.tertiary }]}>
                    {seatType.availableSeats} asientos disponibles
                  </Text>
                </View>
                <View style={styles.busSeatPriceRight}>
                  {seatType.promotion ? (
                    <Text style={[styles.originalPrice, { color: colors.tertiary }]}>
                      {formatPriceCents(seatType.promotion.originalPriceArsCents)}
                    </Text>
                  ) : null}
                  <Text style={[styles.busSeatPriceValue, { color: colors.primary }]}>
                    {getSeatTypePriceLabel(seatType)}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.busSection}>
        <Text style={[styles.sectionTitle, { color: colors.primary }]}>
          {tDynamic('request.availableAmenities')}
        </Text>
        <View style={styles.amenityGrid}>
          {trip.amenities.map((amenity) => (
            <View
              key={amenity}
              style={[
                styles.amenityItem,
                { borderColor: colors.border, backgroundColor: colors.surface },
              ]}
            >
              <View style={[styles.amenityIcon, { backgroundColor: colors.muted }]}>
                <Icon
                  name={getAmenityIconName(amenity)}
                  size={18}
                  color={colors.primary}
                  preserveColor
                  strokeWidth={2.2}
                />
              </View>
              <Text style={[styles.amenityLabel, { color: colors.primary }]}>
                {getAmenityLabel(amenity)}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.busSection}>
        <Text style={[styles.sectionTitle, { color: colors.primary }]}>
          {tDynamic('request.ticketTerms')}
        </Text>
        <View
          style={[
            styles.termsCard,
            { borderColor: colors.border, backgroundColor: colors.surface },
          ]}
        >
          {trip.terms.map((term) => (
            <View key={term} style={styles.termRow}>
              <View style={[styles.termDot, { backgroundColor: colors.action }]} />
              <Text style={[styles.termText, { color: colors.secondary }]}>{term}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.busSection}>
        <Text style={[styles.sectionTitle, { color: colors.primary }]}>
          {tDynamic('request.aboutBus')}
        </Text>
        <View
          style={[
            styles.priceCard,
            { borderColor: colors.border, backgroundColor: colors.surface },
          ]}
        >
          <BusCompanyInfoRow
            colors={colors}
            label={tDynamic('request.decks')}
            value={
              trip.deckCount === 2 ? tDynamic('request.twoDecks') : tDynamic('request.oneDeck')
            }
          />
          <View style={[styles.priceDivider, { backgroundColor: colors.border }]} />
          <BusCompanyInfoRow
            colors={colors}
            label={tDynamic('request.company')}
            value={trip.company.name}
          />
          <View style={[styles.priceDivider, { backgroundColor: colors.border }]} />
          <BusCompanyInfoRow
            colors={colors}
            label={tDynamic('request.legalName')}
            value={trip.company.legalName}
          />
          <View style={[styles.priceDivider, { backgroundColor: colors.border }]} />
          <BusCompanyInfoRow
            colors={colors}
            label={tDynamic('request.fiscalAddress')}
            value={trip.company.fiscalAddress}
          />
        </View>
      </View>

      <PrimaryButton
        testID="bus-trip-choose-seat-button"
        size="lg"
        disabled={!activeSeatType}
        onPress={() => {
          if (activeSeatType) {
            onContinue(trip, activeSeatType);
          }
        }}
      >
        {tDynamic('request.chooseSeat')}
      </PrimaryButton>
    </RequestScreen>
  );
}

function BusCompanyInfoRow({
  label,
  value,
  colors,
}: {
  label: string;
  value: string;
  colors: RequestThemeColors;
}): JSX.Element {
  return (
    <View style={styles.busCompanyInfoRow}>
      <Text style={[styles.busCompanyInfoLabel, { color: colors.secondary }]}>{label}</Text>
      <Text style={[styles.busCompanyInfoValue, { color: colors.primary }]}>{value}</Text>
    </View>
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
  title: {
    color: requestColors.primary,
    fontSize: 29,
    lineHeight: 35,
    fontWeight: '900',
  },
  subtitle: {
    color: requestColors.secondary,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '700',
  },
  mapPreview: {
    height: 104,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 22,
    backgroundColor: requestColors.muted,
  },
  mapLine: {
    position: 'absolute',
    left: 36,
    right: 36,
    top: 52,
    height: 3,
    borderRadius: 999,
    backgroundColor: requestColors.surface,
    transform: [{ rotate: '-8deg' }],
  },
  mapPin: {
    position: 'absolute',
    top: 43,
    width: 20,
    height: 20,
    borderWidth: 4,
    borderColor: requestColors.surface,
    borderRadius: 999,
  },
  mapStartPin: {
    left: 56,
    backgroundColor: requestColors.action,
  },
  mapEndPin: {
    right: 56,
    backgroundColor: requestColors.accent,
  },
  timeGrid: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 18,
    backgroundColor: requestColors.surface,
  },
  timeRow: {
    minHeight: 82,
    flexDirection: 'row',
  },
  timeCell: {
    flex: 1,
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 16,
  },
  timeDivider: {
    width: 1,
    backgroundColor: requestColors.border,
  },
  timeLabel: {
    color: requestColors.tertiary,
    fontSize: 12,
    lineHeight: 14,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  timeValue: {
    color: requestColors.primary,
    fontSize: 22,
    lineHeight: 27,
    fontWeight: '900',
  },
  timeMetricDivider: {
    height: 1,
    backgroundColor: requestColors.border,
  },
  timeMetricRow: {
    minHeight: 58,
    flexDirection: 'row',
    backgroundColor: requestColors.subtle,
  },
  timeMetricCell: {
    flex: 1,
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 14,
  },
  timeMetricVerticalDivider: {
    width: 1,
    backgroundColor: requestColors.border,
  },
  timeMetricLabel: {
    color: requestColors.tertiary,
    fontSize: 11,
    lineHeight: 13,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  timeMetricValue: {
    color: requestColors.primary,
    fontSize: 15,
    lineHeight: 19,
    fontWeight: '900',
  },
  driverCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 78,
    height: 78,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: requestColors.action,
    borderRadius: 999,
    backgroundColor: requestColors.subtle,
  },
  avatarText: {
    color: requestColors.primary,
    fontSize: 27,
    lineHeight: 32,
    fontWeight: '900',
  },
  driverTextGroup: {
    flex: 1,
    gap: 5,
  },
  driverName: {
    color: requestColors.primary,
    fontSize: 24,
    lineHeight: 29,
    fontWeight: '900',
  },
  driverMeta: {
    color: requestColors.secondary,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
  },
  driverTrust: {
    color: requestColors.primary,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '900',
  },
  noticeCard: {
    padding: 14,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 18,
    backgroundColor: requestColors.subtle,
  },
  noticeText: {
    color: requestColors.secondary,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '800',
  },
  priceCard: {
    padding: 16,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 18,
    backgroundColor: requestColors.surface,
  },
  priceDivider: {
    height: 1,
    marginVertical: 12,
    backgroundColor: requestColors.border,
  },
  busCompanyInfoRow: {
    gap: 6,
  },
  busCompanyInfoLabel: {
    color: requestColors.secondary,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
  },
  busCompanyInfoValue: {
    color: requestColors.primary,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '900',
  },
  luggageSection: {
    gap: 12,
  },
  luggageSectionTitle: {
    color: requestColors.secondary,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '500',
  },
  luggageList: {
    gap: 8,
  },
  luggageRow: {
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  luggageLabelGroup: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  luggageIconSlot: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 11,
    backgroundColor: requestColors.subtle,
    flexShrink: 0,
  },
  luggageLabel: {
    flex: 1,
    minWidth: 0,
    color: requestColors.primary,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '800',
  },
  luggageValue: {
    color: requestColors.primary,
    textAlign: 'right',
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '900',
    flexShrink: 0,
  },
  preferenceSummaryRow: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  preferenceSummaryCopy: {
    minWidth: 0,
    flex: 1,
    gap: 3,
  },
  preferenceSummaryText: {
    color: requestColors.tertiary,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
  },
  preferencesSheetList: {
    gap: 10,
  },
  preferenceSheetRow: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 18,
    backgroundColor: requestColors.surface,
  },
  preferenceSheetCopy: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  preferenceSheetTitle: {
    color: requestColors.primary,
    fontSize: 15,
    lineHeight: 19,
    fontWeight: '900',
  },
  preferenceSheetDescription: {
    color: requestColors.secondary,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
  actions: {
    gap: 12,
  },
  busHeroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 22,
    backgroundColor: requestColors.surface,
  },
  busHeroLogo: {
    width: 58,
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: requestColors.action,
  },
  busHeroLogoText: {
    color: requestColors.surface,
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '900',
  },
  busHeroCopy: {
    flex: 1,
    gap: 4,
  },
  busHeroTitle: {
    color: requestColors.primary,
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '900',
  },
  busHeroSubtitle: {
    color: requestColors.secondary,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700',
  },
  busSection: {
    gap: 10,
  },
  sectionTitle: {
    color: requestColors.primary,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '900',
  },
  busSeatPriceList: {
    gap: 10,
  },
  busSeatPriceRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 18,
    backgroundColor: requestColors.surface,
  },
  busSeatPriceRowSelected: {
    borderColor: requestColors.action,
    backgroundColor: requestColors.subtle,
  },
  selectionCircle: {
    width: 24,
    height: 24,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: requestColors.border,
    borderRadius: 999,
    backgroundColor: requestColors.surface,
  },
  selectionCircleSelected: {
    borderColor: requestColors.accentBorder,
    backgroundColor: requestColors.accent,
  },
  busSeatPriceCopy: {
    flex: 1,
    gap: 3,
  },
  busSeatPriceTitle: {
    color: requestColors.primary,
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '900',
  },
  busSeatPriceSubtitle: {
    color: requestColors.secondary,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
  busSeatPriceAvailability: {
    color: requestColors.tertiary,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
  },
  busSeatPriceRight: {
    alignItems: 'flex-end',
    alignSelf: 'flex-start',
    gap: 4,
  },
  originalPrice: {
    color: requestColors.tertiary,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '800',
    textDecorationLine: 'line-through',
  },
  busSeatPriceValue: {
    color: requestColors.primary,
    fontSize: 15,
    lineHeight: 18,
    fontWeight: '900',
  },
  amenityGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  amenityItem: {
    width: '47%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 16,
    backgroundColor: requestColors.surface,
  },
  amenityIcon: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: requestColors.muted,
  },
  amenityLabel: {
    flex: 1,
    color: requestColors.primary,
    fontSize: 13,
    lineHeight: 17,
    fontWeight: '800',
  },
  termsCard: {
    gap: 10,
    padding: 16,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 18,
    backgroundColor: requestColors.surface,
  },
  termRow: {
    flexDirection: 'row',
    gap: 10,
  },
  termDot: {
    width: 6,
    height: 6,
    marginTop: 7,
    borderRadius: 999,
    backgroundColor: requestColors.primary,
  },
  termText: {
    flex: 1,
    color: requestColors.secondary,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '700',
  },
});
