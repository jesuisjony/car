import type { ReactNode } from 'react';
import type { StyleProp, TextProps, ViewStyle } from 'react-native';
import type { DriverDashboardTrip } from '@car/shared';
import { getPressedFeedbackStyle, Icon } from '@car/ui';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppThemeColors } from '../../lib/themeColors';
import { offerColors } from './PaperOfferFlow';

type OfferTripBannerProps = {
  trip: DriverDashboardTrip;
  onPress?: (trip: DriverDashboardTrip) => void;
};

type OfferTripSectionProps = {
  title: string;
  meta?: string;
  children: ReactNode;
};

type BannerTextProps = TextProps & {
  children: ReactNode;
};

type NextTripBannerVariant = 'pending' | 'full' | 'default';

const ACCENT = '#E9F56E';
const BORDER = '#E5E3D9';
const MUTED = '#6D685F';
const CARD_RADIUS = 22;
const CHEVRON_SIZE = 36;

function BannerText({ children, ...props }: BannerTextProps): JSX.Element {
  return (
    <Text allowFontScaling={false} ellipsizeMode="tail" {...props}>
      {children}
    </Text>
  );
}

function formatCurrency(currency: string | undefined, value: number | undefined): string {
  return `${currency ?? 'ARS'} ${Math.round(value ?? 0).toLocaleString('es-AR')}`;
}

function formatIncome(currency: string | undefined, value: number | undefined): string {
  return `+${formatCurrency(currency, value)}`;
}

function formatCityName(value: string): string {
  return value.split(',')[0]?.trim() || value;
}

function formatTripRoute(trip: Pick<DriverDashboardTrip, 'origin' | 'destination'>): string {
  return `${formatCityName(trip.origin)} → ${formatCityName(trip.destination)}`;
}

function getBookedSeats(trip: DriverDashboardTrip): number {
  if (typeof trip.bookedSeats === 'number') {
    return trip.bookedSeats;
  }

  return Math.max(0, trip.seats - trip.availableSeats);
}

function getUpcomingTotalAmount(trip: DriverDashboardTrip): number {
  if (typeof trip.totalAmount === 'number' && trip.totalAmount > 0) {
    return trip.totalAmount;
  }

  const bookedSeats = getBookedSeats(trip);
  return bookedSeats > 0 ? trip.price * bookedSeats : trip.price;
}

function isTripFull(trip: DriverDashboardTrip): boolean {
  return trip.status === 'full' || (trip.seats > 0 && trip.availableSeats === 0);
}

function getNextTripVariant(trip: DriverDashboardTrip): NextTripBannerVariant {
  if ((trip.pendingRequestCount ?? 0) > 0) {
    return 'pending';
  }

  if (isTripFull(trip)) {
    return 'full';
  }

  return 'default';
}

function getPendingRequestLabel(count: number): string {
  return count === 1 ? '1 Solicitud' : `${count} Solicitudes`;
}

function ChevronCircle({ tone }: { tone: 'dark' | 'accent' }): JSX.Element {
  const colors = useAppThemeColors();
  const accent = tone === 'accent';

  return (
    <View
      pointerEvents="none"
      style={[
        styles.chevronCircle,
        {
          backgroundColor: accent ? colors.bannerIconBackground : colors.bannerDarkIconBackground,
        },
      ]}
    >
      <Icon
        name="chevronRight"
        size={20}
        color={accent ? colors.bannerIcon : colors.bannerIconOnDark}
        strokeWidth={3}
      />
    </View>
  );
}

function BannerPressable({
  trip,
  onPress,
  accessibilityLabel,
  style,
  children,
}: {
  trip: DriverDashboardTrip;
  onPress?: (trip: DriverDashboardTrip) => void;
  accessibilityLabel: string;
  style: StyleProp<ViewStyle>;
  children: ReactNode;
}): JSX.Element {
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={() => onPress?.(trip)}
      style={({ pressed }) => [styles.pressable, getPressedFeedbackStyle(pressed)]}
    >
      <View style={[styles.bannerCard, style]}>{children}</View>
    </Pressable>
  );
}

