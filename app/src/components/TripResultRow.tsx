import type { LuggageCapacity, TripPreferences, VehicleSummary } from '@car/shared';
import { Icon, getPressedFeedbackStyle, type IconName } from '@car/ui';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { tDynamic, useTranslation } from '../i18n';
import { useDemoAwareAppThemeColors } from '../lib/themeColors';
import { getCurrentNumberLocale } from '../lib/i18n/format';
import {
  formatTripClockTime,
  formatTripDurationLabel,
  getTripArrivalDate,
  parseTripDurationMinutes,
} from '../lib/tripTime';
import { TripPreferenceIcons } from './TripPreferenceIcons';

export type TripResultItem = {
  id: string;
  originCity: string;
  destinationCity: string;
  originCoords?: { latitude: number; longitude: number };
  destinationCoords: { latitude: number; longitude: number };
  routeCoordinates?: Array<{ latitude: number; longitude: number }>;
  departureAt: string;
  seatPriceArsCents: number;
  luggageCapacity: LuggageCapacity;
  tripPreferences: TripPreferences;
  driverId?: string;
  driverInitials?: string;
  driverName?: string;
  driverRating?: number;
  vehicle?: VehicleSummary;
  availableSeats?: number;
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
    rows.push({
      iconName: 'backpack',
      label: tDynamic('luggage.small'),
      value: `${luggageCapacity.small}`,
    });
  }

  if (luggageCapacity.medium > 0) {
    rows.push({
      iconName: 'briefcase',
      label: tDynamic('luggage.medium'),
      value: `${luggageCapacity.medium}`,
    });
  }

  if (luggageCapacity.large > 0) {
    rows.push({
      iconName: 'luggage',
      label: tDynamic('luggage.large'),
      value: `${luggageCapacity.large}`,
    });
  }

  return rows.length > 0
    ? rows
    : [{ iconName: 'backpack', label: tDynamic('luggage.none'), value: '0' }];
}

function formatLuggageCapacitySummary(rows: LuggageCapacityRow[]): string {
  if (rows.length === 1 && rows[0]?.value === '0') {
    return rows[0].label;
  }

  return rows.map((row) => `${row.label} × ${row.value}`).join(' · ');
}

function getDriverFirstName(driverName: string | undefined, fallback: string): string {
  const firstName = driverName?.trim().split(/\s+/)[0];

  return firstName && firstName.length > 0 ? firstName : fallback;
}

function formatVehicleSummary(vehicle: VehicleSummary | undefined): string | null {
  if (!vehicle) {
    return null;
  }

  return `${vehicle.brand} ${vehicle.model} ${vehicle.year}`;
}

