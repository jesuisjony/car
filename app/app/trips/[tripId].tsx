import { useLocalSearchParams, useRouter } from 'expo-router';
import { getCurrentNumberLocale } from '../../src/lib/i18n/format';
import { tDynamic } from '../../src/i18n';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton, SecondaryButton } from '@car/ui';

import { AppHeader } from '../../src/components/AppHeader';
import { TopGlassScrollOverlay, topGlassScrollPaddingTop } from '../../src/components/GlassChrome';
import { formatTripRouteCities, useTrip } from '../../src/lib/trips';

export default function TripDetailScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { tripId } = useLocalSearchParams<{ tripId: string | string[] }>();
  const resolvedTripId = Array.isArray(tripId) ? tripId[0] : tripId;
  const { data, isLoading } = useTrip(resolvedTripId ?? '');
  const trip = data?.trip;

  if (isLoading) {
    return (
      <View
        className="flex-1 items-center justify-center bg-cream-50 dark:bg-dark-bg"
        style={{ paddingTop: insets.top + 24 }}
      >
        <Text
          className="text-base font-bold text-gray-500 dark:text-dark-tertiary"
          style={{ fontFamily: 'PlusJakartaSans-Bold' }}
        >
          {tDynamic('common.loading')}
        </Text>
      </View>
    );
  }

  if (!trip) {
    return (
      <View
        className="flex-1 items-center justify-center bg-cream-50 px-6 dark:bg-dark-bg"
        style={{ gap: 16, paddingTop: insets.top + 24 }}
      >
        <Text
          className="text-center text-base font-bold text-gray-500 dark:text-dark-tertiary"
          style={{ fontFamily: 'PlusJakartaSans-Bold', lineHeight: 22 }}
        >
          {tDynamic('common.errorGeneric')}
        </Text>
        <SecondaryButton label={tDynamic('common.back')} size="md" onPress={() => router.back()} />
      </View>
    );
  }

  const statusLabel =
    trip.status === 'upcoming'
      ? 'Confirmado'
      : trip.status === 'active'
        ? 'En curso'
        : trip.status === 'completed'
          ? 'Completado'
          : 'Cancelado';
  const route = formatTripRouteCities(trip);
  const price = `${trip.currency} ${trip.price.toLocaleString(getCurrentNumberLocale())}`;
  const seatsLabel =
    typeof trip.seats === 'number'
      ? `${Math.max(1, (trip.seats ?? 1) - (trip.availableSeats ?? 0))} reservado`
      : '1 reservado';

  return (
    <View className="flex-1 bg-cream-50 dark:bg-dark-bg">
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingTop: topGlassScrollPaddingTop(insets.top),
          paddingBottom: Math.max(insets.bottom, 16) + 118,
          paddingHorizontal: 20,
          gap: 18,
        }}
      >
        <AppHeader
          onBackPress={() => router.push('/(root)/(tabs)/trips')}
          rightSlot={
            <View className="rounded-full bg-accent-100 dark:bg-dark-muted px-3 py-1.5 dark:bg-dark-action">
              <Text
                className="text-xs font-black uppercase text-accent-700 dark:text-dark-inverse"
                style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
              >
                {statusLabel}
              </Text>
            </View>
          }
        />

        <View style={{ gap: 8 }}>
          <Text
            className="text-[31px] font-black text-primary-600 dark:text-dark-primary"
            style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
          >
            {route}
          </Text>
          <Text
            className="text-base font-semibold text-gray-600 dark:text-dark-secondary"
            style={{ fontFamily: 'PlusJakartaSans-SemiBold', lineHeight: 22 }}
          >
            {trip.date} · {trip.departureTime} · {trip.driverName ?? tDynamic('trips.driverInfo')} ·{' '}
            {trip.seats ?? 1} asiento{trip.seats === 1 ? '' : 's'}
          </Text>
        </View>

        <RoutePreviewCard />

        <View
          className="rounded-[24px] border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface p-4 dark:border-dark-border dark:bg-dark-surface"
          style={{ gap: 16 }}
        >
          <View className="flex-row" style={{ gap: 12 }}>
            <FactBlock
              label={
                trip.driverName ? tDynamic('payments.totalToPay') : tDynamic('offer.lastCharge')
              }
              value={price}
            />
            <FactBlock
              label={trip.driverName ? tDynamic('request.seat') : tDynamic('request.status')}
              value={seatsLabel}
            />
          </View>
          <View className="h-px bg-gray-200 dark:bg-dark-border" />
          <View style={{ gap: 12 }}>
            <Text className="text-xs font-black uppercase tracking-widest text-gray-500 dark:text-dark-tertiary">
              {trip.driverName ? tDynamic('trips.driverInfo') : tDynamic('trips.passengers')}
            </Text>
            <DetailLine
              title={trip.driverName ?? tDynamic('trips.confirmedPassenger')}
              value={
                trip.driverRating
                  ? `${trip.driverRating.toFixed(1).replace('.', ',')} · ${tDynamic('payments.paid')}`
                  : tDynamic('payments.paid')
              }
            />
            <DetailLine
              title={trip.baggage ?? tDynamic('trips.confirmedLuggage')}
              value={trip.conditions[0] ?? 'Ok'}
            />
            <DetailLine
              title={tDynamic('payments.paymentConfirmed')}
              value={tDynamic('payments.cardEnding', { last4: '4242' })}
            />
          </View>
        </View>

        <View
          className="rounded-[24px] border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface p-4 dark:border-dark-border dark:bg-dark-surface"
          style={{ gap: 8 }}
        >
          <Text className="text-xs font-black uppercase tracking-widest text-gray-500 dark:text-dark-tertiary">
            {trip.driverName ? tDynamic('trips.pickup') : tDynamic('offer.meetingPointTitle')}
          </Text>
          <Text className="text-base font-black text-primary-600 dark:text-dark-primary">
            {trip.meetingPoint ?? tDynamic('trips.demoMeetingPoint')}
          </Text>
          <Text
            className="text-sm font-semibold text-gray-600 dark:text-dark-secondary"
            style={{ lineHeight: 20 }}
          >
            {tDynamic('trips.meetingInstructions', {
              driver: trip.driverName ?? tDynamic('request.theDriver'),
            })}
          </Text>
        </View>
      </ScrollView>

      <TopGlassScrollOverlay title={tDynamic('trips.trip')} />
      <View
        className="absolute bottom-0 left-0 right-0 flex-row border-t border-gray-200 dark:border-dark-border bg-cream-50 px-5 pt-3 dark:border-dark-border dark:bg-dark-bg"
        style={{ paddingBottom: Math.max(insets.bottom, 16), gap: 12 }}
      >
        <SecondaryButton
          label={trip.driverName ? tDynamic('payments.receipt') : tDynamic('common.cancel')}
          size="lg"
          className="w-[120px]"
          onPress={() =>
            router.push({
              pathname: '/trips/receipts',
              params: { tripId: resolvedTripId },
            })
          }
        />
        <PrimaryButton
          label={trip.driverName ? tDynamic('messages.chatWith') : tDynamic('trips.startTrip')}
          size="lg"
          className="flex-1"
          onPress={() => router.push(`/messages/trip-context?threadId=${trip.driverId ?? ''}`)}
        />
      </View>
    </View>
  );
}

