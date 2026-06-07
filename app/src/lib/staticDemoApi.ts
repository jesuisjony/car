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
  defaultTripPreferences,
  resolveDemoAuthAccountByEmail,
  resolveDemoCityCoords,
  resolveDemoUserById,
  type DemoAuthAccount,
  type DemoUser,
  type LuggageCapacity,
  type TripPreferences,
} from '@car/shared';

import { queryClient } from './queryClient';
import {
  bootstrapDefaultStaticDemoSession,
  getStaticDemoSession,
  signOutStaticDemo,
} from './staticDemoAuth';
import { formatDate } from './i18n/format';
import { formatTripClockTime, getTripArrivalDate, parseTripDurationMinutes } from './tripTime';

const DEMO_STATE_STORAGE_KEY = 'car.demo.state.v1';

type DemoState = {
  profileOverrides: Record<string, Partial<DemoUser> & { preferredLanguage?: string }>;
  driverPreferences: Record<string, unknown>;
  createdTrips: DemoCreatedTrip[];
  busBookings: unknown[];
  sentMessages: Record<string, unknown[]>;
};

type DemoCreatedTrip = {
  id: string;
  driverId: string;
  driverName: string;
  driverInitials: string;
  driverRating: number;
  vehicle: DemoUser['vehicle'];
  originCity: string;
  destinationCity: string;
  departureAt: string;
  availableSeats: number;
  seatPriceArsCents: number;
  luggageCapacity: LuggageCapacity;
  tripPreferences: TripPreferences;
};

type DemoDriverTrip = (typeof demoDriverUpcoming)[number] & {
  pendingRequests?: {
    id: string;
    userId: string;
    passengerName: string;
    passengerInitials: string;
    seatsReserved: number;
    requestedAt: string;
  }[];
};

const emptyRatingSummary = {
  overall: {
    averageScore: 0,
    ratingsCount: 0,
    commentsCount: 0,
  },
  byRole: [],
};

const defaultDemoLuggageCapacity = {
  small: 0,
  medium: 1,
  large: 0,
} satisfies LuggageCapacity;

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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readString(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim().length > 0 ? value : fallback;
}

function readNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function readLuggageCapacity(value: unknown): LuggageCapacity {
  if (!isRecord(value)) {
    return defaultDemoLuggageCapacity;
  }

  return {
    small: Math.max(0, Math.trunc(readNumber(value.small, defaultDemoLuggageCapacity.small))),
    medium: Math.max(0, Math.trunc(readNumber(value.medium, defaultDemoLuggageCapacity.medium))),
    large: Math.max(0, Math.trunc(readNumber(value.large, defaultDemoLuggageCapacity.large))),
  };
}

function readTripPreferences(value: unknown): TripPreferences {
  if (!isRecord(value)) {
    return defaultTripPreferences;
  }

  return {
    smoking: typeof value.smoking === 'boolean' ? value.smoking : defaultTripPreferences.smoking,
    children:
      typeof value.children === 'boolean' ? value.children : defaultTripPreferences.children,
    pets: typeof value.pets === 'boolean' ? value.pets : defaultTripPreferences.pets,
  };
}

function readDemoCreatedTrips(value: unknown): DemoCreatedTrip[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((item, index): DemoCreatedTrip[] => {
    if (!isRecord(item)) {
      return [];
    }

    return [
      {
        id: readString(item.id, `demo-created-trip-${index + 1}`),
        driverId: readString(item.driverId, 'user-manuel'),
        driverName: readString(item.driverName, 'Manuel Belgrano'),
        driverInitials: readString(item.driverInitials, 'MB'),
        driverRating: readNumber(item.driverRating, 4.8),
        vehicle: isRecord(item.vehicle) ? (item.vehicle as DemoUser['vehicle']) : undefined,
        originCity: readString(item.originCity, 'Buenos Aires'),
        destinationCity: readString(item.destinationCity, 'Pinamar'),
        departureAt: readString(item.departureAt, new Date().toISOString()),
        availableSeats: Math.max(1, Math.trunc(readNumber(item.availableSeats, 2))),
        seatPriceArsCents: Math.max(1, Math.trunc(readNumber(item.seatPriceArsCents, 4500000))),
        luggageCapacity: readLuggageCapacity(item.luggageCapacity),
        tripPreferences: readTripPreferences(item.tripPreferences),
      },
    ];
  });
}

