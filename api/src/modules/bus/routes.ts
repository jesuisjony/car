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
import { getApiAnalyticsContext, getApiBooleanFeatureFlag } from '../../lib/analytics';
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

function resolveTripSeat(input: { tripId: string; seatTypeId: string; seatNumber: string }) {
  const trip = demoBusTripDetails.get(input.tripId);

  if (!trip) {
    return null;
  }

  const seatType = trip.seatPrices.find((seatPrice) => seatPrice.id === input.seatTypeId);
  const seat = trip.seats.find((candidate) => candidate.number === input.seatNumber);

  if (!seatType || !seat || seat.seatTypeId !== seatType.id || !seat.available) {
    return null;
  }

  return { trip, seatType, seat };
}

function resolveLiveTripSeat(input: { tripId: string; seatTypeId: string; seatNumber: string }) {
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

function createDemoReservation(
  input: BusCreateReservationRequest,
  resolved: {
    trip: BusTripDetail;
    seatType: BusSeatPrice;
    seat: { number: string };
  },
): BusReservation {
  return {
    id: `reservation-${resolved.trip.id}-${resolved.seat.number}`,
    status: 'pending_payment',
    provider: 'demo',
    tripId: resolved.trip.id,
    seatNumber: resolved.seat.number,
    seatType: resolved.seatType.label,
    passengerName: input.passenger.name,
    passenger: input.passenger,
    totalArsCents: resolved.seatType.priceArsCents,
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
      const enabled = await getApiBooleanFeatureFlag(
        'enableBusTicketsFlow',
        analyticsContext.distinctId,
      );

      if (!enabled) {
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
          matchesBusCityFilter(trip.destinationCity, query.destination),
      );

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
      const enabled = await getApiBooleanFeatureFlag(
        'enableBusTicketsFlow',
        analyticsContext.distinctId,
      );

      if (!enabled) {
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

        return {
          enabled,
          reference: getLowestBusPriceReferenceFromTrips(result.items),
          provider: result.provider,
        };
      }

      return {
        enabled,
        reference: getLowestBusPriceReference({
          origin: query.origin,
          destination: query.destination,
          date: query.date,
        }),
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
  .post('/reservations', async ({ body, status }) => {
    const parsed = busCreateReservationRequestSchema.safeParse(body);

    if (!parsed.success) {
      return status(400, {
        message: 'Invalid bus reservation payload',
        issues: parsed.error.flatten().fieldErrors,
      });
    }

    const resolved = resolveTripSeat(parsed.data);

    if (resolved) {
      return {
        reservation: createDemoReservation(parsed.data, resolved),
        capabilities: getProviderCapabilities('demo'),
      };
    }

    const liveResolved = resolveLiveTripSeat(parsed.data);

    if (liveResolved) {
      return status(202, {
        reservation: {
          id: `handoff-${liveResolved.trip.id}-${parsed.data.seatNumber}`,
          status: 'handoff_required',
          provider: 'p10',
          tripId: liveResolved.trip.id,
          seatNumber: parsed.data.seatNumber,
          seatType: liveResolved.seatType.label,
          passengerName: parsed.data.passenger.name,
          passenger: parsed.data.passenger,
          totalArsCents: liveResolved.seatType.priceArsCents,
          providerReservationId: null,
          handoffUrl: getP10HandoffUrl(liveResolved.trip.id),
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
  .post('/checkout', async ({ body, status }) => {
    const parsed = busCheckoutRequestSchema.safeParse(body);

    if (!parsed.success) {
      return status(400, {
        message: 'Invalid bus checkout payload',
        issues: parsed.error.flatten().fieldErrors,
      });
    }

    const resolved = resolveTripSeat(parsed.data);

    if (!resolved) {
      return status(409, {
        message: 'Seat is no longer available',
      });
    }

    return {
      booking: {
        id: `booking-${resolved.trip.id}-${resolved.seat.number}`,
        status: 'confirmed',
        provider: 'demo',
        tripId: resolved.trip.id,
        seatNumber: resolved.seat.number,
        seatType: resolved.seatType.label,
        passengerName: parsed.data.passenger.name,
        passenger: parsed.data.passenger,
        paymentMethod: parsed.data.paymentMethod,
        totalArsCents: resolved.seatType.priceArsCents,
      },
    };
  });