function RoutePreviewCard(): JSX.Element {
  return (
    <View
      className="h-[184px] rounded-[24px] border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface p-4 dark:border-dark-border dark:bg-dark-surface"
      style={{ gap: 22 }}
    >
      <View className="flex-row items-center justify-between">
        <Text className="text-xs font-black uppercase tracking-widest text-gray-500 dark:text-dark-tertiary">
          Ruta estimada
        </Text>
        <Text className="text-sm font-black text-primary-600 dark:text-dark-primary">18,4 km</Text>
      </View>
      <View className="h-[116px] justify-center">
        <View className="absolute left-10 right-10 h-1 rounded-full bg-primary-600 dark:bg-dark-action" />
        <View className="absolute left-5 size-[26px] rounded-full border-[6px] border-primary-600 dark:border-dark-primary bg-white dark:border-dark-action dark:bg-dark-bg" />
        <View className="absolute right-4 size-[30px] rotate-45 rounded-md bg-accent-200 dark:bg-dark-action" />
        <View className="absolute left-[124px] top-[36px] h-0.5 w-11 rounded-full bg-gray-300 dark:bg-dark-border" />
        <View className="absolute left-[172px] bottom-[36px] h-0.5 w-12 rounded-full bg-gray-300 dark:bg-dark-border" />
      </View>
    </View>
  );
}

function FactBlock({ label, value }: { label: string; value: string }): JSX.Element {
  return (
    <View
      className="flex-1 rounded-2xl bg-gray-100 dark:bg-dark-muted p-4 dark:bg-dark-muted"
      style={{ gap: 7 }}
    >
      <Text className="text-xs font-black uppercase tracking-widest text-gray-500 dark:text-dark-tertiary">
        {label}
      </Text>
      <Text className="text-lg font-black text-primary-600 dark:text-dark-primary">{value}</Text>
    </View>
  );
}

function DetailLine({ title, value }: { title: string; value: string }): JSX.Element {
  return (
    <View className="flex-row items-center justify-between" style={{ gap: 12 }}>
      <Text className="flex-1 text-sm font-bold text-primary-600 dark:text-dark-primary">
        {title}
      </Text>
      <Text className="text-sm font-semibold text-gray-600 dark:text-dark-secondary">{value}</Text>
    </View>
  );
}
