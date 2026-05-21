import { describe, expect, it } from 'vitest';

import { createApiApp } from '../../src/app';
import { demoBusTrips } from '../../src/fixtures/demo-data';

function getDateKey(value: string): string {
  const date = new Date(value);
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Argentina/Buenos_Aires',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const year = parts.find((part) => part.type === 'year')?.value;
  const month = parts.find((part) => part.type === 'month')?.value;
  const day = parts.find((part) => part.type === 'day')?.value;

  if (!year || !month || !day) {
    throw new Error('Could not format bus trip departure date');
  }

  return [year, month, day].join('-');
}

function addDaysDateKey(value: string, days: number): string {
  const date = new Date(value);
  date.setUTCDate(date.getUTCDate() + days);

  return getDateKey(date.toISOString());
}

describe('bus routes', () => {
  const demoPassenger = {
    passengerType: 'adult',
    name: 'Cecilia Greirson',
    email: 'cecilia@example.com',
    phone: '+54 9 11 2345-6789',
    dateOfBirth: '1990-05-21',
    nationality: 'AR',
    gender: 'female',
    document: {
      issuanceCountry: 'AR',
      type: 'dni',
      number: '30123456',
    },
  };

  it('filters demo bus trips by origin and destination query params', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(
      new Request('http://localhost/bus/trips?origin=Buenos%20Aires&destination=Pinamar'),
    );

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      items: Array<{
        id: string;
        company: { name: string };
        departureTerminal: string;
        destinationTerminal: string;
        seatPrices: Array<{ label: string; priceArsCents: number }>;
      }>;
      total: number;
      enabled: boolean;
    };

    expect(body.enabled).toBe(true);
    expect(body.total).toBeGreaterThanOrEqual(2);
    expect(body.items[0]).toMatchObject({
      id: 'bus-1002',
      company: { name: 'Plusmar' },
      departureTerminal: 'Terminal Retiro, plataforma 28',
      destinationTerminal: 'Terminal Pinamar, dársena 3',
    });
    expect(body.items[0]?.seatPrices.length).toBeGreaterThan(1);
  });

  it('filters demo bus trips by date query param', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });
    const pinamarTrip = demoBusTrips.find((trip) => trip.id === 'bus-1002');

    if (!pinamarTrip) {
      throw new Error('Demo Pinamar bus trip is missing');
    }

    const date = getDateKey(pinamarTrip.departureAt);
    const nextDate = addDaysDateKey(pinamarTrip.departureAt, 1);
    const matchingResponse = await app.handle(
      new Request(
        `http://localhost/bus/trips?origin=Buenos%20Aires&destination=Pinamar&date=${date}`,
      ),
    );
    const nonMatchingResponse = await app.handle(
      new Request(
        `http://localhost/bus/trips?origin=Buenos%20Aires&destination=Pinamar&date=${nextDate}`,
      ),
    );

    expect(matchingResponse.status).toBe(200);
    expect(nonMatchingResponse.status).toBe(200);

    const matchingBody = (await matchingResponse.json()) as {
      items: Array<{ departureAt: string }>;
      total: number;
    };
    const nonMatchingBody = (await nonMatchingResponse.json()) as {
      items: Array<{ departureAt: string }>;
      total: number;
    };

    expect(matchingBody.total).toBeGreaterThan(0);
    expect(matchingBody.items.every((trip) => getDateKey(trip.departureAt) === date)).toBe(true);
    expect(nonMatchingBody.total).toBe(0);
    expect(nonMatchingBody.items).toEqual([]);
  });

  it('has at least three bus options for each primary demo destination', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });
    const destinations = ['Pilar', 'Mar del Plata', 'Mar de Ajo', 'Rosario', 'Santa Fe'];

    for (const destination of destinations) {
      const searchParams = new URLSearchParams({
        origin: 'Buenos Aires',
        destination,
      });
      const response = await app.handle(new Request(`http://localhost/bus/trips?${searchParams}`));

      expect(response.status).toBe(200);

      const body = (await response.json()) as {
        items: Array<{
          company: { name: string };
          seatPrices: Array<{ priceArsCents: number }>;
        }>;
        total: number;
        enabled: boolean;
      };

      expect(body.enabled).toBe(true);
      expect(body.total, destination).toBeGreaterThanOrEqual(3);
      expect(
        body.items.every(
          (trip) => trip.company.name && trip.seatPrices.some((seat) => seat.priceArsCents > 0),
        ),
      ).toBe(true);
    }
  });

  it('returns the lowest bus price reference for a route and day', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });
    const pinamarTrip = demoBusTrips.find((trip) => trip.id === 'bus-1002');

    if (!pinamarTrip) {
      throw new Error('Demo Pinamar bus trip is missing');
    }

    const date = getDateKey(pinamarTrip.departureAt);
    const response = await app.handle(
      new Request(
        `http://localhost/bus/price-reference?origin=Buenos%20Aires&destination=Pinamar&date=${date}`,
      ),
    );

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      enabled: boolean;
      reference: {
        lowestPriceArsCents: number;
        companyName: string;
        seatTypeLabel: string;
        date: string;
      } | null;
    };

    expect(body.enabled).toBe(true);
    expect(body.reference).toMatchObject({
      lowestPriceArsCents: 31_200_00,
      companyName: 'Plusmar',
      seatTypeLabel: 'Semi cama',
      date,
    });
  });

  it('returns bus trip details with seat inventory', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(new Request('http://localhost/bus/trips/bus-1001'));

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      trip: {
        id: string;
        amenities: string[];
        terms: string[];
        deckCount: number;
        seats: Array<{ number: string; deck: number; available: boolean }>;
      };
    };

    expect(body.trip.id).toBe('bus-1001');
    expect(body.trip.deckCount).toBe(2);
    expect(body.trip.amenities).toContain('bathroom');
    expect(body.trip.terms.length).toBeGreaterThan(2);
    expect(body.trip.seats).toContainEqual({
      number: '02',
      seatTypeId: 'bus-1001-cama',
      deck: 1,
      available: false,
    });
    expect(body.trip.seats).toContainEqual({
      number: '25',
      seatTypeId: 'bus-1001-semi',
      deck: 2,
      available: true,
    });
    expect(body.trip.seats.length).toBe(56);
  });

  it('accepts a valid demo checkout without KYC', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(
      new Request('http://localhost/bus/checkout', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          tripId: 'bus-1001',
          seatTypeId: 'bus-1001-cama',
          passengers: [{ seatNumber: '01', passenger: demoPassenger }],
          paymentMethod: 'mercado_pago',
        }),
      }),
    );

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      booking: {
        status: string;
        tripId: string;
        seatNumber: string;
        seatNumbers: string[];
        passenger: {
          passengerType: string;
          dateOfBirth: string;
          nationality: string;
          gender: string;
        };
        passengers: Array<{ passengerType: string }>;
        paymentMethod: string;
        totalArsCents: number;
      };
    };

    expect(body.booking).toMatchObject({
      status: 'confirmed',
      tripId: 'bus-1001',
      seatNumber: '01',
      seatNumbers: ['01'],
      passenger: {
        passengerType: 'adult',
        dateOfBirth: '1990-05-21',
        nationality: 'AR',
        gender: 'female',
      },
      passengers: [{ passengerType: 'adult' }],
      paymentMethod: 'mercado_pago',
    });
  });

  it('accepts up to five passenger seats for demo checkout', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(
      new Request('http://localhost/bus/checkout', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          tripId: 'bus-1001',
          seatTypeId: 'bus-1001-cama',
          passengers: ['01', '03', '04'].map((seatNumber, index) => ({
            seatNumber,
            passenger: {
              ...demoPassenger,
              name: `Pasajero ${index + 1}`,
              email: `pasajero${index + 1}@example.com`,
              document: {
                ...demoPassenger.document,
                number: `3012345${index}`,
              },
            },
          })),
          paymentMethod: 'card',
        }),
      }),
    );

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      booking: {
        seatNumbers: string[];
        passengerNames: string[];
        totalArsCents: number;
      };
    };

    expect(body.booking.seatNumbers).toEqual(['01', '03', '04']);
    expect(body.booking.passengerNames).toEqual(['Pasajero 1', 'Pasajero 2', 'Pasajero 3']);
    expect(body.booking.totalArsCents).toBe(34_900_00 * 3);
  });

  it('rejects more than five passenger seats for demo checkout', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(
      new Request('http://localhost/bus/checkout', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          tripId: 'bus-1001',
          seatTypeId: 'bus-1001-cama',
          passengers: ['01', '03', '04', '07', '08', '09'].map((seatNumber, index) => ({
            seatNumber,
            passenger: {
              ...demoPassenger,
              name: `Pasajero ${index + 1}`,
              email: `pasajero${index + 1}@example.com`,
              document: {
                ...demoPassenger.document,
                number: `3012345${index}`,
              },
            },
          })),
          paymentMethod: 'card',
        }),
      }),
    );

    expect(response.status).toBe(400);
  });

  it('exposes bus booking provider capabilities', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(new Request('http://localhost/bus/provider-capabilities'));

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      provider: string;
      capabilities: {
        searchTrips: boolean;
        createReservation: boolean;
        payment: boolean;
      };
    };

    expect(body).toMatchObject({
      provider: 'demo',
      capabilities: {
        searchTrips: true,
        createReservation: true,
        payment: true,
      },
    });
  });

  it('creates a pending-payment reservation before checkout', async () => {
    const app = await createApiApp({ bootstrapDatabase: false });

    const response = await app.handle(
      new Request('http://localhost/bus/reservations', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          tripId: 'bus-1001',
          seatTypeId: 'bus-1001-cama',
          passengers: [{ seatNumber: '01', passenger: demoPassenger }],
        }),
      }),
    );

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      reservation: {
        status: string;
        provider: string;
        tripId: string;
        seatNumber: string;
        seatNumbers: string[];
        paymentRequired: boolean;
      };
    };

    expect(body.reservation).toMatchObject({
      status: 'pending_payment',
      provider: 'demo',
      tripId: 'bus-1001',
      seatNumber: '01',
      seatNumbers: ['01'],
      paymentRequired: true,
    });
  });
});
