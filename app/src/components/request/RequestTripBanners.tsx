import type { ComponentProps, ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { getPressedFeedbackStyle, Icon } from '@car/ui';

import type { TripItem } from '../../lib/trips';
import { requestColors } from './PaperRequestFlow';

type RequestTripBannerProps = {
  trip: TripItem;
  onPress?: (trip: TripItem) => void;
};

type RequestTripSectionProps = {
  title: string;
  meta?: string;
  children: ReactNode;
};

const ACCENT = '#E9F56E';
const BORDER = '#E5E3D9';
const MUTED = '#6D685F';
const CARD_RADIUS = 22;
const CHEVRON_SIZE = 36;

function BannerText({
  children,
  ...props
}: ComponentProps<typeof Text> & { children: ReactNode }): JSX.Element {
  return (
    <Text allowFontScaling={false} ellipsizeMode="tail" {...props}>
      {children}
    </Text>
  );
}

function formatCityName(value: string): string {
  return value.split(',')[0]?.trim() || value;
}

function formatTripRoute(trip: Pick<TripItem, 'origin' | 'destination'>): string {
  return `${formatCityName(trip.origin)} → ${formatCityName(trip.destination)}`;
}

function formatCurrency(currency: string, value: number): string {
  return `${currency} ${Math.round(value).toLocaleString('es-AR')}`;
}

function ChevronCircle(): JSX.Element {
  return (
    <View pointerEvents="none" style={styles.chevronCircle}>
      <Icon name="chevronRight" size={20} color={requestColors.primary} strokeWidth={3} />
    </View>
  );
}

function BannerPressable({
  trip,
  onPress,
  accessibilityLabel,
  children,
  style,
}: {
  trip: TripItem;
  onPress?: (trip: TripItem) => void;
  accessibilityLabel: string;
  children: ReactNode;
  style: StyleProp<ViewStyle>;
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

export function RequestTripSection({
  title,
  meta,
  children,
}: RequestTripSectionProps): JSX.Element {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <BannerText numberOfLines={1} style={styles.sectionTitle}>
          {title}
        </BannerText>
        {meta ? (
          <BannerText numberOfLines={1} style={styles.sectionMeta}>
            {meta}
          </BannerText>
        ) : null}
      </View>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

export function RequestUpcomingTripBanner({ trip, onPress }: RequestTripBannerProps): JSX.Element {
  const destinationCity = formatCityName(trip.destination);
  const timeLabel = `${trip.date} · ${trip.departureTime}`;
  const driverLabel = trip.driverName ? trip.driverName : 'Conductor confirmado';

  return (
    <BannerPressable
      trip={trip}
      onPress={onPress}
      accessibilityLabel={`Abrir próximo viaje a ${destinationCity}`}
      style={styles.upcomingCard}
    >
      <View style={styles.upcomingStatusRow}>
        <View style={styles.upcomingDot} />
        <BannerText numberOfLines={1} style={styles.upcomingStatus}>
          Próximo viaje
        </BannerText>
      </View>

      <BannerText numberOfLines={1} style={styles.upcomingPrice}>
        {formatCurrency(trip.currency, trip.price)}
      </BannerText>

      <View style={styles.upcomingTextColumn}>
        <BannerText numberOfLines={2} style={styles.upcomingTitle}>
          Viaje a {destinationCity}
        </BannerText>
        <BannerText numberOfLines={1} style={styles.upcomingTime}>
          {timeLabel}
        </BannerText>
        <BannerText numberOfLines={1} style={styles.upcomingRoute}>
          {driverLabel} · {formatTripRoute(trip)}
        </BannerText>
      </View>

      <View style={styles.upcomingChevron}>
        <ChevronCircle />
      </View>
    </BannerPressable>
  );
}

export function RequestLatestTripBanner({ trip, onPress }: RequestTripBannerProps): JSX.Element {
  return (
    <BannerPressable
      trip={trip}
      onPress={onPress}
      accessibilityLabel={`Abrir último viaje del ${trip.date}`}
      style={styles.latestCard}
    >
      <View style={styles.latestTextColumn}>
        <BannerText numberOfLines={1} style={styles.latestDate}>
          {trip.date}
        </BannerText>
        <BannerText numberOfLines={1} style={styles.latestRoute}>
          {formatTripRoute(trip)}
        </BannerText>
      </View>
      <BannerText numberOfLines={1} style={styles.latestPrice}>
        {formatCurrency(trip.currency, trip.price)}
      </BannerText>
    </BannerPressable>
  );
}

export function RequestCompletedTripBanner({ trip, onPress }: RequestTripBannerProps): JSX.Element {
  const destinationCity = formatCityName(trip.destination);
  const timeLabel = `${trip.date} · ${trip.departureTime}`;

  return (
    <BannerPressable
      trip={trip}
      onPress={onPress}
      accessibilityLabel={`Calificar viaje completado a ${destinationCity}`}
      style={styles.completedCard}
    >
      <View style={styles.completedTextColumn}>
        <BannerText numberOfLines={1} style={styles.completedStatus}>
          Completo
        </BannerText>
        <BannerText numberOfLines={2} style={styles.completedTitle}>
          Viaje a {destinationCity}
        </BannerText>
        <BannerText numberOfLines={1} style={styles.completedTime}>
          {timeLabel}
        </BannerText>
      </View>

      <View style={styles.completedActionPill}>
        <BannerText numberOfLines={1} style={styles.completedActionText}>
          Calificar
        </BannerText>
      </View>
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
    color: requestColors.primary,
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
    backgroundColor: ACCENT,
  },
  upcomingCard: {
    height: 150,
    borderRadius: CARD_RADIUS,
    backgroundColor: requestColors.primary,
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  upcomingStatusRow: {
    position: 'absolute',
    top: 16,
    left: 18,
    right: 164,
    minHeight: 18,
    flexDirection: 'row',
    alignItems: 'center',
  },
  upcomingDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: ACCENT,
    marginRight: 10,
  },
  upcomingStatus: {
    flex: 1,
    color: ACCENT,
    fontFamily: 'PlusJakartaSans-ExtraBold',
    fontVariationSettings: "'wght' 800",
    fontSize: 12,
    letterSpacing: 1.2,
    lineHeight: 16,
    textTransform: 'uppercase',
  },
  upcomingPrice: {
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
  upcomingTextColumn: {
    position: 'absolute',
    left: 18,
    right: 72,
    top: 48,
  },
  upcomingTitle: {
    color: '#FFFFFF',
    fontFamily: 'PlusJakartaSans-Black',
    fontVariationSettings: "'wght' 900",
    fontSize: 17,
    lineHeight: 22,
  },
  upcomingTime: {
    color: 'rgba(255, 255, 255, 0.72)',
    fontFamily: 'PlusJakartaSans-Bold',
    fontVariationSettings: "'wght' 700",
    fontSize: 14,
    lineHeight: 19,
    marginTop: 4,
  },
  upcomingRoute: {
    color: '#FFFFFF',
    fontFamily: 'PlusJakartaSans-ExtraBold',
    fontVariationSettings: "'wght' 800",
    fontSize: 13,
    lineHeight: 18,
    marginTop: 14,
  },
  upcomingChevron: {
    position: 'absolute',
    right: 18,
    bottom: 16,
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
    color: requestColors.primary,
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
  latestPrice: {
    position: 'absolute',
    right: 18,
    top: 31,
    width: 128,
    color: requestColors.primary,
    fontFamily: 'PlusJakartaSans-Black',
    fontVariationSettings: "'wght' 900",
    fontSize: 19,
    lineHeight: 24,
    textAlign: 'right',
  },
  completedCard: {
    height: 134,
    borderRadius: CARD_RADIUS,
    borderWidth: 1,
    borderColor: '#DCE979',
    backgroundColor: ACCENT,
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  completedTextColumn: {
    position: 'absolute',
    left: 18,
    right: 132,
    top: 16,
  },
  completedStatus: {
    color: '#2F6B4F',
    fontFamily: 'PlusJakartaSans-ExtraBold',
    fontVariationSettings: "'wght' 800",
    fontSize: 12,
    letterSpacing: 1.4,
    lineHeight: 16,
    textTransform: 'uppercase',
  },
  completedTitle: {
    color: requestColors.primary,
    fontFamily: 'PlusJakartaSans-Black',
    fontVariationSettings: "'wght' 900",
    fontSize: 18,
    lineHeight: 23,
    marginTop: 5,
  },
  completedTime: {
    color: '#3C3C33',
    fontFamily: 'PlusJakartaSans-Bold',
    fontVariationSettings: "'wght' 700",
    fontSize: 14,
    lineHeight: 18,
    marginTop: 8,
  },
  completedActionPill: {
    position: 'absolute',
    top: 16,
    right: 18,
    borderRadius: 999,
    backgroundColor: requestColors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  completedActionText: {
    color: '#FFFFFF',
    fontFamily: 'PlusJakartaSans-Black',
    fontVariationSettings: "'wght' 900",
    fontSize: 13,
    lineHeight: 17,
  },
});