function readState(): DemoState {
  const rawValue = getStorage()?.getItem(DEMO_STATE_STORAGE_KEY);

  if (!rawValue) {
    return createInitialState();
  }

  try {
    const parsed = JSON.parse(rawValue) as Partial<DemoState>;

    return {
      ...createInitialState(),
      ...parsed,
      createdTrips: readDemoCreatedTrips(parsed.createdTrips),
    };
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
  const session = getStaticDemoSession() ?? bootstrapDefaultStaticDemoSession();

  if (!session) {
    throw new StaticDemoApiError(401, 'Unauthorized');
  }

  return {
    id: session.user.id,
    email: session.user.email,
  };
}

function getCurrentDemoUser(): DemoUser {
  const sessionUser = requireDemoUser();
  const user = resolveDemoUserById(sessionUser.id);

  if (!user) {
    throw new StaticDemoApiError(404, 'Demo user not found');
  }

  return user;
}

function getCurrentDemoAccount(): DemoAuthAccount | null {
  return resolveDemoAuthAccountByEmail(requireDemoUser().email);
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

  try {
    return JSON.parse(init.body) as unknown;
  } catch {
    throw new StaticDemoApiError(400, 'Invalid JSON body');
  }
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
  const user = getCurrentDemoUser();
  const account = getCurrentDemoAccount();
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
  const driverLicenseComplete =
    account?.verificationLevel === 'driver_license_verified' &&
    account.declaredHasArgentineLicense &&
    account.driverLicenseIssuerCountry === 'AR';
  const backgroundCheckComplete = account?.driverBackgroundCheckStatus === 'approved';
  const canCreateTrips = Boolean(
    hasDriverProfile && identityComplete && driverLicenseComplete && backgroundCheckComplete,
  );
  const wallet = getDemoWalletForUser(sessionUser.id);

  return {
    profile: {
      hasDriverProfile,
      canCreateTrips,
      nextAction: canCreateTrips
        ? 'none'
        : hasDriverProfile
          ? 'start_identity_verification'
          : 'create_driver_profile',
      missingRequirements: canCreateTrips
        ? []
        : identityComplete
          ? ['driver_license']
          : ['identity'],
      statusLabel: canCreateTrips
        ? 'Perfil conductor habilitado'
        : identityComplete
          ? 'Completá tu licencia'
          : 'Verificá tu identidad',
      statusDescription: canCreateTrips
        ? 'Ya podés publicar viajes en el demo.'
        : identityComplete
          ? 'Necesitás una licencia argentina aprobada para publicar viajes.'
          : 'Validá tu identidad para publicar y pedir viajes con más confianza.',
    },
    balance: canCreateTrips
      ? {
          isLocked: false,
          displayValue: wallet.displayValue,
          currency: 'ARS',
          amount: wallet.amount,
          subtitle: 'Disponible para retirar',
        }
      : {
          isLocked: true,
          displayValue: 'ARS ****',
          currency: 'ARS',
          amount: null,
          subtitle: 'Completá la verificación para habilitar balance.',
        },
    stats: canCreateTrips ? getDemoDriverStatsForUser(sessionUser.id) : null,
    trips: {
      upcoming: canCreateTrips ? getDemoDriverUpcomingTrips() : [],
      completed: canCreateTrips ? getDemoDriverCompletedTrips() : [],
    },
    externalReputationImport: {
      enabled: true,
      providerLabel: 'Carpoolear',
      providers: [],
    },
  };
}

function getDemoWalletForUser(userId: string): { amount: number; displayValue: string } {
  const variants: Record<string, { amount: number; displayValue: string }> = {
    'user-manuel': { amount: 272000, displayValue: 'ARS 272.000' },
    'user-valentina': { amount: 418500, displayValue: 'ARS 418.500' },
    'user-tomas': { amount: 96500, displayValue: 'ARS 96.500' },
    'user-julian': { amount: 351200, displayValue: 'ARS 351.200' },
    'user-cecilia': { amount: 84200, displayValue: 'ARS 84.200' },
    'user-superadmin': { amount: 0, displayValue: 'ARS 0' },
    'user-moderator': { amount: 0, displayValue: 'ARS 0' },
  };

  return variants[userId] ?? { amount: 0, displayValue: 'ARS 0' };
}

function getDemoDriverStatsForUser(userId: string): typeof demoDriverStats {
  const variants: Record<string, typeof demoDriverStats> = {
    'user-manuel': demoDriverStats,
    'user-valentina': {
      weeklyEarnings: 418500,
      weeklyChangePercent: 31,
      weeklyTrips: 8,
      co2SavedKg: 52.4,
    },
    'user-tomas': {
      weeklyEarnings: 96500,
      weeklyChangePercent: 12,
      weeklyTrips: 5,
      co2SavedKg: 18.9,
    },
    'user-julian': {
      weeklyEarnings: 351200,
      weeklyChangePercent: 19,
      weeklyTrips: 7,
      co2SavedKg: 44.1,
    },
    'user-cecilia': {
      weeklyEarnings: 84200,
      weeklyChangePercent: 7,
      weeklyTrips: 3,
      co2SavedKg: 16.2,
    },
  };

  return variants[userId] ?? demoDriverStats;
}

function withPendingCeciliaRequest(trip: DemoDriverTrip): DemoDriverTrip {
  if (trip.id !== 'trip-101') {
    return trip;
  }

  return {
    ...trip,
    pendingRequests: [
      {
        id: 'request-trip-101-cecilia',
        userId: 'user-cecilia',
        passengerName: 'Cecilia Greirson',
        passengerInitials: 'CG',
        seatsReserved: 1,
        requestedAt: new Date().toISOString(),
      },
    ],
  };
}

function createDriverTrip(
  trip: DemoDriverTrip | undefined,
  overrides: Partial<DemoDriverTrip>,
): DemoDriverTrip {
  const baseTrip = trip ?? demoDriverUpcoming[0];

  if (!baseTrip) {
    throw new StaticDemoApiError(500, 'Static demo driver trip seed is missing');
  }

  return { ...baseTrip, ...overrides } as DemoDriverTrip;
}

function getSeedDriverTripsForUser(userId: string): DemoDriverTrip[] {
  if (userId === 'user-valentina') {
    return [
      createDriverTrip(demoDriverUpcoming[0], {
        id: 'trip-costa-101',
        origin: 'Caballito',
        destination: 'Mar del Plata',
        departureTime: '07:15',
        arrivalTime: '12:35',
        duration: '5h 20m',
        price: 52000,
        availableSeats: 2,
        bookedSeats: 2,
        pendingRequestCount: 0,
        totalAmount: 104000,
        conditions: ['Baul amplio', 'Parada en Dolores'],
      }),
      createDriverTrip(demoDriverUpcoming[1], {
        id: 'trip-costa-102',
        origin: 'Retiro',
        destination: 'Pinamar',
        departureTime: '17:45',
        arrivalTime: '22:30',
        price: 48000,
        availableSeats: 1,
        bookedSeats: 3,
        totalAmount: 144000,
      }),
    ];
  }

  if (userId === 'user-tomas') {
    return [
      createDriverTrip(demoDriverUpcoming[0], {
        id: 'trip-metro-101',
        origin: 'Villa Crespo',
        destination: 'La Plata',
        departureTime: '08:40',
        arrivalTime: '09:50',
        duration: '1h 10m',
        price: 14500,
        availableSeats: 3,
        bookedSeats: 1,
        pendingRequestCount: 0,
        totalAmount: 14500,
        conditions: ['Equipaje grande', 'No fumar'],
      }),
      createDriverTrip(demoDriverUpcoming[2], {
        id: 'trip-metro-102',
        origin: 'Palermo',
        destination: 'Pilar',
        departureTime: '18:20',
        arrivalTime: '19:25',
        duration: '1h 5m',
        price: 19000,
        availableSeats: 2,
        totalAmount: 38000,
      }),
    ];
  }

  if (userId === 'user-julian') {
    return [
      createDriverTrip(demoDriverUpcoming[2], {
        id: 'trip-litoral-101',
        origin: 'Nuñez',
        destination: 'Rosario',
        departureTime: '06:10',
        arrivalTime: '10:00',
        duration: '3h 50m',
        price: 52000,
        availableSeats: 2,
        bookedSeats: 2,
        pendingRequestCount: 0,
        totalAmount: 104000,
        conditions: ['Parada corta en San Pedro'],
      }),
      createDriverTrip(demoDriverUpcoming[1], {
        id: 'trip-litoral-102',
        origin: 'Retiro',
        destination: 'Santa Fe',
        departureTime: '14:30',
        arrivalTime: '19:50',
        duration: '5h 20m',
        price: 69000,
        availableSeats: 1,
        totalAmount: 207000,
      }),
    ];
  }

  if (userId === 'user-cecilia') {
    return [
      createDriverTrip(demoDriverUpcoming[0], {
        id: 'trip-cecilia-101',
        origin: 'Pilar',
        destination: 'Buenos Aires',
        departureTime: '18:15',
        arrivalTime: '19:20',
        duration: '1h 5m',
        price: 18000,
        availableSeats: 2,
        bookedSeats: 1,
        pendingRequestCount: 0,
        totalAmount: 18000,
        conditions: ['Aire acondicionado'],
      }),
    ];
  }

  return demoDriverUpcoming.map(withPendingCeciliaRequest);
}

function getDemoDriverUpcomingTrips(): DemoDriverTrip[] {
  const user = getCurrentDemoUser();
  const state = readState();
  const createdTrips = state.createdTrips
    .filter((trip) => trip.driverId === user.id)
    .map((trip) => {
      const duration = getDemoTripDurationFallback(trip.destinationCity);

      return createDriverTrip(demoDriverUpcoming[0], {
        id: trip.id,
        origin: trip.originCity,
        destination: trip.destinationCity,
        date: formatDemoTripDateLabel(trip.departureAt),
        departureTime: formatTripClockTime(trip.departureAt),
        arrivalTime: getDemoTripArrivalTime(trip.departureAt, duration),
        duration,
        price: Math.round(trip.seatPriceArsCents / 100),
        availableSeats: trip.availableSeats,
        bookedSeats: 0,
        pendingRequestCount: 0,
        totalAmount: 0,
        conditions: ['Publicado en esta demo'],
      });
    });

  return [...createdTrips, ...getSeedDriverTripsForUser(user.id)];
}

function getDemoDriverCompletedTrips() {
  const user = getCurrentDemoUser();

  if (user.id === 'user-valentina') {
    return demoDriverCompleted.map((trip, index) => ({
      ...trip,
      id: `completed-costa-${index + 1}`,
      origin: index === 1 ? 'Retiro' : 'Palermo',
      destination: index === 1 ? 'Mar del Plata' : 'Pinamar',
      price: index === 1 ? 52000 : trip.price,
    }));
  }

  if (user.id === 'user-tomas') {
    return demoDriverCompleted.slice(0, 2).map((trip, index) => ({
      ...trip,
      id: `completed-metro-${index + 1}`,
      origin: index === 0 ? 'Villa Crespo' : 'Belgrano',
      destination: index === 0 ? 'La Plata' : 'Pilar',
      duration: index === 0 ? '1h 10m' : '1h 5m',
      price: index === 0 ? 15000 : 18500,
    }));
  }

  if (user.id === 'user-julian') {
    return demoDriverCompleted.map((trip, index) => ({
      ...trip,
      id: `completed-litoral-${index + 1}`,
      origin: index === 0 ? 'Nuñez' : 'Retiro',
      destination: index === 0 ? 'Rosario' : 'Santa Fe',
      duration: index === 0 ? '3h 50m' : '5h 20m',
      price: index === 0 ? 52000 : 69000,
    }));
  }

  if (user.id === 'user-cecilia') {
    return demoDriverCompleted.slice(0, 1).map((trip) => ({
      ...trip,
      id: 'completed-cecilia-1',
      origin: 'Pilar',
      destination: 'Buenos Aires',
      price: 18000,
    }));
  }

  return demoDriverCompleted;
}

function getDemoTripDurationFallback(destinationCity: string): string {
  const normalizedDestination = normalize(destinationCity);

  if (normalizedDestination.includes('la plata')) {
    return '1h 10m';
  }

  if (normalizedDestination.includes('pinamar')) {
    return '4h 45m';
  }

  if (normalizedDestination.includes('mar de ajo')) {
    return '4h 30m';
  }

  if (normalizedDestination.includes('santa fe')) {
    return '5h 20m';
  }

  return '1h 10m';
}

function readDepartureAt(value: unknown): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return new Date().toISOString();
  }

  const departure = new Date(value);
  return Number.isNaN(departure.getTime()) ? new Date().toISOString() : value;
}