export function TripResultRow({
  trip,
  highlighted,
  onPress,
  onDriverPress,
  testID,
}: {
  trip: TripResultItem;
  highlighted: boolean;
  onPress: () => void;
  onDriverPress: () => void;
  testID?: string;
}): JSX.Element {
  const colors = useDemoAwareAppThemeColors();
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const durationMinutes = parseTripDurationMinutes(trip.duration);
  const departureTime = formatTripClockTime(trip.departureAt);
  const luggageRows = getLuggageCapacityRows(trip.luggageCapacity);
  const luggageSummary = formatLuggageCapacitySummary(luggageRows);
  const vehicleSummary = formatVehicleSummary(trip.vehicle);
  const showsInlineLuggage = width < 640;
  const arrivalDate = durationMinutes
    ? getTripArrivalDate(trip.departureAt, durationMinutes)
    : null;
  const arrivalTime = arrivalDate ? formatTripClockTime(arrivalDate) : '--:--';
  const hasBadge = highlighted || trip.availableSeats === 1;

  return (
    <Pressable
      testID={testID ?? `trip-item-${trip.id}`}
      onPress={onPress}
      style={({ pressed }) => [styles.resultCardPressable, getPressedFeedbackStyle(pressed)]}
    >
      <View
        style={[
          styles.resultCard,
          {
            backgroundColor: colors.surface,
            borderColor: highlighted ? colors.action : colors.border,
            shadowColor: colors.action,
          },
          highlighted ? styles.resultCardHighlighted : null,
        ]}
      >
        <View style={styles.resultTop}>
          <View style={styles.timeColumn}>
            <Text style={[styles.timeText, { color: colors.primary }]}>{departureTime}</Text>
            <Text style={[styles.durationText, { color: colors.tertiary }]}>
              {durationMinutes ? formatTripDurationLabel(durationMinutes) : '--'}
            </Text>
            <Text style={[styles.timeText, { color: colors.primary }]}>{arrivalTime}</Text>
          </View>
          <View style={styles.routeRail}>
            <View
              style={[
                styles.routeDot,
                { backgroundColor: colors.surface, borderColor: colors.action },
              ]}
            />
            <View style={[styles.routeStem, { backgroundColor: colors.action }]} />
            <View
              style={[
                styles.routeDot,
                { backgroundColor: colors.surface, borderColor: colors.action },
              ]}
            />
          </View>
          <View style={styles.routeColumn}>
            <Text style={[styles.routeCity, { color: colors.primary }]} numberOfLines={1}>
              {trip.originCity}
            </Text>
            <Text style={[styles.routeCity, { color: colors.primary }]} numberOfLines={1}>
              {trip.destinationCity}
            </Text>
          </View>
        </View>

        <View style={styles.priceRow}>
          <View style={[styles.pricePill, { backgroundColor: colors.action }]}>
            <Text style={[styles.pricePillText, { color: colors.inverse }]} numberOfLines={1}>
              ARS {(trip.seatPriceArsCents / 100).toLocaleString(getCurrentNumberLocale())}
            </Text>
          </View>
        </View>
        {hasBadge ? (
          <View style={styles.resultBadgeStack}>
            {highlighted ? (
              <View
                style={[
                  styles.resultBadgePill,
                  { backgroundColor: colors.accent, borderColor: colors.action },
                ]}
              >
                <Text style={[styles.resultBadgePillText, { color: colors.accentText }]}>
                  {t('request.bestPrice')}
                </Text>
              </View>
            ) : null}
            {trip.availableSeats === 1 ? (
              <View
                style={[
                  styles.resultBadgePill,
                  { backgroundColor: colors.muted, borderColor: colors.border },
                ]}
              >
                <Text style={[styles.resultBadgePillText, { color: colors.secondary }]}>
                  {t('request.oneSeatLeft')}
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}
        <Pressable
          testID={`trip-item-${trip.id}-driver`}
          accessibilityRole={trip.driverId ? 'button' : undefined}
          disabled={!trip.driverId}
          onPress={(event) => {
            event.stopPropagation();
            onDriverPress();
          }}
          style={styles.driverRow}
        >
          <View
            style={[
              styles.driverAvatar,
              { backgroundColor: colors.subtle, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.driverAvatarText, { color: colors.primary }]}>
              {trip.driverInitials ?? 'C'}
            </Text>
          </View>
          <View style={styles.driverIdentity}>
            <Text style={[styles.driverName, { color: colors.primary }]} numberOfLines={1}>
              {getDriverFirstName(trip.driverName, t('request.driver'))}
            </Text>
            {vehicleSummary ? (
              <Text style={[styles.vehicleSummary, { color: colors.secondary }]} numberOfLines={1}>
                {vehicleSummary}
              </Text>
            ) : null}
          </View>
          <View style={[styles.driverMetaPill, { backgroundColor: colors.muted }]}>
            <Icon name="star" size={13} color={colors.primary} preserveColor strokeWidth={2.4} />
            <Text style={[styles.driverMetaText, { color: colors.primary }]}>
              {(trip.driverRating ?? 4.8).toFixed(1)}
            </Text>
          </View>
          <View style={[styles.driverMetaPill, { backgroundColor: colors.muted }]}>
            <Icon name="user" size={13} color={colors.primary} preserveColor strokeWidth={2.4} />
            <Text style={[styles.driverMetaText, { color: colors.primary }]}>
              {trip.availableSeats ?? 2}
            </Text>
          </View>
        </Pressable>
        <TripPreferenceIcons
          preferences={trip.tripPreferences}
          color={colors.primary}
          disabledColor={colors.tertiary}
          backgroundColor={colors.muted}
          borderColor={colors.border}
        />
        {showsInlineLuggage ? (
          <View style={styles.luggageInlineRow}>
            <View
              style={[
                styles.luggageIconSlot,
                { backgroundColor: colors.accent, borderColor: colors.border },
              ]}
            >
              <Icon
                name="luggage"
                size={15}
                color={colors.accentText}
                preserveColor
                strokeWidth={2.2}
              />
            </View>
            <Text
              style={[styles.luggageSummaryText, { color: colors.secondary }]}
              numberOfLines={1}
            >
              {luggageSummary}
            </Text>
          </View>
        ) : (
          <View style={styles.luggageList}>
            {luggageRows.map((row) => (
              <View key={row.label} style={styles.luggageRow}>
                <View style={styles.luggageLabelGroup}>
                  <View
                    style={[
                      styles.luggageIconSlot,
                      { backgroundColor: colors.accent, borderColor: colors.border },
                    ]}
                  >
                    <Icon
                      name={row.iconName}
                      size={15}
                      color={colors.accentText}
                      preserveColor
                      strokeWidth={2.2}
                    />
                  </View>
                  <Text
                    style={[styles.luggageLabel, { color: colors.secondary }]}
                    numberOfLines={1}
                  >
                    {row.label}
                  </Text>
                </View>
                <Text style={[styles.luggageValue, { color: colors.primary }]} numberOfLines={1}>
                  × {row.value}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  resultCardPressable: {
    width: '100%',
  },
  resultCard: {
    width: '100%',
    position: 'relative',
    gap: 12,
    padding: 16,
    borderWidth: 1,
    borderRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.04,
    shadowRadius: 18,
    elevation: 2,
  },
  resultCardHighlighted: {},
  resultTop: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 10,
  },
  timeColumn: {
    width: 64,
    alignItems: 'flex-end',
    flexShrink: 0,
    gap: 2,
  },
  timeText: {
    width: 62,
    paddingRight: 2,
    textAlign: 'right',
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  durationText: {
    width: 62,
    paddingRight: 2,
    textAlign: 'right',
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  routeRail: {
    width: 16,
    alignItems: 'center',
    paddingTop: 4,
    flexShrink: 0,
  },
  routeDot: {
    width: 11,
    height: 11,
    borderWidth: 2,
    borderRadius: 999,
  },
  routeStem: {
    width: 2,
    height: 42,
  },
  routeColumn: {
    flex: 1,
    justifyContent: 'space-between',
    height: 70,
    minWidth: 0,
  },
  routeCity: {
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '900',
  },
  priceRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 8,
  },
  pricePill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  pricePillText: {
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '900',
  },
  resultBadgeStack: {
    position: 'absolute',
    top: 14,
    right: 14,
    alignItems: 'flex-end',
    gap: 6,
  },
  resultBadgePill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 0,
    borderRadius: 999,
  },
  resultBadgePillText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '900',
  },
  driverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  driverAvatar: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 999,
    flexShrink: 0,
  },
  driverAvatarText: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '900',
  },
  driverIdentity: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  driverName: {
    fontSize: 15,
    lineHeight: 19,
    fontWeight: '900',
  },
  vehicleSummary: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
  },
  driverMetaPill: {
    minWidth: 48,
    height: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 7,
    borderRadius: 999,
    flexShrink: 0,
  },
  driverMetaText: {
    fontSize: 12,
    lineHeight: 14,
    fontWeight: '900',
  },
  luggageList: {
    gap: 6,
    paddingTop: 2,
  },
  luggageInlineRow: {
    minHeight: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 2,
  },
  luggageRow: {
    minHeight: 24,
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
    gap: 8,
  },
  luggageIconSlot: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 9,
    flexShrink: 0,
  },
  luggageLabel: {
    flex: 1,
    minWidth: 0,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
  luggageValue: {
    textAlign: 'right',
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '900',
    flexShrink: 0,
  },
  luggageSummaryText: {
    flex: 1,
    minWidth: 0,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
});
