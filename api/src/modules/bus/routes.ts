import { Elysia, t } from 'elysia';

import {
  busCheckoutRequestSchema,
  busCreateReservationRequestSchema,
  type BusBookingProviderCapabilities,
  type BusCreateReservationRequest,
  type BusReservation,
  type BusSeatPrice,
  type BusTripDetail,
  type BusTripSummary,
} from '@car/shared';
import { createP10Client, UnsupportedProviderOperationError } from '@car/integrations-ar';

import { demoBusTripDetails, demoBusTrips } from '../../fixtures/demo-data';
import {
  captureApiEvent,
  getApiAnalyticsContext,
  getApiBooleanFeatureFlag,
} from '../../lib/analytics';
import { normalizeSearchText } from '../trips/search-text';

const SHORT_DATE_PATTERN = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/;
const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const ARGENTINA_TIME_ZONE = 'America/Argentina/Buenos_Aires';
const P10_SITE_URL = process.env.P10_SITE_URL ?? 'https://www.plataforma10.com.ar';

const liveBusTripCache = new Map<string, BusTripSummary>();

type BusTicketsProviderMode = 'demo' | 'p10';

function matchesBusCityFilter(city: string, query: string | undefined): boolean {
  const normalizedQuery = normalizeSearchText(query ?? '');

  if (!normalizedQuery) {
    return true;
  }

  return normalizeSearchText(city).includes(normalizedQuery);
}

function matchesBusDateFilter(departureAt: string, query: string | undefined): boolean {
  const dateKey = normalizeDateKey(query);

  if (!dateKey) {
    return true;
  }

  return formatDateKey(new Date(departureAt)) === dateKey;
}

function formatDateKey(value: Date): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: ARGENTINA_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(value);
  const year = parts.find((part) => part.type === 'year')?.value;
  const month = parts.find((part) => part.type === 'month')?.value;
  const day = parts.find((part) => part.type === 'day')?.value;

  if (!year || !month || !day) {
    return value.toISOString().slice(0, 10);
  }

  return [year, month, day].join('-');
}

function normalizeDateKey(value: string | undefined): string | null {
  const trimmedValue = value?.trim();

  if (!trimmedValue) {
    return null;
  }

  const isoDateMatch = trimmedValue.match(ISO_DATE_PATTERN);

  if (isoDateMatch) {
    return trimmedValue;
  }

  const shortDateMatch = trimmedValue.match(SHORT_DATE_PATTERN);

  if (!shortDateMatch) {
    return null;
  }

  const dayValue = shortDateMatch[1];
  const monthValue = shortDateMatch[2];
  const yearValue = shortDateMatch[3];

  if (!dayValue || !monthValue || !yearValue) {
    return null;
  }

  const year = yearValue.length === 2 ? `20${yearValue}` : yearValue;

  return [year, monthValue.padStart(2, '0'), dayValue.padStart(2, '0')].join('-');
}

function getSearchDate(value: string | undefined): string {
  return normalizeDateKey(value) ?? formatDateKey(new Date());
}

function getBusTicketsProviderMode(): BusTicketsProviderMode {
  return process.env.BUS_TICKETS_PROVIDER === 'p10' ? 'p10' : 'demo';
}

function getProviderCapabilities(provider: BusTicketsProviderMode): BusBookingProviderCapabilities {
  if (provider === 'p10') {
    return {
      provider: 'p10',
      searchTrips: true,
      tripDetails: false,
      seatMap: false,
      createReservation: false,
      loadPassengerData: false,
      payment: false,
      officialIntegrationRequired: true,
    };
  }

  return {
    provider: 'demo',
    searchTrips: true,
    tripDetails: true,
    seatMap: true,
    createReservation: true,
    loadPassengerData: true,
    payment: true,
    officialIntegrationRequired: false,
  };
}