function getDemoTripArrivalTime(departureAt: string, duration: string): string {
  const durationMinutes = parseTripDurationMinutes(duration);
  const arrivalDate = durationMinutes ? getTripArrivalDate(departureAt, durationMinutes) : null;

  return arrivalDate ? formatTripClockTime(arrivalDate) : '--:--';
}

function formatDemoTripDateLabel(departureAt: string): string {
  const departure = new Date(departureAt);

  if (Number.isNaN(departure.getTime())) {
    return formatDate(new Date(), { day: '2-digit', month: 'short' });
  }

  return formatDate(departure, { day: '2-digit', month: 'short' });
}

function getTripItems() {
  const currentUser = getCurrentDemoUser();
  const state = readState();
  const createdTripItems = state.createdTrips.map((trip) => ({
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
    duration: getDemoTripDurationFallback(trip.destinationCity),
    luggageCapacity: trip.luggageCapacity,
    tripPreferences: trip.tripPreferences,
    originCoords: resolveDemoCityCoords(trip.originCity),
    destinationCoords: resolveDemoCityCoords(trip.destinationCity),
    routeCoordinates: undefined,
  }));

  return [...createdTripItems, ...demoTrips]
    .filter((trip) => trip.driverId !== currentUser.id)
    .map((trip) => ({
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
      duration: trip.duration ?? getDemoTripDurationFallback(trip.destinationCity),
      luggageCapacity: trip.luggageCapacity,
      tripPreferences: trip.tripPreferences,
      originCoords: trip.originCoords,
      destinationCoords: trip.destinationCoords,
      routeCoordinates: trip.routeCoordinates,
    }));
}

