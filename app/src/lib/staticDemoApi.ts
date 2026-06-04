import {
  demoActiveTrip,
  demoAuthAccounts,
  demoBusTripDetails,
  demoBusTrips,
  demoCitySearchItems,
  demoDriverCompleted,
  demoDriverStats,
  demoDriverUpcoming,
  demoHistoryTrips,
  demoMessages,
  demoPaymentMethods,
  demoThreads,
  demoTripDetails,
  demoTrips,
  demoUpcomingTrips,
  demoVerifications,
  demoWallet,
  resolveDemoAuthAccountByEmail,
  resolveDemoCityCoords,
  resolveDemoUserById,
  type DemoUser,
} from '@car/shared';

import { queryClient } from './queryClient';
import { getStaticDemoSession, signOutStaticDemo } from './staticDemoAuth';

const DEMO_STATE_STORAGE_KEY = 'car.demo.state.v1';

type DemoState = {
  profileOverrides: Record<string, Partial<DemoUser> & { preferredLanguage?: string }>;
  driverPreferences: Record<string, unknown>;
  createdTrips: unknown[];
  busBookings: unknown[];
  sentMessages: Record<string, unknown[]>;
};

const emptyRatingSummary = {
  overall: {
    averageScore: 0,
    ratingsCount: 0,
    commentsCount: 0,
  },
  byRole: [],
};

function createInitialState(): DemoState {
  return {
    profileOverrides: {},
    driverPreferences: {},
    createdTrips: [],
    busBookings: [],
    sentMessages: {},
  };
}

function getStorage(): Storage | null {
  if (typeof window === 'undefined') {
    return null;
  }

  return window.localStorage;
}

function readState(): DemoState {
  const rawValue = getStorage()?.getItem(DEMO_STATE_STORAGE_KEY);

  if (!rawValue) {
    return createInitialState();
  }

  try {
    return { ...createInitialState(), ...(JSON.parse(rawValue) as Partial<DemoState>) };
  } catch {
    return createInitialState();
  }
}

function writeState(state: DemoState): void {
  getStorage()?.setItem(DEMO_STATE_STORAGE_KEY, JSON.stringify(state));
}

export function resetStaticDemoData(): void {
  getStorage()?.removeItem(DEMO_STATE_STORAGE_KEY);
  void queryClient.clear();
}

export function resetStaticDemoSessionAndData(): void {
  resetStaticDemoData();
  signOutStaticDemo();
}

function requireDemoUser(): { id: string; email: string } {
  const session = getStaticDemoSession();

  if (!session) {
    throw new StaticDemoApiError(401, 'Unauthorized');
  }

  return {
    id: session.user.id,
    email: session.user.email,
  };
}

export class StaticDemoApiError extends Error {
  readonly statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.name = 'StaticDemoApiError';
    this.statusCode = statusCode;
  }
}

function parseJsonBody(init?: RequestInit): unknown {
  if (typeof init?.body !== 'string' || init.body.trim().length === 0) {
    return {};
  }

  return JSON.parse(init.body) as unknown;
}

function getQuery(path: string): URLSearchParams {
  return new URL(path, 'https://demo.car.local').searchParams;
}