function getLowestBusPriceReference(input: {
  origin: string | undefined;
  destination: string | undefined;
  date: string | undefined;
}) {
  const dateKey = normalizeDateKey(input.date);
  const matchingTrips = demoBusTrips.filter((trip) => {
    const matchesRoute =
      matchesBusCityFilter(trip.originCity, input.origin) &&
      matchesBusCityFilter(trip.destinationCity, input.destination);

    if (!matchesRoute) {
      return false;
    }

    if (!dateKey) {
      return true;
    }

    return formatDateKey(new Date(trip.departureAt)) === dateKey;
  });

  let lowestReference: {
    originCity: string;
    destinationCity: string;
    date: string;
    lowestPriceArsCents: number;
    companyName: string;
    departureAt: string;
    seatTypeLabel: string;
  } | null = null;

  for (const trip of matchingTrips) {
    for (const seatPrice of trip.seatPrices) {
      if (!lowestReference || seatPrice.priceArsCents < lowestReference.lowestPriceArsCents) {
        lowestReference = {
          originCity: trip.originCity,
          destinationCity: trip.destinationCity,
          date: formatDateKey(new Date(trip.departureAt)),
          lowestPriceArsCents: seatPrice.priceArsCents,
          companyName: trip.company.name,
          departureAt: trip.departureAt,
          seatTypeLabel: seatPrice.label,
        };
      }
    }
  }

  return lowestReference;
}

function getLowestBusPriceReferenceFromTrips(trips: BusTripSummary[]): {
  originCity: string;
  destinationCity: string;
  date: string;
  lowestPriceArsCents: number;
  companyName: string;
  departureAt: string;
  seatTypeLabel: string;
} | null {
  let lowestReference: {
    originCity: string;
    destinationCity: string;
    date: string;
    lowestPriceArsCents: number;
    companyName: string;
    departureAt: string;
    seatTypeLabel: string;
  } | null = null;

  for (const trip of trips) {
    for (const seatPrice of trip.seatPrices) {
      if (!lowestReference || seatPrice.priceArsCents < lowestReference.lowestPriceArsCents) {
        lowestReference = {
          originCity: trip.originCity,
          destinationCity: trip.destinationCity,
          date: formatDateKey(new Date(trip.departureAt)),
          lowestPriceArsCents: seatPrice.priceArsCents,
          companyName: trip.company.name,
          departureAt: trip.departureAt,
          seatTypeLabel: seatPrice.label,
        };
      }
    }
  }

  return lowestReference;
}

type ResolvedDemoBusSeat = {
  trip: BusTripDetail;
  seatType: BusSeatPrice;
  seats: Array<{ number: string }>;
};

function resolveTripSeats(input: {
  tripId: string;
  seatTypeId: string;
  passengers: Array<{ seatNumber: string }>;
}): ResolvedDemoBusSeat | null {
  const trip = demoBusTripDetails.get(input.tripId);

  if (!trip) {
    return null;
  }

  const seatType = trip.seatPrices.find((seatPrice) => seatPrice.id === input.seatTypeId);
  const requestedSeatNumbers = input.passengers.map((passengerSeat) => passengerSeat.seatNumber);
  const uniqueSeatNumbers = new Set(requestedSeatNumbers);

  if (!seatType || uniqueSeatNumbers.size !== requestedSeatNumbers.length) {
    return null;
  }

  const seats = requestedSeatNumbers
    .map((seatNumber) => trip.seats.find((candidate) => candidate.number === seatNumber))
    .filter((seat): seat is BusTripDetail['seats'][number] => Boolean(seat));

  if (
    seats.length !== requestedSeatNumbers.length ||
    seats.some((seat) => seat.seatTypeId !== seatType.id || !seat.available)
  ) {
    return null;
  }

  return { trip, seatType, seats };
}

function resolveLiveTripSeat(input: { tripId: string; seatTypeId: string }) {
  const trip = liveBusTripCache.get(input.tripId);

  if (!trip) {
    return null;
  }

  const seatType = trip.seatPrices.find((candidate) => candidate.id === input.seatTypeId);

  if (!seatType) {
    return null;
  }

  return { trip, seatType };
}