function getPassengerUpcomingTrips() {
  const user = getCurrentDemoUser();
  const idsByUser: Record<string, string[]> = {
    'user-cecilia': ['trip-201', 'trip-202', 'trip-204'],
    'user-marcos': ['trip-203'],
    'user-manuel': ['trip-205'],
    'user-lucia': ['trip-201'],
    'user-valentina': ['trip-203'],
    'user-tomas': ['trip-204'],
    'user-julian': ['trip-202'],
  };
  const ids = idsByUser[user.id] ?? [];

  return demoUpcomingTrips.filter((trip) => ids.includes(trip.id));
}

function getPassengerHistoryTrips() {
  const user = getCurrentDemoUser();
  const idsByUser: Record<string, string[]> = {
    'user-cecilia': ['trip-306', 'trip-307', 'trip-301', 'trip-303'],
    'user-marcos': ['trip-302'],
    'user-manuel': ['trip-301', 'trip-305'],
    'user-lucia': ['trip-302'],
    'user-valentina': ['trip-304'],
    'user-tomas': ['trip-303'],
    'user-julian': ['trip-306', 'trip-307'],
  };
  const ids = idsByUser[user.id] ?? [];

  return demoHistoryTrips.filter((trip) => ids.includes(trip.id));
}

function getPassengerActiveTrip() {
  const user = getCurrentDemoUser();

  if (user.id === 'user-cecilia') {
    return demoActiveTrip;
  }

  if (user.id === 'user-marcos') {
    return {
      ...demoActiveTrip,
      id: 'trip-active-marcos',
      origin: 'Rosario',
      destination: 'Santa Fe',
      duration: '1h 55m',
      price: 22000,
      driverId: 'user-julian',
      driverName: 'Julián Ríos',
      driverInitials: 'JR',
      driverRating: 4.7,
    };
  }

  return null;
}

