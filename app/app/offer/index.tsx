import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OfferCard, offerColors } from '../../src/components/offer/PaperOfferFlow';
import { useDriverStats, useDriverUpcoming } from '../../src/lib/driver';
import { useCurrentUser } from '../../src/lib/user';

export default function OfferDashboardScreen(): JSX.Element {
  const insets = useSafeAreaInsets();
  const { data: userData } = useCurrentUser();
  const { data: statsData } = useDriverStats();
  const { data: upcomingData } = useDriverUpcoming();

  const user = userData?.user;
  const stats = statsData?.stats;
  const upcomingTrips = upcomingData?.items ?? [];

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{
        paddingTop: insets.top + 24,
        paddingBottom: Math.max(insets.bottom, 16) + 32,
        paddingHorizontal: 24,
        gap: 18,
      }}
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Buen día,</Text>
          <Text style={styles.name}>{user?.name?.split(' ')[0] ?? 'Conductor'}</Text>
        </View>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{user?.initials ?? 'CG'}</Text>
        </View>
      </View>

      <View style={styles.earningsCard}>
        <Text style={styles.earningsLabel}>GANASTE ESTA SEMANA</Text>
        <Text style={styles.earningsValue}>
          ARS {stats?.weeklyEarnings.toLocaleString('es-AR') ?? '0'}
        </Text>
        <Text style={styles.earningsMeta}>
          +{stats?.weeklyChangePercent ?? 0}% vs. semana pasada
        </Text>
      </View>

      <View style={styles.statRow}>
        <OfferCard style={styles.statCard}>
          <Text style={styles.statValue}>{stats?.weeklyTrips ?? 0}</Text>
          <Text style={styles.statLabel}>Viajes esta semana</Text>
        </OfferCard>
        <OfferCard style={styles.statCard}>
          <Text style={styles.statValue}>{stats?.co2SavedKg ?? 0} kg</Text>
          <Text style={styles.statLabel}>CO2 evitado</Text>
        </OfferCard>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Próximo viaje</Text>
        {upcomingTrips.map((trip) => (
          <OfferCard key={trip.id} style={styles.tripCard}>
            <Text style={styles.tripTitle}>
              {trip.origin} → {trip.destination}
            </Text>
            <Text style={styles.tripMeta}>
              {trip.date} · {trip.departureTime} · {trip.availableSeats} asientos disponibles
            </Text>
          </OfferCard>
        ))}
        {upcomingTrips.length === 0 ? (
          <Text style={styles.emptyText}>No tenés viajes programados.</Text>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: offerColors.app,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  greeting: {
    color: offerColors.secondary,
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 13,
    lineHeight: 16,
  },
  name: {
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 24,
    lineHeight: 30,
  },
  avatar: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: offerColors.accentBorder,
    backgroundColor: offerColors.accent,
  },
  avatarText: {
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 14,
    lineHeight: 18,
  },
  earningsCard: {
    overflow: 'hidden',
    borderRadius: 24,
    backgroundColor: offerColors.action,
    padding: 20,
    gap: 6,
  },
  earningsLabel: {
    color: 'rgba(255,255,255,0.78)',
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 12,
    letterSpacing: 1.1,
    lineHeight: 16,
  },
  earningsValue: {
    color: offerColors.surface,
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 30,
    lineHeight: 36,
  },
  earningsMeta: {
    color: 'rgba(255,255,255,0.72)',
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 13,
    lineHeight: 18,
  },
  statRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    flex: 1,
    gap: 4,
  },
  statValue: {
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 24,
    lineHeight: 30,
  },
  statLabel: {
    color: offerColors.secondary,
    fontFamily: 'PlusJakartaSans-Regular',
    fontSize: 14,
    lineHeight: 19,
  },
  section: {
    gap: 8,
  },
  sectionTitle: {
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 20,
    lineHeight: 26,
  },
  tripCard: {
    gap: 8,
  },
  tripTitle: {
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-ExtraBold',
    fontSize: 16,
    lineHeight: 21,
  },
  tripMeta: {
    color: offerColors.secondary,
    fontFamily: 'PlusJakartaSans-Regular',
    fontSize: 14,
    lineHeight: 20,
  },
  emptyText: {
    color: offerColors.tertiary,
    fontFamily: 'PlusJakartaSans-Regular',
    fontSize: 14,
    lineHeight: 20,
  },
});
