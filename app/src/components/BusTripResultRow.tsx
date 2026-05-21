import type { BusTripSummary } from '@car/shared';
import { Icon, getPressedFeedbackStyle } from '@car/ui';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { requestColors } from './request/PaperRequestFlow';

const RESULT_OUTLINE_COLOR = '#55610E';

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

  return seatPrice?.label ?? trip.seatPrices[0]?.label ?? 'Asiento';
}

export function BusTripResultRow({
  trip,
  highlighted,
  onPress,
}: {
  trip: BusTripSummary;
  highlighted: boolean;
  onPress: () => void;
}): JSX.Element {
  const lowestPriceArsCents = getLowestSeatPriceArsCents(trip);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.resultCardPressable, getPressedFeedbackStyle(pressed)]}
    >
      <View style={[styles.resultCard, highlighted ? styles.resultCardHighlighted : null]}>
        <View style={styles.companyRow}>
          <View style={styles.companyLogo}>
            <Text style={styles.companyLogoText}>{trip.company.logoText}</Text>
          </View>
          <View style={styles.companyTextGroup}>
            <Text style={styles.companyName}>{trip.company.name}</Text>
            <Text style={styles.companySubtitle} numberOfLines={1}>
              {getPrimarySeatLabel(trip)}
            </Text>
          </View>
        </View>

        <View style={styles.tripRow}>
          <View style={styles.timeColumn}>
            <Text style={styles.timeText}>{formatClockTime(trip.departureAt)}</Text>
            <Text style={styles.durationText}>{trip.duration}</Text>
            <Text style={styles.timeText}>{formatClockTime(trip.arrivalAt)}</Text>
          </View>
          <View style={styles.routeRail}>
            <View style={styles.routeDot} />
            <View style={styles.routeStem} />
            <View style={styles.routeDot} />
          </View>
          <View style={styles.routeColumn}>
            <View style={styles.routeStop}>
              <Text style={styles.routeCity} numberOfLines={1}>
                {trip.originCity}
              </Text>
              <Text style={styles.routeTerminal} numberOfLines={1}>
                {trip.departureTerminal}
              </Text>
            </View>
            <View style={styles.routeStop}>
              <Text style={styles.routeCity} numberOfLines={1}>
                {trip.destinationCity}
              </Text>
              <Text style={styles.routeTerminal} numberOfLines={1}>
                {trip.destinationTerminal}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.metaRow}>
          <View style={styles.pricePill}>
            <Text style={styles.pricePrefix}>Desde</Text>
            <Text style={styles.pricePillText}>
              ARS {(lowestPriceArsCents / 100).toLocaleString('es-AR')}
            </Text>
          </View>

          <View style={styles.badges}>
            {trip.hasPromotion ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>Promoción</Text>
              </View>
            ) : null}
            {trip.lowSeats ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>Pocos asientos</Text>
              </View>
            ) : null}
          </View>
        </View>
        {highlighted ? (
          <View style={styles.bestPricePill}>
            <Text style={styles.bestPricePillText}>Mejor precio</Text>
          </View>
        ) : null}

        <View style={styles.amenityRow}>
          {trip.amenities.slice(0, 4).map((amenity) => (
            <View key={amenity} style={styles.amenityPill}>
              <Icon
                name={amenity === 'air' ? 'wind' : amenity === 'recline' ? 'armchair' : 'ticket'}
                size={14}
                color={requestColors.primary}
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
    borderColor: RESULT_OUTLINE_COLOR,
    borderRadius: 20,
    backgroundColor: requestColors.surface,
    shadowColor: requestColors.action,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.04,
    shadowRadius: 18,
    elevation: 2,
  },
  resultCardHighlighted: {
    borderColor: RESULT_OUTLINE_COLOR,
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
    backgroundColor: requestColors.action,
  },
  companyLogoText: {
    color: requestColors.surface,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '900',
  },
  companyTextGroup: {
    flex: 1,
    gap: 3,
  },
  companyName: {
    color: requestColors.primary,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '900',
  },
  companySubtitle: {
    color: requestColors.secondary,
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
    color: requestColors.primary,
    textAlign: 'right',
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '900',
  },
  durationText: {
    width: 62,
    paddingRight: 2,
    color: requestColors.tertiary,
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
    borderColor: requestColors.action,
    borderRadius: 999,
    backgroundColor: requestColors.surface,
  },
  routeStem: {
    flex: 1,
    width: 2,
    backgroundColor: requestColors.border,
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
    color: requestColors.primary,
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '900',
  },
  routeTerminal: {
    color: requestColors.secondary,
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
    backgroundColor: requestColors.muted,
  },
  pricePrefix: {
    color: requestColors.secondary,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '800',
  },
  pricePillText: {
    color: requestColors.primary,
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
    borderColor: RESULT_OUTLINE_COLOR,
    borderRadius: 999,
    backgroundColor: requestColors.accent,
  },
  bestPricePillText: {
    color: requestColors.primary,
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
    borderColor: requestColors.accentBorder,
    borderRadius: 999,
    backgroundColor: requestColors.accent,
  },
  badgeText: {
    color: requestColors.primary,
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
    borderColor: requestColors.border,
    borderRadius: 999,
    backgroundColor: requestColors.subtle,
  },
});