function normalize(value: string | null | undefined): string {
  return (value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

function matchesCity(value: string, query: string | null): boolean {
  const normalizedQuery = normalize(query);
  return !normalizedQuery || normalize(value).includes(normalizedQuery);
}

function getCurrentDemoProfile() {
  const sessionUser = requireDemoUser();
  const state = readState();
  const user = resolveDemoUserById(sessionUser.id);

  if (!user) {
    throw new StaticDemoApiError(404, 'Demo user not found');
  }

  const account = resolveDemoAuthAccountByEmail(sessionUser.email);
  const override = state.profileOverrides[user.id] ?? {};
  const driverPreferences =
    state.driverPreferences[user.id] ??
    ('driverPreferences' in override ? override.driverPreferences : null);

  return {
    ...user,
    ...override,
    id: user.id,
    email: sessionUser.email,
    emailVerified: true,
    preferredLanguage: override.preferredLanguage ?? 'es-AR',
    driverPreferences,
    phone: account?.phoneNumber ?? user.phone,
  };
}

function getVerificationItems(userId: string) {
  return (demoVerifications.get(userId) ?? []).map((item) => ({
    ...item,
    key:
      item.label === 'Identidad validada'
        ? 'identity'
        : item.label === 'Teléfono verificado'
          ? 'phone'
          : item.label === 'Licencia de conducir'
            ? 'driver_license'
            : item.label === 'Vehículo verificado'
              ? 'vehicle'
              : 'background_check',
    i18nKey:
      item.label === 'Identidad validada'
        ? 'verification.items.identityValidated'
        : item.label === 'Teléfono verificado'
          ? 'verification.items.phoneVerified'
          : item.label === 'Licencia de conducir'
            ? 'verification.items.driverLicense'
            : item.label === 'Vehículo verificado'
              ? 'verification.items.vehicleVerified'
              : 'verification.items.backgroundCheck',
  }));
}

function getUserDetailsPayload(user: DemoUser) {
  return {
    verifications: getVerificationItems(user.id),
    ratingSummary: {
      ...emptyRatingSummary,
      userId: user.id,
      overall: {
        averageScore: user.rating,
        ratingsCount: user.tripCount,
        commentsCount: Math.min(user.tripCount, 8),
      },
    },
    reviews: [],
  };
}

function getDriverDashboard() {
  const sessionUser = requireDemoUser();
  const account = resolveDemoAuthAccountByEmail(sessionUser.email);
  const user = resolveDemoUserById(sessionUser.id);
  const hasDriverProfile = user?.role === 'driver' || user?.role === 'both';
  const identityComplete =
    account?.verificationStatus === 'dni_verified' ||
    account?.verificationLevel === 'identity_verified' ||
    account?.verificationLevel === 'driver_license_verified';
  const canCreateTrips = Boolean(hasDriverProfile && identityComplete);

  return {
    profile: {
      hasDriverProfile,
      canCreateTrips,
      nextAction: canCreateTrips
        ? 'none'
        : hasDriverProfile
          ? 'start_identity_verification'
          : 'create_driver_profile',
      missingRequirements: identityComplete ? [] : ['identity'],
      statusLabel: canCreateTrips ? 'Perfil conductor habilitado' : 'Verificá tu identidad',
      statusDescription: canCreateTrips
        ? 'Ya podés publicar viajes en el demo.'
        : 'Validá tu identidad para publicar y pedir viajes con más confianza.',
    },
    balance: canCreateTrips
      ? {
          isLocked: false,
          displayValue: 'ARS 272.000',
          currency: 'ARS',
          amount: 272000,
          subtitle: 'Disponible para retirar',
        }
      : {
          isLocked: true,
          displayValue: 'ARS ****',
          currency: 'ARS',
          amount: null,
          subtitle: 'Completá la verificación para habilitar balance.',
        },
    stats: canCreateTrips ? demoDriverStats : null,
    trips: {
      upcoming: canCreateTrips ? demoDriverUpcoming : [],
      completed: canCreateTrips ? demoDriverCompleted : [],
    },
    externalReputationImport: {
      enabled: true,
      providers: [],
    },
  };
}

function getTripItems() {
  return demoTrips.map((trip) => ({
    id: trip.id,
    originCity: trip.originCity,
    destinationCity: trip.destinationCity,
    departureAt: trip.departureAt,
    seatPriceArsCents: trip.seatPriceArsCents,
    driverId: trip.driverId,
    driverName: trip.driverName,
    driverInitials: trip.driverInitials,
    driverRating: trip.driverRating,
    vehicle: trip.vehicle,
    availableSeats: trip.availableSeats,
    luggageCapacity: trip.luggageCapacity,
    tripPreferences: trip.tripPreferences,
    originCoords: trip.originCoords,
    destinationCoords: trip.destinationCoords,
    routeCoordinates: trip.routeCoordinates,
  }));
}

function getTripDetail(tripId: string) {
  const detail = demoTripDetails.get(tripId);

  if (detail) {
    return detail;
  }

  const trip = demoTrips.find((item) => item.id === tripId);

  if (!trip) {
    throw new StaticDemoApiError(404, 'Trip not found');
  }

  return {
    ...trip,
    seats: trip.availableSeats,
    driverTripCount: 24,
    driverLocation: trip.originCity,
    duration: trip.duration ?? '1h 10m',
    conditions: ['No fumar'],
    meetingPoint: 'Punto de encuentro demo',
  };
}

function createBusBooking(body: unknown) {
  const input = body as {
    tripId?: string;
    seatTypeId?: string;
    passengers?: Array<{ seatNumber: string; passenger: { name: string } }>;
    paymentMethod?: string;
  };
  const trip = input.tripId ? demoBusTripDetails.get(input.tripId) : null;
  const seatType = trip?.seatPrices.find((candidate) => candidate.id === input.seatTypeId);
  const passengers = input.passengers ?? [];
  const seatNumbers = passengers.map((passenger) => passenger.seatNumber);
  const passengerDetails = passengers.map((passenger) => passenger.passenger);
  const passengerNames = passengerDetails.map((passenger) => passenger.name);
  const firstPassenger = passengerDetails[0];
  const totalArsCents = (seatType?.priceArsCents ?? 0) * Math.max(passengers.length, 1);

  if (!trip || !seatType || !firstPassenger) {
    throw new StaticDemoApiError(400, 'Invalid demo bus booking');
  }

  const booking = {
    id: `demo-booking-${Date.now()}`,
    status: 'confirmed',
    provider: 'demo',
    tripId: trip.id,
    seatNumbers,
    seatNumber: seatNumbers[0] ?? '',
    seatType: seatType.label,
    passengerNames,
    passengerName: passengerNames[0] ?? '',
    passengers: passengerDetails,
    passenger: firstPassenger,
    paymentMethod: input.paymentMethod ?? 'transfer',
    totalArsCents,
  };
  const state = readState();
  state.busBookings.push(booking);
  writeState(state);

  return { booking };
}

export async function staticDemoApiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const method = init?.method ?? 'GET';
  const pathname = path.split('?')[0] ?? path;
  const query = getQuery(path);
  const body = parseJsonBody(init);

  if (method === 'POST' && pathname === '/auth/login') {
    return { ok: true } as T;
  }

  if (method === 'PATCH' && pathname === '/auth/profile') {
    const user = requireDemoUser();
    const state = readState();
    state.profileOverrides[user.id] = {
      ...(state.profileOverrides[user.id] ?? {}),
      ...(body as Partial<DemoUser>),
    };
    writeState(state);
    return { success: true } as T;
  }

  if (method === 'GET' && pathname === '/users/me') {
    const user = getCurrentDemoProfile();
    return { user, ...getUserDetailsPayload(user) } as T;
  }

  if (method === 'PATCH' && pathname === '/users/me/driver-preferences') {
    const user = requireDemoUser();
    const state = readState();
    state.driverPreferences[user.id] = {
      ...(body as Record<string, unknown>),
      updatedAt: new Date().toISOString(),
    };
    writeState(state);
    return { driverPreferences: state.driverPreferences[user.id] } as T;
  }

  if (method === 'GET' && pathname.startsWith('/users/')) {
    const [, , userId, nested] = pathname.split('/');
    const user = userId ? resolveDemoUserById(userId) : null;

    if (!user) {
      throw new StaticDemoApiError(404, 'User not found');
    }

    const details = getUserDetailsPayload(user);

    if (nested === 'verifications') {
      return { verifications: details.verifications } as T;
    }
    if (nested === 'rating-summary') {
      return details.ratingSummary as T;
    }
    if (nested === 'reviews') {
      return { reviews: details.reviews } as T;
    }

    return { user: { ...user, emailVerified: true, driverPreferences: null } } as T;
  }

  if (method === 'GET' && pathname === '/cities/search') {
    const q = query.get('q');
    const limit = Number(query.get('limit') ?? 8);
    const items = demoCitySearchItems
      .filter((city) => matchesCity(city.name, q) || matchesCity(city.admin1Name ?? '', q))
      .slice(0, limit);
    return { items, total: items.length } as T;
  }

  if (method === 'GET' && pathname === '/trips') {
    const origin = query.get('origin');
    const destination = query.get('destination');
    const items = getTripItems().filter(
      (trip) =>
        matchesCity(trip.originCity, origin) && matchesCity(trip.destinationCity, destination),
    );
    return { items, total: items.length } as T;
  }

  if (method === 'GET' && pathname === '/trips/nearby') {
    const items = getTripItems();
    return { items, total: items.length } as T;
  }

  if (method === 'GET' && pathname === '/trips/upcoming') {
    return { items: demoUpcomingTrips, total: demoUpcomingTrips.length } as T;
  }

  if (method === 'GET' && pathname === '/trips/history') {
    return { items: demoHistoryTrips, total: demoHistoryTrips.length } as T;
  }

  if (method === 'GET' && pathname === '/trips/active') {
    return { trip: demoActiveTrip } as T;
  }

  if (method === 'GET' && pathname.startsWith('/trips/')) {
    const tripId = pathname.split('/')[2];
    return { trip: getTripDetail(tripId ?? '') } as T;
  }

  if (method === 'POST' && (pathname === '/trips/offers' || pathname === '/trips')) {
    const state = readState();
    const createdTrip = {
      id: `demo-created-trip-${state.createdTrips.length + 1}`,
      ...(body as Record<string, unknown>),
      originCity: (body as { originCity?: string }).originCity ?? 'Buenos Aires',
      destinationCity: (body as { destinationCity?: string }).destinationCity ?? 'Pinamar',
      departureAt: new Date().toISOString(),
      availableSeats: (body as { availableSeats?: number }).availableSeats ?? 3,
      seatPriceArsCents: (body as { seatPriceArsCents?: number }).seatPriceArsCents ?? 4500000,
    };
    state.createdTrips.push(createdTrip);
    writeState(state);
    return { trip: createdTrip, coordinationLink: '/messages' } as T;
  }

  if (method === 'GET' && pathname === '/trips/dropoff-address/search') {
    const city = query.get('city') ?? 'Buenos Aires';
    const coords = resolveDemoCityCoords(city);
    return {
      items: [
        {
          providerId: `demo-address-${normalize(city)}`,
          label: `${query.get('q') ?? 'Centro'}, ${city}`,
          displayName: `${query.get('q') ?? 'Centro'}, ${city}`,
          latitude: coords.latitude,
          longitude: coords.longitude,
          streetName: query.get('q') ?? null,
          houseNumber: null,
          cityName: city,
          state: null,
          countryCode: 'AR',
        },
      ],
      total: 1,
    } as T;
  }

  if (method === 'GET' && pathname === '/driver/dashboard') {
    return getDriverDashboard() as T;
  }

  if (method === 'GET' && pathname === '/driver/stats') {
    return { stats: demoDriverStats } as T;
  }

  if (method === 'GET' && pathname === '/driver/upcoming') {
    return { items: demoDriverUpcoming, total: demoDriverUpcoming.length } as T;
  }

  if (method === 'GET' && pathname === '/driver/completed') {
    return { items: demoDriverCompleted, total: demoDriverCompleted.length } as T;
  }

  if (method === 'POST' && pathname === '/driver/external-reputation/import') {
    return {
      summary: {
        provider: (body as { provider?: string }).provider ?? 'carpoolear',
        status: 'imported',
        importedReviews: 8,
        importedTrips: 14,
      },
    } as T;
  }

  if (method === 'GET' && pathname === '/bus/provider-capabilities') {
    return {
      provider: 'demo',
      capabilities: {
        provider: 'demo',
        searchTrips: true,
        tripDetails: true,
        seatMap: true,
        createReservation: true,
        loadPassengerData: true,
        payment: true,
        officialIntegrationRequired: false,
      },
    } as T;
  }

  if (method === 'GET' && pathname === '/bus/trips') {
    const origin = query.get('origin');
    const destination = query.get('destination');
    const items = demoBusTrips.filter(
      (trip) =>
        matchesCity(trip.originCity, origin) && matchesCity(trip.destinationCity, destination),
    );
    return { items, total: items.length, enabled: true } as T;
  }

  if (method === 'GET' && pathname.startsWith('/bus/trips/')) {
    const tripId = pathname.split('/')[3] ?? '';
    const trip = demoBusTripDetails.get(tripId);
    if (!trip) {
      throw new StaticDemoApiError(404, 'Bus trip not found');
    }
    return { trip } as T;
  }

  if (method === 'GET' && pathname === '/bus/price-reference') {
    const firstTrip = demoBusTrips[0];
    const firstPrice = firstTrip?.seatPrices[0];
    return {
      enabled: true,
      reference:
        firstTrip && firstPrice
          ? {
              originCity: firstTrip.originCity,
              destinationCity: firstTrip.destinationCity,
              date: firstTrip.departureAt.slice(0, 10),
              lowestPriceArsCents: firstPrice.priceArsCents,
              companyName: firstTrip.company.name,
              departureAt: firstTrip.departureAt,
              seatTypeLabel: firstPrice.label,
            }
          : null,
    } as T;
  }

  if (method === 'POST' && pathname === '/bus/checkout') {
    return createBusBooking(body) as T;
  }

  if (method === 'GET' && pathname === '/payments/wallet') {
    return { wallet: demoWallet } as T;
  }

  if (method === 'GET' && pathname === '/payments/methods') {
    return { items: demoPaymentMethods, total: demoPaymentMethods.length } as T;
  }

  if (method === 'GET' && pathname === '/chat/threads') {
    return { items: demoThreads, total: demoThreads.length } as T;
  }

  if (pathname.startsWith('/chat/threads/')) {
    const threadId = pathname.split('/')[3] ?? '';
    const state = readState();

    if (method === 'GET') {
      const seededMessages = demoMessages.get(threadId) ?? [];
      return {
        items: [...seededMessages, ...(state.sentMessages[threadId] ?? [])],
        total: seededMessages.length + (state.sentMessages[threadId]?.length ?? 0),
      } as T;
    }

    if (method === 'POST') {
      const item = {
        id: `demo-message-${Date.now()}`,
        threadId,
        text: (body as { text?: string }).text ?? '',
        fromMe: true,
        time: 'Ahora',
      };
      state.sentMessages[threadId] = [...(state.sentMessages[threadId] ?? []), item];
      writeState(state);
      return { item } as T;
    }
  }

  if (pathname.startsWith('/verification/')) {
    requireDemoUser();
    return {
      success: true,
      status: 'approved',
      verificationUrl: null,
      attemptId: 'demo-verification',
      session: {
        id: 'demo-verification',
        verificationUrl: null,
      },
    } as T;
  }

  if (method === 'POST' && pathname.startsWith('/auth/signup/email/')) {
    return { success: true, token: 'demo-email-token' } as T;
  }

  if (method === 'POST' && pathname.startsWith('/auth/email/')) {
    return { success: true, devCode: '000000' } as T;
  }

  if (method === 'POST' && pathname.startsWith('/auth/phone/')) {
    return { success: true, devCode: '000000', alreadyVerified: true } as T;
  }

  if (method === 'POST' && pathname === '/demo/reset') {
    resetStaticDemoData();
    return { success: true } as T;
  }

  const matchedAccount = demoAuthAccounts.find((account) => path.includes(account.email));
  if (matchedAccount) {
    return { user: resolveDemoUserById(matchedAccount.demoUserId) } as T;
  }

  throw new StaticDemoApiError(404, `Static demo route is not implemented: ${method} ${path}`);
}