function getPersonaWallet() {
  const user = getCurrentDemoUser();
  const wallet = getDemoWalletForUser(user.id);

  return {
    ...demoWallet,
    balance: wallet.amount,
    transactions: demoWallet.transactions.map((transaction, index) => ({
      ...transaction,
      id: `${transaction.id}-${user.id}`,
      amount: index === 0 ? Math.min(wallet.amount, transaction.amount) : transaction.amount,
    })),
  };
}

function getPersonaThreads() {
  const user = getCurrentDemoUser();

  if (user.id === 'user-marcos') {
    return demoThreads.filter((thread) => thread.participantId === 'user-lucia');
  }

  if (user.id === 'user-manuel') {
    return demoThreads.filter((thread) => thread.participantId === 'user-cecilia');
  }

  if (user.id === 'user-valentina') {
    return demoThreads.filter((thread) => thread.participantId === 'user-manuel');
  }

  if (user.id === 'user-tomas') {
    return demoThreads.filter((thread) => thread.participantId === 'user-cecilia');
  }

  if (user.id === 'user-julian') {
    return demoThreads.filter((thread) => thread.participantId === 'user-marcos');
  }

  if (user.id === 'user-superadmin' || user.id === 'user-moderator') {
    return [];
  }

  return demoThreads;
}

