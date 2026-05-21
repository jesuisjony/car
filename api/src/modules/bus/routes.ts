import { Elysia, t } from 'elysia';

import { busCheckoutRequestSchema } from '@car/shared';

import { demoBusTripDetails, demoBusTrips } from '../../fixtures/demo-data';
import { getApiAnalyticsContext, getApiBooleanFeatureFlag } from '../../lib/analytics';
import { normalizeSearchText } from '../trips/search-text';

const SHORT_DATE_PATTERN = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/;
const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const ARGENTINA_TIME_ZONE = 'America/Argentina/Buenos_Aires';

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

export const busRoutes = new Elysia({ prefix: '/bus' })
  .get(
    '/trips',
    async ({ query, request }) => {
      const analyticsContext = getApiAnalyticsContext(request, 'bus-trips-anonymous');
      const enabled = await getApiBooleanFeatureFlag(
        'enableBusTicketsFlow',
        analyticsContext.distinctId,
      );

      if (!enabled) {
        return { items: [], total: 0, enabled };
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
      }),
    },
  )
  .get(
    '/price-reference',
    async ({ query, request }) => {
      const analyticsContext = getApiAnalyticsContext(request, 'bus-price-reference-anonymous');
      const enabled = await getApiBooleanFeatureFlag(
        'enableBusTicketsFlow',
        analyticsContext.distinctId,
      );

      if (!enabled) {
        return { enabled, reference: null };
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
