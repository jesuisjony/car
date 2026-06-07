import type { BusTripSummary } from '@car/shared';
import { Icon, getPressedFeedbackStyle } from '@car/ui';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useDemoAwareAppThemeColors } from '../lib/themeColors';
import { getCurrentNumberLocale } from '../lib/i18n/format';
import { tDynamic } from '../i18n';

function formatClockTime(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '--:--';
  }

  return `${date.getHours().toString().padStart(2, '0')}:${date
    .getMinutes()
    .toString()
    .padStart(2, '0')}`;
}

function getLowestSeatPriceArsCents(trip: BusTripSummary): number {
  return Math.min(...trip.seatPrices.map((seatPrice) => seatPrice.priceArsCents));
}

function getPrimarySeatLabel(trip: BusTripSummary): string {
  const lowestPrice = getLowestSeatPriceArsCents(trip);
  const seatPrice = trip.seatPrices.find((candidate) => candidate.priceArsCents === lowestPrice);

  return seatPrice?.label ?? trip.seatPrices[0]?.label ?? tDynamic('request.seat');
}

export function BusTripResultRow({
  trip,
  highlighted,
  onPress,
  testID,
}: {
  trip: BusTripSummary;
  highlighted: boolean;
  onPress: () => void;
  testID?: string;
}): JSX.Element {
  const colors = useDemoAwareAppThemeColors();
  const lowestPriceArsCents = getLowestSeatPriceArsCents(trip);

  return (
    <Pressable
      testID={testID ?? `bus-trip-item-${trip.id}`}
      onPress={onPress}
      style={({ pressed }) => [styles.resultCardPressable, getPressedFeedbackStyle(pressed)]}
    >
      <View
        style={[
          styles.resultCard,
          {
            backgroundColor: colors.surface,
            borderColor: highlighted ? colors.accentBorder : colors.border,
            shadowColor: colors.action,
          },
          highlighted ? { borderColor: colors.positive } : null,
        ]}
      >
        <View style={styles.companyRow}>
          <View style={[styles.companyLogo, { backgroundColor: colors.action }]}>
            <Text style={[styles.companyLogoText, { color: colors.inverse }]}>
              {trip.company.logoText}
            </Text>
          </View>
          <View style={styles.companyTextGroup}>
            <Text style={[styles.companyName, { color: colors.primary }]}>{trip.company.name}</Text>
            <Text style={[styles.companySubtitle, { color: colors.secondary }]} numberOfLines={1}>
              {getPrimarySeatLabel(trip)}
            </Text>
          </View>
        </View>

        <View style={styles.tripRow}>
          <View style={styles.timeColumn}>
            <Text style={[styles.timeText, { color: colors.primary }]}>
              {formatClockTime(trip.departureAt)}
            </Text>
            <Text style={[styles.durationText, { color: colors.tertiary }]}>{trip.duration}</Text>
            <Text style={[styles.timeText, { color: colors.primary }]}>
              {formatClockTime(trip.arrivalAt)}
            </Text>
          </View>
          <View style={styles.routeRail}>
            <View
              style={[
                styles.routeDot,
                { backgroundColor: colors.surface, borderColor: colors.action },
              ]}
            />
            <View style={[styles.routeStem, { backgroundColor: colors.border }]} />
            <View
              style={[
                styles.routeDot,
                { backgroundColor: colors.surface, borderColor: colors.action },
              ]}
            />
          </View>
          <View style={styles.routeColumn}>
            <View style={styles.routeStop}>
              <Text style={[styles.routeCity, { color: colors.primary }]} numberOfLines={1}>
                {trip.originCity}
              </Text>
              <Text style={[styles.routeTerminal, { color: colors.secondary }]} numberOfLines={1}>
                {trip.departureTerminal}
              </Text>
            </View>
            <View style={styles.routeStop}>
              <Text style={[styles.routeCity, { color: colors.primary }]} numberOfLines={1}>
                {trip.destinationCity}
              </Text>
              <Text style={[styles.routeTerminal, { color: colors.secondary }]} numberOfLines={1}>
                {trip.destinationTerminal}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.metaRow}>
          <View style={[styles.pricePill, { backgroundColor: colors.muted }]}>
            <Text style={[styles.pricePrefix, { color: colors.secondary }]}>
              {tDynamic('request.fromPrice')}
            </Text>
            <Text style={[styles.pricePillText, { color: colors.primary }]}>
              ARS {(lowestPriceArsCents / 100).toLocaleString(getCurrentNumberLocale())}
            </Text>
          </View>

          <View style={styles.badges}>
            {trip.hasPromotion ? (
              <View
                style={[
                  styles.badge,
                  { backgroundColor: colors.accent, borderColor: colors.accentBorder },
                ]}
              >
                <Text style={[styles.badgeText, { color: colors.accentText }]}>
                  {tDynamic('request.promotion')}
                </Text>
              </View>
            ) : null}
            {trip.lowSeats ? (
              <View
                style={[
                  styles.badge,
                  { backgroundColor: colors.accent, borderColor: colors.accentBorder },
                ]}
              >
                <Text style={[styles.badgeText, { color: colors.accentText }]}>
                  {tDynamic('request.lowSeats')}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
        {highlighted ? (
          <View
            style={[
              styles.bestPricePill,
              { backgroundColor: colors.accent, borderColor: colors.accentBorder },
            ]}
          >
            <Text style={[styles.bestPricePillText, { color: colors.accentText }]}>
              {tDynamic('request.bestPrice')}
            </Text>
          </View>
        ) : null}

        <View style={styles.amenityRow}>
          {trip.amenities.slice(0, 4).map((amenity) => (
            <View
              key={amenity}
              style={[
                styles.amenityPill,
                { backgroundColor: colors.subtle, borderColor: colors.border },
              ]}
            >
              <Icon
                name={amenity === 'air' ? 'wind' : amenity === 'recline' ? 'armchair' : 'ticket'}
                size={14}
                color={colors.primary}
                preserveColor
                strokeWidth={2.2}
              />
            </View>
          ))}
        </View>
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
    gap: 14,
    padding: 16,
    borderWidth: 2,
    borderRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.04,
    shadowRadius: 18,
    elevation: 2,
  },
  companyRow: {
    maxWidth: '88%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  companyLogo: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  companyLogoText: {
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '900',
  },
  companyTextGroup: {
    flex: 1,
    gap: 3,
  },
  companyName: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '900',
  },
  companySubtitle: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
  },
  tripRow: {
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
    lineHeight: 20,
    fontWeight: '900',
  },
  durationText: {
    width: 62,
    paddingRight: 2,
    textAlign: 'right',
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '800',
  },
  routeRail: {
    width: 12,
    alignItems: 'center',
    paddingTop: 5,
    paddingBottom: 5,
  },
  routeDot: {
    width: 8,
    height: 8,
    borderWidth: 2,
    borderRadius: 999,
  },
  routeStem: {
    flex: 1,
    width: 2,
  },
  routeColumn: {
    flex: 1,
    justifyContent: 'space-between',
    gap: 14,
    paddingVertical: 1,
  },
  routeStop: {
    gap: 3,
  },
  routeCity: {
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '900',
  },
  routeTerminal: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
  },
  pricePill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  pricePrefix: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '800',
  },
  pricePillText: {
    fontSize: 15,
    lineHeight: 18,
    fontWeight: '900',
  },
  bestPricePill: {
    position: 'absolute',
    top: 14,
    right: 14,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderRadius: 999,
  },
  bestPricePillText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '900',
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderRadius: 999,
  },
  badgeText: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '900',
  },
  amenityRow: {
    flexDirection: 'row',
    gap: 8,
  },
  amenityPill: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 999,
  },
});