function toLiveTripDetail(trip: BusTripSummary): BusTripDetail {
  const primarySeatPrice = trip.seatPrices[0];
  const availableSeats = primarySeatPrice?.availableSeats ?? 0;
  const seatTypeId = primarySeatPrice?.id ?? `${trip.id}:seat`;
  const seats = Array.from({ length: Math.max(availableSeats, 1) }, (_, index) => ({
    number: String(index + 1).padStart(2, '0'),
    seatTypeId,
    deck: index >= 40 && trip.deckCount === 2 ? 2 : 1,
    available: index < availableSeats,
  }));

  return {
    ...trip,
    terms: [
      ...trip.terms,
      'Live seat numbers are provisional until an official booking API confirms inventory.',
    ],
    seats,
  };
}

function getP10HandoffUrl(tripId: string): string | null {
  const [, requestKey, serviceIndex] = tripId.split(':');

  if (!requestKey || !serviceIndex) {
    return null;
  }

  const url = new URL('/servicios/Taquilla', P10_SITE_URL);
  url.searchParams.set('claveSolicitud', requestKey);
  url.searchParams.set('indiceServicio', serviceIndex);
  url.searchParams.set('cantidadPasajeros', '1');

  return url.toString();
}

function getP10HandoffUrlForPassengers(tripId: string, passengerCount: number): string | null {
  const handoffUrl = getP10HandoffUrl(tripId);

  if (!handoffUrl) {
    return null;
  }

  const url = new URL(handoffUrl);
  url.searchParams.set('cantidadPasajeros', String(passengerCount));

  return url.toString();
}

function firstOrThrow<T>(items: T[], message: string): T {
  const first = items[0];

  if (!first) {
    throw new Error(message);
  }

  return first;
}

function createDemoReservation(
  input: BusCreateReservationRequest,
  resolved: ResolvedDemoBusSeat,
): BusReservation {
  const seatNumbers = resolved.seats.map((seat) => seat.number);
  const passengers = input.passengers.map((passengerSeat) => passengerSeat.passenger);
  const passengerNames = passengers.map((passenger) => passenger.name);
  const firstPassenger = firstOrThrow(
    passengers,
    'Bus reservation requires at least one passenger',
  );

  return {
    id: `reservation-${resolved.trip.id}-${seatNumbers.join('-')}`,
    status: 'pending_payment',
    provider: 'demo',
    tripId: resolved.trip.id,
    seatNumbers,
    seatNumber: seatNumbers[0] ?? '',
    seatType: resolved.seatType.label,
    passengerNames,
    passengerName: passengerNames[0] ?? '',
    passengers,
    passenger: firstPassenger,
    totalArsCents: resolved.seatType.priceArsCents * resolved.seats.length,
    providerReservationId: null,
    handoffUrl: null,
    paymentRequired: true,
  };
}