export function OfferTripSection({ title, meta, children }: OfferTripSectionProps): JSX.Element {
  const colors = useAppThemeColors();

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <BannerText numberOfLines={1} style={[styles.sectionTitle, { color: colors.primary }]}>
          {title}
        </BannerText>
        {meta ? (
          <BannerText numberOfLines={1} style={[styles.sectionMeta, { color: colors.tertiary }]}>
            {meta}
          </BannerText>
        ) : null}
      </View>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

export function NextTripBanner({ trip, onPress }: OfferTripBannerProps): JSX.Element {
  const colors = useAppThemeColors();
  const variant = getNextTripVariant(trip);
  const amount = formatCurrency(trip.currency, getUpcomingTotalAmount(trip));
  const timeLabel = `${trip.date} · ${trip.departureTime}`;
  const destinationCity = formatCityName(trip.destination);

  if (variant === 'pending') {
    const pendingRequestCount = trip.pendingRequestCount ?? 0;

    return (
      <BannerPressable
        trip={trip}
        onPress={onPress}
        accessibilityLabel={`Revisar ${getPendingRequestLabel(pendingRequestCount)} para viaje a ${
          destinationCity
        }`}
        style={[styles.pendingCard, { backgroundColor: colors.bannerStrong }]}
      >
        <View style={styles.pendingStatusRow}>
          <View style={[styles.pendingDot, { backgroundColor: colors.accent }]} />
          <BannerText numberOfLines={1} style={[styles.pendingStatus, { color: colors.accent }]}>
            {getPendingRequestLabel(pendingRequestCount)}
          </BannerText>
        </View>

        <BannerText
          numberOfLines={1}
          style={[styles.pendingAmount, { color: colors.bannerStrongText }]}
        >
          {amount}
        </BannerText>

        <View style={styles.pendingTextColumn}>
          <BannerText
            numberOfLines={1}
            style={[styles.pendingTitle, { color: colors.bannerStrongText }]}
          >
            Viaje a {destinationCity}
          </BannerText>
          <BannerText numberOfLines={1} style={[styles.pendingTime, { color: colors.secondary }]}>
            {timeLabel}
          </BannerText>
          <BannerText
            numberOfLines={1}
            style={[styles.pendingAction, { color: colors.bannerStrongText }]}
          >
            Revisar solicitudes
          </BannerText>
        </View>

        <View style={styles.pendingChevron}>
          <ChevronCircle tone="accent" />
        </View>
      </BannerPressable>
    );
  }

  if (variant === 'full') {
    const seatLabel = `${trip.seats}/${trip.seats} asientos`;

    return (
      <BannerPressable
        trip={trip}
        onPress={onPress}
        accessibilityLabel={`Viaje completo a ${destinationCity}`}
        style={[
          styles.fullCard,
          { backgroundColor: colors.accent, borderColor: colors.accentBorder },
        ]}
      >
        <View style={styles.fullTextColumn}>
          <BannerText numberOfLines={1} style={[styles.fullStatus, { color: colors.accentText }]}>
            Completo
          </BannerText>
          <BannerText numberOfLines={2} style={[styles.fullTitle, { color: colors.accentText }]}>
            Viaje a {destinationCity}
          </BannerText>
          <BannerText
            numberOfLines={1}
            style={[styles.fullTime, { color: colors.accentMutedText }]}
          >
            {timeLabel}
          </BannerText>
        </View>

        <View style={styles.fullMetricColumn}>
          <BannerText numberOfLines={1} style={[styles.fullAmount, { color: colors.accentText }]}>
            {amount}
          </BannerText>
          <BannerText
            numberOfLines={1}
            style={[styles.fullSeats, { color: colors.accentMutedText }]}
          >
            {seatLabel}
          </BannerText>
        </View>

        <View style={styles.fullFooter}>
          <ChevronCircle tone="dark" />
        </View>
      </BannerPressable>
    );
  }

  return (
    <BannerPressable
      trip={trip}
      onPress={onPress}
      accessibilityLabel={`Abrir viaje a ${destinationCity}`}
      style={[
        styles.defaultCard,
        { backgroundColor: colors.bannerSoft, borderColor: colors.border },
      ]}
    >
      <View style={styles.defaultTextColumn}>
        <BannerText
          numberOfLines={2}
          style={[styles.defaultTitle, { color: colors.bannerSoftText }]}
        >
          Viaje a {destinationCity}
        </BannerText>
        <BannerText numberOfLines={1} style={[styles.defaultTime, { color: colors.secondary }]}>
          {timeLabel}
        </BannerText>
      </View>

      <View style={styles.defaultMetricColumn}>
        <BannerText
          numberOfLines={1}
          style={[styles.defaultAmount, { color: colors.bannerSoftText }]}
        >
          {amount}
        </BannerText>
        <BannerText numberOfLines={1} style={[styles.defaultSeats, { color: colors.tertiary }]}>
          {trip.availableSeats} libres
        </BannerText>
      </View>

      <View style={styles.defaultChevron}>
        <ChevronCircle tone="dark" />
      </View>
    </BannerPressable>
  );
}

export function LatestTripBanner({ trip, onPress }: OfferTripBannerProps): JSX.Element {
  const colors = useAppThemeColors();
  const amount = formatIncome(trip.currency, trip.totalAmount ?? trip.price);

  return (
    <BannerPressable
      trip={trip}
      onPress={onPress}
      accessibilityLabel={`Abrir último viaje del ${trip.date}`}
      style={[
        styles.latestCard,
        { backgroundColor: colors.bannerSoft, borderColor: colors.border },
      ]}
    >
      <View style={styles.latestTextColumn}>
        <BannerText numberOfLines={1} style={[styles.latestDate, { color: colors.bannerSoftText }]}>
          {trip.date}
        </BannerText>
        <BannerText numberOfLines={1} style={[styles.latestRoute, { color: colors.secondary }]}>
          {formatTripRoute(trip)}
        </BannerText>
      </View>
      <BannerText numberOfLines={1} style={[styles.latestAmount, { color: colors.positive }]}>
        {amount}
      </BannerText>
    </BannerPressable>
  );
}

const styles = StyleSheet.create({
  section: {
    width: '100%',
  },
  sectionHeader: {
    minHeight: 32,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sectionBody: {
    width: '100%',
    gap: 16,
  },
  sectionTitle: {
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-Black',
    fontVariationSettings: "'wght' 900",
    fontSize: 24,
    lineHeight: 30,
  },
  sectionMeta: {
    color: '#77736A',
    fontFamily: 'PlusJakartaSans-ExtraBold',
    fontVariationSettings: "'wght' 800",
    fontSize: 11,
    letterSpacing: 1.6,
    lineHeight: 15,
    textTransform: 'uppercase',
  },
  pressable: {
    width: '100%',
  },
  bannerCard: {
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
  },
  chevronCircle: {
    width: CHEVRON_SIZE,
    height: CHEVRON_SIZE,
    borderRadius: CHEVRON_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pendingCard: {
    height: 150,
    borderRadius: CARD_RADIUS,
    backgroundColor: offerColors.primary,
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  pendingStatusRow: {
    position: 'absolute',
    top: 16,
    left: 18,
    right: 164,
    minHeight: 18,
    flexDirection: 'row',
    alignItems: 'center',
  },
  pendingDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: ACCENT,
    marginRight: 10,
  },
  pendingStatus: {
    flex: 1,
    color: ACCENT,
    fontFamily: 'PlusJakartaSans-ExtraBold',
    fontVariationSettings: "'wght' 800",
    fontSize: 12,
    letterSpacing: 1.2,
    lineHeight: 16,
    textTransform: 'uppercase',
  },
  pendingAmount: {
    position: 'absolute',
    top: 14,
    right: 18,
    width: 144,
    color: '#FFFFFF',
    fontFamily: 'PlusJakartaSans-Black',
    fontVariationSettings: "'wght' 900",
    fontSize: 22,
    lineHeight: 28,
    textAlign: 'right',
  },
  pendingTextColumn: {
    position: 'absolute',
    left: 18,
    right: 72,
    top: 48,
  },
  pendingTitle: {
    color: '#FFFFFF',
    fontFamily: 'PlusJakartaSans-Black',
    fontVariationSettings: "'wght' 900",
    fontSize: 17,
    lineHeight: 22,
  },
  pendingTime: {
    color: 'rgba(255, 255, 255, 0.72)',
    fontFamily: 'PlusJakartaSans-Bold',
    fontVariationSettings: "'wght' 700",
    fontSize: 14,
    lineHeight: 19,
    marginTop: 4,
  },
  pendingAction: {
    color: '#FFFFFF',
    fontFamily: 'PlusJakartaSans-ExtraBold',
    fontVariationSettings: "'wght' 800",
    fontSize: 13,
    lineHeight: 18,
    marginTop: 14,
  },
  pendingChevron: {
    position: 'absolute',
    right: 18,
    bottom: 16,
  },
  fullCard: {
    height: 134,
    borderRadius: CARD_RADIUS,
    borderWidth: 1,
    borderColor: '#DCE979',
    backgroundColor: ACCENT,
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  fullTextColumn: {
    position: 'absolute',
    left: 18,
    right: 164,
    top: 16,
  },
  fullStatus: {
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-ExtraBold',
    fontVariationSettings: "'wght' 800",
    fontSize: 12,
    letterSpacing: 1.4,
    lineHeight: 16,
    textTransform: 'uppercase',
  },
  fullTitle: {
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-Black',
    fontVariationSettings: "'wght' 900",
    fontSize: 18,
    lineHeight: 23,
    marginTop: 5,
  },
  fullTime: {
    color: '#3C3C33',
    fontFamily: 'PlusJakartaSans-Bold',
    fontVariationSettings: "'wght' 700",
    fontSize: 14,
    lineHeight: 18,
    marginTop: 8,
  },
  fullAmount: {
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-Black',
    fontVariationSettings: "'wght' 900",
    fontSize: 22,
    lineHeight: 28,
    textAlign: 'right',
  },
  fullMetricColumn: {
    position: 'absolute',
    top: 18,
    right: 18,
    width: 150,
    alignItems: 'flex-end',
  },
  fullFooter: {
    position: 'absolute',
    right: 18,
    bottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  fullSeats: {
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-ExtraBold',
    fontVariationSettings: "'wght' 800",
    fontSize: 13,
    lineHeight: 17,
    marginTop: 3,
    textAlign: 'right',
  },
  defaultCard: {
    height: 124,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  defaultTextColumn: {
    position: 'absolute',
    left: 18,
    right: 176,
    top: 18,
  },
  defaultTitle: {
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-Black',
    fontVariationSettings: "'wght' 900",
    fontSize: 17,
    lineHeight: 22,
  },
  defaultTime: {
    color: MUTED,
    fontFamily: 'PlusJakartaSans-Bold',
    fontVariationSettings: "'wght' 700",
    fontSize: 14,
    lineHeight: 18,
    marginTop: 8,
  },
  defaultMetricColumn: {
    position: 'absolute',
    top: 16,
    right: 18,
    width: 144,
    alignItems: 'flex-end',
  },
  defaultAmount: {
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-Black',
    fontVariationSettings: "'wght' 900",
    fontSize: 19,
    lineHeight: 24,
    textAlign: 'right',
  },
  defaultSeats: {
    color: '#77736A',
    fontFamily: 'PlusJakartaSans-Bold',
    fontVariationSettings: "'wght' 700",
    fontSize: 12,
    lineHeight: 16,
    marginTop: 4,
    textAlign: 'right',
  },
  defaultChevron: {
    position: 'absolute',
    right: 18,
    bottom: 18,
  },
  latestCard: {
    height: 88,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  latestTextColumn: {
    position: 'absolute',
    left: 18,
    right: 150,
    top: 15,
  },
  latestDate: {
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-Black',
    fontVariationSettings: "'wght' 900",
    fontSize: 17,
    lineHeight: 22,
  },
  latestRoute: {
    color: MUTED,
    fontFamily: 'PlusJakartaSans-Bold',
    fontVariationSettings: "'wght' 700",
    fontSize: 13,
    lineHeight: 17,
    marginTop: 6,
  },
  latestAmount: {
    position: 'absolute',
    right: 18,
    top: 31,
    width: 128,
    color: '#2F6B4F',
    fontFamily: 'PlusJakartaSans-Black',
    fontVariationSettings: "'wght' 900",
    fontSize: 19,
    lineHeight: 24,
    textAlign: 'right',
  },
});