function getTripDetail(tripId: string) {
  const activeTrip = getPassengerActiveTrip();
  const bookedTrip = [
    ...getPassengerUpcomingTrips(),
    ...getPassengerHistoryTrips(),
    ...(activeTrip ? [activeTrip] : []),
    ...getDemoDriverUpcomingTrips(),
    ...getDemoDriverCompletedTrips(),
  ].find((item) => item.id === tripId);

  if (bookedTrip) {
    return {
      ...bookedTrip,
      seats:
        'seats' in bookedTrip && typeof bookedTrip.seats === 'number'
          ? bookedTrip.seats
          : bookedTrip.availableSeats,
      availableSeats:
        'availableSeats' in bookedTrip && typeof bookedTrip.availableSeats === 'number'
          ? bookedTrip.availableSeats
          : 0,
      driverTripCount: 24,
      driverLocation: bookedTrip.origin,
      baggage:
        bookedTrip.conditions.find((condition) => normalize(condition).includes('equipaje')) ??
        'Equipaje confirmado',
      meetingPoint: 'Av. Santa Fe 3253, puerta del café',
    };
  }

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
    const items = getPassengerUpcomingTrips();
    return { items, total: items.length } as T;
  }

  if (method === 'GET' && pathname === '/trips/history') {
    const items = getPassengerHistoryTrips();
    return { items, total: items.length } as T;
  }

  if (method === 'GET' && pathname === '/trips/active') {
    return { trip: getPassengerActiveTrip() } as T;
  }

  if (method === 'GET' && pathname.startsWith('/trips/')) {
    const tripId = pathname.split('/')[2];
    return { trip: getTripDetail(tripId ?? '') } as T;
  }

  if (method === 'POST' && (pathname === '/trips/offers' || pathname === '/trips')) {
    const user = getCurrentDemoUser();
    const state = readState();
    const createdTrip: DemoCreatedTrip = {
      id: `demo-created-trip-${state.createdTrips.length + 1}`,
      driverId: user.id,
      driverName: user.name,
      driverInitials: user.initials,
      driverRating: user.rating,
      vehicle: user.vehicle,
      originCity: (body as { originCity?: string }).originCity ?? 'Buenos Aires',
      destinationCity: (body as { destinationCity?: string }).destinationCity ?? 'Pinamar',
      departureAt: readDepartureAt((body as { departureAt?: unknown }).departureAt),
      availableSeats: (body as { availableSeats?: number }).availableSeats ?? 3,
      seatPriceArsCents: (body as { seatPriceArsCents?: number }).seatPriceArsCents ?? 4500000,
      luggageCapacity: readLuggageCapacity((body as { luggageCapacity?: unknown }).luggageCapacity),
      tripPreferences: readTripPreferences((body as { tripPreferences?: unknown }).tripPreferences),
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
    const user = getCurrentDemoUser();
    return { stats: getDemoDriverStatsForUser(user.id) } as T;
  }

  if (method === 'GET' && pathname === '/driver/upcoming') {
    const items = getDemoDriverUpcomingTrips();
    return { items, total: items.length } as T;
  }

  if (method === 'GET' && pathname === '/driver/completed') {
    const items = getDemoDriverCompletedTrips();
    return { items, total: items.length } as T;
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
    return { wallet: getPersonaWallet() } as T;
  }

  if (method === 'GET' && pathname === '/payments/methods') {
    return { items: demoPaymentMethods, total: demoPaymentMethods.length } as T;
  }

  if (method === 'GET' && pathname === '/chat/threads') {
    const items = getPersonaThreads();
    return { items, total: items.length } as T;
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