export const busRoutes = new Elysia({ prefix: '/bus' })
  .get('/provider-capabilities', () => {
    const provider = getBusTicketsProviderMode();

    return {
      provider,
      capabilities: getProviderCapabilities(provider),
    };
  })
  .get(
    '/trips',
    async ({ query, request, status }) => {
      const analyticsContext = getApiAnalyticsContext(request, 'bus-trips-anonymous');
      const enabled = await getApiBooleanFeatureFlag('busTrips', analyticsContext.distinctId);

      if (!enabled) {
        captureApiEvent({
          distinctId: analyticsContext.distinctId,
          event: 'bus trips blocked by feature flag',
          properties: {
            provider: getBusTicketsProviderMode(),
          },
          sessionId: analyticsContext.sessionId,
          sendFeatureFlags: true,
        });
        return { items: [], total: 0, enabled };
      }

      if (getBusTicketsProviderMode() === 'p10') {
        if (!query.origin?.trim() || !query.destination?.trim()) {
          return { items: [], total: 0, enabled, provider: 'p10' };
        }

        const client = createP10Client({
          baseUrl: process.env.P10_BASE_URL,
          siteUrl: P10_SITE_URL,
          clientId: process.env.P10_CLIENT_ID,
        });
        const result = await client
          .searchTrips({
            origin: query.origin,
            destination: query.destination,
            departureDate: getSearchDate(query.date),
            passengers: {
              adults: 1,
              minors: 0,
              infants: 0,
            },
          })
          .catch((error: unknown) => {
            console.error('[bus] P10 trip search failed', error);

            return null;
          });

        if (!result) {
          captureApiEvent({
            distinctId: analyticsContext.distinctId,
            event: 'bus trips search failed',
            properties: {
              provider: 'p10',
            },
            sessionId: analyticsContext.sessionId,
            sendFeatureFlags: true,
          });

          return status(502, {
            message: 'Bus ticket provider is temporarily unavailable',
            provider: 'p10',
            items: [],
            total: 0,
            enabled,
          });
        }

        for (const trip of result.items) {
          liveBusTripCache.set(trip.id, trip);
        }

        captureApiEvent({
          distinctId: analyticsContext.distinctId,
          event: 'bus trips searched',
          properties: {
            provider: result.provider,
            origin_provided: Boolean(query.origin?.trim()),
            destination_provided: Boolean(query.destination?.trim()),
            date_provided: Boolean(query.date?.trim()),
            result_count: result.total,
          },
          sessionId: analyticsContext.sessionId,
          sendFeatureFlags: true,
        });

        return {
          items: result.items,
          total: result.total,
          enabled,
          provider: result.provider,
        };
      }

      const items = demoBusTrips.filter(
        (trip) =>
          matchesBusCityFilter(trip.originCity, query.origin) &&
          matchesBusCityFilter(trip.destinationCity, query.destination) &&
          matchesBusDateFilter(trip.departureAt, query.date),
      );

      captureApiEvent({
        distinctId: analyticsContext.distinctId,
        event: 'bus trips searched',
        properties: {
          provider: 'demo',
          origin_provided: Boolean(query.origin?.trim()),
          destination_provided: Boolean(query.destination?.trim()),
          date_provided: Boolean(query.date?.trim()),
          result_count: items.length,
        },
        sessionId: analyticsContext.sessionId,
        sendFeatureFlags: true,
      });

      return {
        items,
        total: items.length,
        enabled,
      };
    },
    {
      query: t.Object({
        origin: t.Optional(t.String()),
        destination: t.Optional(t.String()),
        date: t.Optional(t.String()),
      }),
    },
  )
  .get(
    '/price-reference',
    async ({ query, request, status }) => {
      const analyticsContext = getApiAnalyticsContext(request, 'bus-price-reference-anonymous');
      const enabled = await getApiBooleanFeatureFlag('busTrips', analyticsContext.distinctId);

      if (!enabled) {
        captureApiEvent({
          distinctId: analyticsContext.distinctId,
          event: 'bus price reference blocked by feature flag',
          properties: {
            provider: getBusTicketsProviderMode(),
          },
          sessionId: analyticsContext.sessionId,
          sendFeatureFlags: true,
        });
        return { enabled, reference: null };
      }

      if (getBusTicketsProviderMode() === 'p10') {
        if (!query.origin?.trim() || !query.destination?.trim()) {
          return { enabled, reference: null, provider: 'p10' };
        }

        const client = createP10Client({
          baseUrl: process.env.P10_BASE_URL,
          siteUrl: P10_SITE_URL,
          clientId: process.env.P10_CLIENT_ID,
        });
        const result = await client
          .searchTrips({
            origin: query.origin,
            destination: query.destination,
            departureDate: getSearchDate(query.date),
            passengers: {
              adults: 1,
              minors: 0,
              infants: 0,
            },
          })
          .catch((error: unknown) => {
            console.error('[bus] P10 price reference search failed', error);

            return null;
          });

        if (!result) {
          captureApiEvent({
            distinctId: analyticsContext.distinctId,
            event: 'bus price reference search failed',
            properties: {
              provider: 'p10',
            },
            sessionId: analyticsContext.sessionId,
            sendFeatureFlags: true,
          });

          return status(502, {
            message: 'Bus ticket provider is temporarily unavailable',
            provider: 'p10',
            enabled,
            reference: null,
          });
        }

        for (const trip of result.items) {
          liveBusTripCache.set(trip.id, trip);
        }

        captureApiEvent({
          distinctId: analyticsContext.distinctId,
          event: 'bus price reference requested',
          properties: {
            provider: result.provider,
            origin_provided: Boolean(query.origin?.trim()),
            destination_provided: Boolean(query.destination?.trim()),
            date_provided: Boolean(query.date?.trim()),
            result_count: result.total,
          },
          sessionId: analyticsContext.sessionId,
          sendFeatureFlags: true,
        });

        return {
          enabled,
          reference: getLowestBusPriceReferenceFromTrips(result.items),
          provider: result.provider,
        };
      }

      const reference = getLowestBusPriceReference({
        origin: query.origin,
        destination: query.destination,
        date: query.date,
      });

      captureApiEvent({
        distinctId: analyticsContext.distinctId,
        event: 'bus price reference requested',
        properties: {
          provider: 'demo',
          origin_provided: Boolean(query.origin?.trim()),
          destination_provided: Boolean(query.destination?.trim()),
          date_provided: Boolean(query.date?.trim()),
          has_reference: Boolean(reference),
        },
        sessionId: analyticsContext.sessionId,
        sendFeatureFlags: true,
      });

      return {
        enabled,
        reference,
      };
    },
    {
      query: t.Object({
        origin: t.Optional(t.String()),
        destination: t.Optional(t.String()),
        date: t.Optional(t.String()),
      }),
    },
  )
  .get(
    '/trips/:id',
    ({ params, status }) => {
      const trip = demoBusTripDetails.get(params.id);

      if (!trip) {
        const liveTrip = liveBusTripCache.get(params.id);

        if (liveTrip) {
          return { trip: toLiveTripDetail(liveTrip) };
        }

        return status(404, { message: 'Bus trip not found' });
      }

      return { trip };
    },
    {
      params: t.Object({
        id: t.String({ minLength: 1 }),
      }),
    },
  )
  .post('/reservations', async ({ body, request, status }) => {
    const analyticsContext = getApiAnalyticsContext(request, 'bus-reservation-anonymous');
    const enabled = await getApiBooleanFeatureFlag('busTrips', analyticsContext.distinctId);

    if (!enabled) {
      return status(403, {
        message: 'Bus tickets feature is currently disabled',
        enabled,
      });
    }

    const parsed = busCreateReservationRequestSchema.safeParse(body);

    if (!parsed.success) {
      return status(400, {
        message: 'Invalid bus reservation payload',
        issues: parsed.error.flatten().fieldErrors,
      });
    }

    const resolved = resolveTripSeats(parsed.data);

    if (resolved) {
      captureApiEvent({
        distinctId: analyticsContext.distinctId,
        event: 'bus reservation created',
        properties: {
          provider: 'demo',
          passenger_count: parsed.data.passengers.length,
          total_ars_cents: resolved.seatType.priceArsCents * resolved.seats.length,
        },
        sessionId: analyticsContext.sessionId,
        sendFeatureFlags: true,
      });

      return {
        reservation: createDemoReservation(parsed.data, resolved),
        capabilities: getProviderCapabilities('demo'),
      };
    }

    const liveResolved = resolveLiveTripSeat(parsed.data);
    const seatNumbers = parsed.data.passengers.map((passengerSeat) => passengerSeat.seatNumber);
    const passengers = parsed.data.passengers.map((passengerSeat) => passengerSeat.passenger);
    const passengerNames = passengers.map((passenger) => passenger.name);
    const firstPassenger = firstOrThrow(
      passengers,
      'Bus reservation requires at least one passenger',
    );

    if (liveResolved) {
      captureApiEvent({
        distinctId: analyticsContext.distinctId,
        event: 'bus reservation handoff required',
        properties: {
          provider: 'p10',
          passenger_count: parsed.data.passengers.length,
          total_ars_cents: liveResolved.seatType.priceArsCents * passengers.length,
        },
        sessionId: analyticsContext.sessionId,
        sendFeatureFlags: true,
      });

      return status(202, {
        reservation: {
          id: `handoff-${liveResolved.trip.id}-${seatNumbers.join('-')}`,
          status: 'handoff_required',
          provider: 'p10',
          tripId: liveResolved.trip.id,
          seatNumbers,
          seatNumber: seatNumbers[0] ?? '',
          seatType: liveResolved.seatType.label,
          passengerNames,
          passengerName: passengerNames[0] ?? '',
          passengers,
          passenger: firstPassenger,
          totalArsCents: liveResolved.seatType.priceArsCents * passengers.length,
          providerReservationId: null,
          handoffUrl: getP10HandoffUrlForPassengers(liveResolved.trip.id, passengers.length),
          paymentRequired: true,
        } satisfies BusReservation,
        capabilities: getProviderCapabilities('p10'),
        message:
          'P10 search is live, but seat holds and passenger data require an official booking API.',
      });
    }

    if (getBusTicketsProviderMode() === 'p10') {
      const client = createP10Client({
        baseUrl: process.env.P10_BASE_URL,
        siteUrl: P10_SITE_URL,
        clientId: process.env.P10_CLIENT_ID,
      });

      try {
        await client.createReservation(parsed.data);
      } catch (error) {
        if (error instanceof UnsupportedProviderOperationError) {
          captureApiEvent({
            distinctId: analyticsContext.distinctId,
            event: 'bus reservation unsupported by provider',
            properties: {
              provider: error.provider,
              operation: error.operation,
            },
            sessionId: analyticsContext.sessionId,
            sendFeatureFlags: true,
          });

          return status(501, {
            message: error.message,
            provider: error.provider,
            operation: error.operation,
            capabilities: getProviderCapabilities('p10'),
          });
        }

        throw error;
      }
    }

    return status(409, {
      message: 'Seat is no longer available',
    });
  })
  .post('/checkout', async ({ body, request, status }) => {
    const analyticsContext = getApiAnalyticsContext(request, 'bus-checkout-anonymous');
    const enabled = await getApiBooleanFeatureFlag('busTrips', analyticsContext.distinctId);

    if (!enabled) {
      return status(403, {
        message: 'Bus tickets feature is currently disabled',
        enabled,
      });
    }

    const parsed = busCheckoutRequestSchema.safeParse(body);

    if (!parsed.success) {
      return status(400, {
        message: 'Invalid bus checkout payload',
        issues: parsed.error.flatten().fieldErrors,
      });
    }

    const resolved = resolveTripSeats(parsed.data);

    if (!resolved) {
      return status(409, {
        message: 'Seat is no longer available',
      });
    }

    const seatNumbers = resolved.seats.map((seat) => seat.number);
    const passengers = parsed.data.passengers.map((passengerSeat) => passengerSeat.passenger);
    const passengerNames = passengers.map((passenger) => passenger.name);
    const firstPassenger = firstOrThrow(passengers, 'Bus checkout requires at least one passenger');
    const totalArsCents = resolved.seatType.priceArsCents * resolved.seats.length;

    captureApiEvent({
      distinctId: analyticsContext.distinctId,
      event: 'bus checkout confirmed',
      properties: {
        provider: 'demo',
        passenger_count: passengers.length,
        payment_method: parsed.data.paymentMethod,
        total_ars_cents: totalArsCents,
      },
      sessionId: analyticsContext.sessionId,
      sendFeatureFlags: true,
    });

    return {
      booking: {
        id: `booking-${resolved.trip.id}-${seatNumbers.join('-')}`,
        status: 'confirmed',
        provider: 'demo',
        tripId: resolved.trip.id,
        seatNumbers,
        seatNumber: seatNumbers[0] ?? '',
        seatType: resolved.seatType.label,
        passengerNames,
        passengerName: passengerNames[0] ?? '',
        passengers,
        passenger: firstPassenger,
        paymentMethod: parsed.data.paymentMethod,
        totalArsCents,
      },
    };
  });
