// ─────────────────────────────────────────────────────────────
// Demo / test data for all API modules
// This file is the single source of truth for mock responses.
// When real DB queries replace these, only the route handlers change.
// ─────────────────────────────────────────────────────────────

import type { BusTripDetail, BusTripSummary, LatLng, LuggageCapacity } from '@car/shared';

type DemoUser = {
  id: string;
  name: string;
  email: string;
  phone: string;
  initials: string;
  location: string;
  rating: number;
  tripCount: number;
  bio: string;
  role: 'driver' | 'passenger' | 'both';
  vehicle?: {
    brand: string;
    model: string;
    year: number;
  };
};

export type DemoAuthAccount = {
  key: 'verified-driver' | 'driver-upgrade';
  demoUserId: string;
  email: string;
  password: string;
  emailVerified: boolean;
  phoneNumber: string;
  phoneNumberVerified: boolean;
  countryCode: 'AR';
  verificationStatus: 'phone_verified' | 'dni_verified';
  verificationLevel: 'identity_verified' | 'driver_license_verified';
  declaredHasArgentineLicense: boolean;
  driverLicenseIssuerCountry: 'AR' | null;
};

// ─── Users ──────────────────────────────────────────────────

export const demoUsers: DemoUser[] = [
  {
    id: 'user-cecilia',
    name: 'Cecilia Greirson',
    email: 'cecilia@example.com',
    phone: '+54 11 1234 5678',
    initials: 'CG',
    location: 'Palermo, Buenos Aires',
    rating: 4.9,
    tripCount: 27,
    bio: 'Viajo seguido hacia Retiro y Aeroparque. Coordino el punto de encuentro por mensaje antes de salir.',
    role: 'both',
    vehicle: { brand: 'Toyota', model: 'Corolla', year: 2019 },
  },
  {
    id: 'user-manuel',
    name: 'Manuel Belgrano',
    email: 'manuel@example.com',
    phone: '+54 11 8765 4321',
    initials: 'MB',
    location: 'Retiro, Buenos Aires',
    rating: 4.7,
    tripCount: 43,
    bio: 'Conductor responsable con más de 5 años de experiencia en viajes de larga distancia.',
    role: 'driver',
    vehicle: { brand: 'Volkswagen', model: 'Amarok', year: 2021 },
  },
  {
    id: 'user-lucia',
    name: 'Lucía Herrera',
    email: 'lucia@example.com',
    phone: '+54 11 5555 9999',
    initials: 'LH',
    location: 'La Plata, Buenos Aires',
    rating: 4.8,
    tripCount: 15,
    bio: 'Estudiante de medicina. Viajo seguido a Córdoba y Rosario.',
    role: 'driver',
    vehicle: { brand: 'Fiat', model: 'Cronos', year: 2020 },
  },
  {
    id: 'user-marcos',
    name: 'Marcos Díaz',
    email: 'marcos@example.com',
    phone: '+54 11 7777 3333',
    initials: 'MD',
    location: 'Rosario, Santa Fe',
    rating: 4.6,
    tripCount: 8,
    bio: 'Viajo seguido a la costa. Siempre puntual y con buena onda.',
    role: 'passenger',
  },
];

export const demoVerifications = new Map([
  [
    'user-cecilia',
    [
      { label: 'Identidad validada', done: true },
      { label: 'Teléfono verificado', done: true },
      { label: 'Licencia de conducir', done: true },
      { label: 'Vehículo verificado', done: false },
      { label: 'Antecedentes penales', done: false },
    ],
  ],
  [
    'user-manuel',
    [
      { label: 'Identidad validada', done: true },
      { label: 'Teléfono verificado', done: true },
      { label: 'Licencia de conducir', done: true },
      { label: 'Vehículo verificado', done: true },
      { label: 'Antecedentes penales', done: true },
    ],
  ],
  [
    'user-lucia',
    [
      { label: 'Identidad validada', done: true },
      { label: 'Teléfono verificado', done: true },
      { label: 'Licencia de conducir', done: false },
      { label: 'Vehículo verificado', done: false },
      { label: 'Antecedentes penales', done: false },
    ],
  ],
]);

const demoUsersById = new Map(demoUsers.map((user) => [user.id, user]));
const demoUsersByEmail = new Map(demoUsers.map((user) => [user.email.toLowerCase(), user]));

export const demoAuthAccounts: DemoAuthAccount[] = [
  {
    key: 'verified-driver',
    demoUserId: 'user-manuel',
    email: 'driver.verified@demo.car.test',
    password: 'DemoDriver2026!',
    emailVerified: true,
    phoneNumber: '+541187654321',
    phoneNumberVerified: true,
    countryCode: 'AR',
    verificationStatus: 'dni_verified',
    verificationLevel: 'driver_license_verified',
    declaredHasArgentineLicense: true,
    driverLicenseIssuerCountry: 'AR',
  },
  {
    key: 'driver-upgrade',
    demoUserId: 'user-lucia',
    email: 'driver.upgrade@demo.car.test',
    password: 'DemoUpgrade2026!',
    emailVerified: true,
    phoneNumber: '+541155559999',
    phoneNumberVerified: true,
    countryCode: 'AR',
    verificationStatus: 'dni_verified',
    verificationLevel: 'identity_verified',
    declaredHasArgentineLicense: false,
    driverLicenseIssuerCountry: null,
  },
];

export function resolveDemoUserById(userId: string): DemoUser | null {
  return demoUsersById.get(userId) ?? null;
}

export function resolveDemoUserByEmail(email: string): DemoUser | null {
  return demoUsersByEmail.get(email.trim().toLowerCase()) ?? null;
}

export function resolveDemoAuthAccountByEmail(email: string): DemoAuthAccount | null {
  const normalizedEmail = email.trim().toLowerCase();

  return (
    demoAuthAccounts.find((account) => account.email.toLowerCase() === normalizedEmail) ?? null
  );
}

export const demoDriverPreferences = new Map([
  [
    'user-cecilia',
    {
      defaultLuggageCapacity: {
        small: 2,
        medium: 1,
        large: 1,
      },
      updatedAt: '2026-05-18T12:00:00.000Z',
    },
  ],
  [
    'user-manuel',
    {
      defaultLuggageCapacity: {
        small: 2,
        medium: 2,
        large: 2,
      },
      updatedAt: '2026-05-18T12:00:00.000Z',
    },
  ],
  [
    'user-lucia',
    {
      defaultLuggageCapacity: {
        small: 1,
        medium: 1,
        large: 0,
      },
      updatedAt: '2026-05-18T12:00:00.000Z',
    },
  ],
]);

// ─── Rides (search results / published trips) ───────────────

type DemoRide = {
  id: string;
  originCity: string;
  destinationCity: string;
  departureAt: string;
  seatPriceArsCents: number;
  driverId?: string;
  driverName?: string;
  driverInitials?: string;
  driverRating?: number;
  availableSeats: number;
  luggageCapacity: LuggageCapacity;
  originCoords: LatLng;
  destinationCoords: LatLng;
  routeCoordinates: LatLng[];
};

export type DemoCitySearchItem = {
  id: string;
  name: string;
  admin1Name: string | null;
  countryCode: string;
  population: number | null;
  latitude: number;
  longitude: number;
  featureCode: string;
};

const defaultDemoCityCoords: LatLng = { latitude: -34.6037, longitude: -58.3816 };

const demoCityCoords: Record<string, LatLng> = {
  'Buenos Aires': defaultDemoCityCoords,
  Aeroparque: { latitude: -34.5592, longitude: -58.4156 },
  Belgrano: { latitude: -34.5621, longitude: -58.4563 },
  'La Plata': { latitude: -34.9205, longitude: -57.9536 },
  'Mar de Ajo': { latitude: -36.7219, longitude: -56.6768 },
  Palermo: { latitude: -34.5889, longitude: -58.43 },
  Pilar: { latitude: -34.4587, longitude: -58.9142 },
  Pinamar: { latitude: -37.107, longitude: -56.8614 },
  Recoleta: { latitude: -34.5875, longitude: -58.3974 },
  Retiro: { latitude: -34.5924, longitude: -58.3742 },
  'Santa Fe': { latitude: -31.6333, longitude: -60.7 },
  'Puerto Madero': { latitude: -34.6118, longitude: -58.3636 },
  'Villa Crespo': { latitude: -34.5995, longitude: -58.4369 },
  Bariloche: { latitude: -41.1335, longitude: -71.3103 },
};

function createDemoCitySearchItem(
  name: string,
  admin1Name: string | null,
  population: number | null,
  featureCode: string = 'PPL',
): DemoCitySearchItem {
  const coords = resolveDemoCityCoords(name);

  return {
    id: `demo-city-${normalizeDemoCityId(name)}`,
    name,
    admin1Name,
    countryCode: 'AR',
    population,
    latitude: coords.latitude,
    longitude: coords.longitude,
    featureCode,
  };
}

function normalizeDemoCityId(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

export const demoCitySearchItems: DemoCitySearchItem[] = [
  createDemoCitySearchItem('Buenos Aires', 'Buenos Aires', 3075646, 'PPLA'),
  createDemoCitySearchItem('La Plata', 'Buenos Aires', 772618, 'PPLA'),
  createDemoCitySearchItem('Mar de Ajo', 'Buenos Aires', 25000, 'PPL'),
  createDemoCitySearchItem('Pilar', 'Buenos Aires', 299077, 'PPL'),
  createDemoCitySearchItem('Pinamar', 'Buenos Aires', 45000, 'PPL'),
  createDemoCitySearchItem('Santa Fe', 'Santa Fe', 391164, 'PPLA'),
  createDemoCitySearchItem('Bariloche', 'Río Negro', 108000, 'PPL'),
];

export function resolveDemoCityCoords(city: string): LatLng {
  return demoCityCoords[city] ?? defaultDemoCityCoords;
}

export function createDemoRideMapGeometry(
  originCity: string,
  destinationCity: string,
): {
  originCoords: LatLng;
  destinationCoords: LatLng;
  routeCoordinates: LatLng[];
} {
  const originCoords = resolveDemoCityCoords(originCity);
  const destinationCoords = resolveDemoCityCoords(destinationCity);

  return {
    originCoords,
    destinationCoords,
    routeCoordinates: createDemoRouteCoordinates(originCoords, destinationCoords),
  };
}

function createDemoRouteCoordinates(originCoords: LatLng, destinationCoords: LatLng): LatLng[] {
  const latitudeDelta = destinationCoords.latitude - originCoords.latitude;
  const longitudeDelta = destinationCoords.longitude - originCoords.longitude;
  const curveLatitudeOffset = Math.max(Math.abs(latitudeDelta), 0.08) * 0.12;
  const curveLongitudeOffset = Math.max(Math.abs(longitudeDelta), 0.08) * 0.12;

  return [
    originCoords,
    {
      latitude: originCoords.latitude + latitudeDelta * 0.28 + curveLongitudeOffset,
      longitude: originCoords.longitude + longitudeDelta * 0.22 - curveLatitudeOffset,
    },
    {
      latitude: originCoords.latitude + latitudeDelta * 0.64 - curveLongitudeOffset * 0.7,
      longitude: originCoords.longitude + longitudeDelta * 0.7 + curveLatitudeOffset * 0.9,
    },
    destinationCoords,
  ];
}

const compactLuggageCapacity: LuggageCapacity = {
  small: 1,
  medium: 1,
  large: 0,
};

const standardLuggageCapacity: LuggageCapacity = {
  small: 2,
  medium: 1,
  large: 1,
};

const trunkFriendlyLuggageCapacity: LuggageCapacity = {
  small: 2,
  medium: 2,
  large: 2,
};

const buenosAiresLaPlataRideSeatPricesArsCents = {
  'ride-1': 1_250_000,
  'ride-2': 1_400_000,
  'ride-3': 1_650_000,
  'ride-6': 1_800_000,
} as const;

export const demoRides: DemoRide[] = [
  {
    id: 'ride-1',
    originCity: 'Buenos Aires',
    destinationCity: 'La Plata',
    departureAt: new Date().toISOString(),
    seatPriceArsCents: buenosAiresLaPlataRideSeatPricesArsCents['ride-1'],
    driverId: 'user-cecilia',
    driverName: 'Cecilia Greirson',
    driverInitials: 'CG',
    driverRating: 4.9,
    availableSeats: 1,
    luggageCapacity: standardLuggageCapacity,
    ...createDemoRideMapGeometry('Buenos Aires', 'La Plata'),
  },
  {
    id: 'ride-2',
    originCity: 'Buenos Aires',
    destinationCity: 'La Plata',
    departureAt: new Date(Date.now() + 3600000).toISOString(),
    seatPriceArsCents: buenosAiresLaPlataRideSeatPricesArsCents['ride-2'],
    driverId: 'user-manuel',
    driverName: 'Manuel Belgrano',
    driverInitials: 'MB',
    driverRating: 4.7,
    availableSeats: 2,
    luggageCapacity: trunkFriendlyLuggageCapacity,
    ...createDemoRideMapGeometry('Buenos Aires', 'La Plata'),
  },
  {
    id: 'ride-3',
    originCity: 'Buenos Aires',
    destinationCity: 'La Plata',
    departureAt: new Date(Date.now() + 7200000).toISOString(),
    seatPriceArsCents: buenosAiresLaPlataRideSeatPricesArsCents['ride-3'],
    driverId: 'user-lucia',
    driverName: 'Lucía Herrera',
    driverInitials: 'LH',
    driverRating: 4.8,
    availableSeats: 1,
    luggageCapacity: compactLuggageCapacity,
    ...createDemoRideMapGeometry('Buenos Aires', 'La Plata'),
  },
  {
    id: 'ride-4',
    originCity: 'Buenos Aires',
    destinationCity: 'Santa Fe',
    departureAt: new Date(Date.now() + 12 * 3600000).toISOString(),
    seatPriceArsCents: 6800000,
    driverId: 'user-cecilia',
    driverName: 'Cecilia Greirson',
    driverInitials: 'CG',
    driverRating: 4.9,
    availableSeats: 2,
    luggageCapacity: trunkFriendlyLuggageCapacity,
    ...createDemoRideMapGeometry('Buenos Aires', 'Santa Fe'),
  },
  {
    id: 'ride-5',
    originCity: 'Buenos Aires',
    destinationCity: 'Mar de Ajo',
    departureAt: new Date(Date.now() + 6 * 3600000).toISOString(),
    seatPriceArsCents: 3500000,
    driverId: 'user-lucia',
    driverName: 'Lucía Herrera',
    driverInitials: 'LH',
    driverRating: 4.8,
    availableSeats: 2,
    luggageCapacity: standardLuggageCapacity,
    ...createDemoRideMapGeometry('Buenos Aires', 'Mar de Ajo'),
  },
  {
    id: 'ride-6',
    originCity: 'Buenos Aires',
    destinationCity: 'La Plata',
    departureAt: new Date(Date.now() + 26 * 3600000).toISOString(),
    seatPriceArsCents: buenosAiresLaPlataRideSeatPricesArsCents['ride-6'],
    driverId: 'user-manuel',
    driverName: 'Manuel Belgrano',
    driverInitials: 'MB',
    driverRating: 4.7,
    availableSeats: 1,
    luggageCapacity: compactLuggageCapacity,
    ...createDemoRideMapGeometry('Buenos Aires', 'La Plata'),
  },
  {
    id: 'ride-7',
    originCity: 'Buenos Aires',
    destinationCity: 'Pinamar',
    departureAt: new Date(Date.now() + 14 * 3600000).toISOString(),
    seatPriceArsCents: 4550000,
    driverId: 'user-marcos',
    driverName: 'Marcos Díaz',
    driverInitials: 'MD',
    driverRating: 4.6,
    availableSeats: 2,
    luggageCapacity: trunkFriendlyLuggageCapacity,
    ...createDemoRideMapGeometry('Buenos Aires', 'Pinamar'),
  },
];

export const demoRideDetails = new Map([
  [
    'ride-1',
    {
      id: 'ride-1',
      originCity: 'Buenos Aires',
      destinationCity: 'La Plata',
      departureAt: new Date().toISOString(),
      seatPriceArsCents: buenosAiresLaPlataRideSeatPricesArsCents['ride-1'],
      driverId: 'user-cecilia',
      driverName: 'Cecilia Greirson',
      driverInitials: 'CG',
      driverRating: 4.9,
      driverTripCount: 27,
      driverLocation: 'Palermo, Buenos Aires',
      seats: 2,
      availableSeats: 1,
      luggageCapacity: standardLuggageCapacity,
      duration: '65m',
      conditions: ['Aire acondicionado', 'Mascotas pequeñas'],
      meetingPoint: 'Esquina de Av. Santa Fe y Callao',
      ...createDemoRideMapGeometry('Buenos Aires', 'La Plata'),
    },
  ],
  [
    'ride-2',
    {
      id: 'ride-2',
      originCity: 'Buenos Aires',
      destinationCity: 'La Plata',
      departureAt: new Date(Date.now() + 3600000).toISOString(),
      seatPriceArsCents: buenosAiresLaPlataRideSeatPricesArsCents['ride-2'],
      driverId: 'user-manuel',
      driverName: 'Manuel Belgrano',
      driverInitials: 'MB',
      driverRating: 4.7,
      driverTripCount: 43,
      driverLocation: 'Retiro, Buenos Aires',
      seats: 3,
      availableSeats: 2,
      luggageCapacity: trunkFriendlyLuggageCapacity,
      duration: '70m',
      conditions: ['No fumar'],
      meetingPoint: 'Estación Retiro',
      ...createDemoRideMapGeometry('Buenos Aires', 'La Plata'),
    },
  ],
  [
    'ride-3',
    {
      id: 'ride-3',
      originCity: 'Buenos Aires',
      destinationCity: 'La Plata',
      departureAt: new Date(Date.now() + 7200000).toISOString(),
      seatPriceArsCents: buenosAiresLaPlataRideSeatPricesArsCents['ride-3'],
      driverId: 'user-lucia',
      driverName: 'Lucía Herrera',
      driverInitials: 'LH',
      driverRating: 4.8,
      driverTripCount: 15,
      driverLocation: 'La Plata, Buenos Aires',
      seats: 2,
      availableSeats: 1,
      luggageCapacity: compactLuggageCapacity,
      duration: '68m',
      conditions: ['Música suave'],
      meetingPoint: 'Subte Linea D - Bulnes',
      ...createDemoRideMapGeometry('Buenos Aires', 'La Plata'),
    },
  ],
  [
    'ride-4',
    {
      id: 'ride-4',
      originCity: 'Buenos Aires',
      destinationCity: 'Santa Fe',
      departureAt: new Date(Date.now() + 12 * 3600000).toISOString(),
      seatPriceArsCents: 6800000,
      driverId: 'user-cecilia',
      driverName: 'Cecilia Greirson',
      driverInitials: 'CG',
      driverRating: 4.9,
      driverTripCount: 27,
      driverLocation: 'Palermo, Buenos Aires',
      seats: 4,
      availableSeats: 2,
      luggageCapacity: trunkFriendlyLuggageCapacity,
      duration: '5h 20m',
      conditions: ['Aire acondicionado', 'No fumar'],
      meetingPoint: 'Av. del Libertador y Cerrito',
      ...createDemoRideMapGeometry('Buenos Aires', 'Santa Fe'),
    },
  ],
  [
    'ride-5',
    {
      id: 'ride-5',
      originCity: 'Buenos Aires',
      destinationCity: 'Mar de Ajo',
      departureAt: new Date(Date.now() + 6 * 3600000).toISOString(),
      seatPriceArsCents: 3500000,
      driverId: 'user-lucia',
      driverName: 'Lucía Herrera',
      driverInitials: 'LH',
      driverRating: 4.8,
      driverTripCount: 15,
      driverLocation: 'La Plata, Buenos Aires',
      seats: 3,
      availableSeats: 2,
      luggageCapacity: standardLuggageCapacity,
      duration: '4h 30m',
      conditions: ['Musica suave', 'Una valija grande'],
      meetingPoint: 'Autopista Buenos Aires - La Plata peaje Dock Sud',
      ...createDemoRideMapGeometry('Buenos Aires', 'Mar de Ajo'),
    },
  ],
  [
    'ride-6',
    {
      id: 'ride-6',
      originCity: 'Buenos Aires',
      destinationCity: 'La Plata',
      departureAt: new Date(Date.now() + 26 * 3600000).toISOString(),
      seatPriceArsCents: buenosAiresLaPlataRideSeatPricesArsCents['ride-6'],
      driverId: 'user-manuel',
      driverName: 'Manuel Belgrano',
      driverInitials: 'MB',
      driverRating: 4.7,
      driverTripCount: 43,
      driverLocation: 'Retiro, Buenos Aires',
      seats: 2,
      availableSeats: 1,
      luggageCapacity: compactLuggageCapacity,
      duration: '1h 5m',
      conditions: ['No fumar'],
      meetingPoint: 'Avenida 9 de Julio y San Juan',
      ...createDemoRideMapGeometry('Buenos Aires', 'La Plata'),
    },
  ],
  [
    'ride-7',
    {
      id: 'ride-7',
      originCity: 'Buenos Aires',
      destinationCity: 'Pinamar',
      departureAt: new Date(Date.now() + 14 * 3600000).toISOString(),
      seatPriceArsCents: 4550000,
      driverId: 'user-marcos',
      driverName: 'Marcos Díaz',
      driverInitials: 'MD',
      driverRating: 4.6,
      driverTripCount: 8,
      driverLocation: 'Rosario, Santa Fe',
      seats: 4,
      availableSeats: 2,
      luggageCapacity: trunkFriendlyLuggageCapacity,
      duration: '4h 45m',
      conditions: ['No fumar', 'Parada corta en Chascomús'],
      meetingPoint: 'Puente Pueyrredón, autopista',
      ...createDemoRideMapGeometry('Buenos Aires', 'Pinamar'),
    },
  ],
]);

// ─── Bus trips (ticketing demo inventory) ───────────────────

const retiroMarDeAjoDeparture = new Date(Date.now() + 3 * 3600000);
const retiroMarDeAjoArrival = new Date(retiroMarDeAjoDeparture.getTime() + 5 * 3600000);
const retiroPinamarDeparture = new Date(Date.now() + 8 * 3600000);
const retiroPinamarArrival = new Date(retiroPinamarDeparture.getTime() + 4.75 * 3600000);
const retiroBarilocheDeparture = new Date(Date.now() + 30 * 3600000);
const retiroBarilocheArrival = new Date(retiroBarilocheDeparture.getTime() + 22 * 3600000);

function createBusSeats(input: {
  semiCamaId: string;
  camaId: string;
  suiteId?: string;
  unavailable: string[];
  deckCount?: number;
}): BusTripDetail['seats'] {
  const unavailableSeats = new Set(input.unavailable);
  const deckCount = input.deckCount === 1 ? 1 : 2;
  const seatsPerDeck = deckCount === 2 ? [12, 44] : [44];
  let nextSeatNumber = 1;

  return seatsPerDeck.flatMap((seatCount, deckIndex) =>
    Array.from({ length: seatCount }, () => {
      const numericSeat = nextSeatNumber;
      const number = String(nextSeatNumber).padStart(2, '0');
      const deck = deckIndex + 1;
      nextSeatNumber += 1;

      const seatTypeId =
        input.suiteId && numericSeat <= 4
          ? input.suiteId
          : numericSeat <= 24
            ? input.camaId
            : input.semiCamaId;

      return {
        number,
        seatTypeId,
        deck,
        available: !unavailableSeats.has(number),
      };
    }),
  );
}

export const demoBusTrips: BusTripSummary[] = [
  {
    id: 'bus-1001',
    company: {
      id: 'company-andesmar',
      name: 'Andesmar',
      legalName: 'Andesmar S.A.',
      fiscalAddress: 'Av. Antártida Argentina 1175, Retiro, CABA',
      logoText: 'AN',
    },
    originCity: 'Buenos Aires',
    destinationCity: 'Mar de Ajo',
    departureTerminal: 'Terminal Retiro, plataforma 42',
    destinationTerminal: 'Terminal Mar de Ajó, boletería 6',
    departureAt: retiroMarDeAjoDeparture.toISOString(),
    arrivalAt: retiroMarDeAjoArrival.toISOString(),
    duration: '5h 00m',
    amenities: ['ticket', 'recline', 'air', 'bathroom', 'drinks'],
    deckCount: 2,
    seatPrices: [
      {
        id: 'bus-1001-semi',
        type: 'semi-cama',
        label: 'Semi cama',
        description: 'Butaca reclinable 140 grados',
        priceArsCents: 28_500_00,
        availableSeats: 31,
        promotion: {
          label: 'Promoción',
          originalPriceArsCents: 32_000_00,
        },
      },
      {
        id: 'bus-1001-cama',
        type: 'cama',
        label: 'Cama ejecutivo',
        description: 'Butaca amplia reclinable 160 grados',
        priceArsCents: 34_900_00,
        availableSeats: 18,
      },
    ],
    terms: [
      'El pasaje es nominativo e intransferible.',
      'Presentá documento físico o digital antes de abordar.',
      'Cambios permitidos hasta 6 horas antes de la salida, sujetos a disponibilidad.',
      'El equipaje incluido es un bolso de mano y una valija en bodega.',
    ],
    hasPromotion: true,
    lowSeats: false,
  },
  {
    id: 'bus-1002',
    company: {
      id: 'company-plusmar',
      name: 'Plusmar',
      legalName: 'Transportes Automotores Plusmar S.A.',
      fiscalAddress: 'Av. Ramos Mejía 1680, Retiro, CABA',
      logoText: 'PL',
    },
    originCity: 'Buenos Aires',
    destinationCity: 'Pinamar',
    departureTerminal: 'Terminal Retiro, plataforma 28',
    destinationTerminal: 'Terminal Pinamar, dársena 3',
    departureAt: retiroPinamarDeparture.toISOString(),
    arrivalAt: retiroPinamarArrival.toISOString(),
    duration: '4h 45m',
    amenities: ['ticket', 'recline', 'air', 'bathroom'],
    deckCount: 2,
    seatPrices: [
      {
        id: 'bus-1002-semi',
        type: 'semi-cama',
        label: 'Semi cama',
        description: 'Servicio directo con aire',
        priceArsCents: 31_200_00,
        availableSeats: 31,
      },
      {
        id: 'bus-1002-cama',
        type: 'cama',
        label: 'Cama',
        description: 'Mayor inclinación y apoyo de piernas',
        priceArsCents: 39_500_00,
        availableSeats: 19,
      },
    ],
    terms: [
      'El pasaje queda confirmado al aprobarse el pago.',
      'La empresa puede solicitar DNI, pasaporte o documento extranjero vigente.',
      'Presentate 30 minutos antes de la salida.',
    ],
    hasPromotion: false,
    lowSeats: false,
  },
  {
    id: 'bus-1003',
    company: {
      id: 'company-via-bariloche',
      name: 'Via Bariloche',
      legalName: 'Via Bariloche S.R.L.',
      fiscalAddress: 'Av. Corrientes 980, CABA',
      logoText: 'VB',
    },
    originCity: 'Buenos Aires',
    destinationCity: 'Bariloche',
    departureTerminal: 'Terminal Retiro, plataforma 51',
    destinationTerminal: 'Terminal Bariloche, acceso norte',
    departureAt: retiroBarilocheDeparture.toISOString(),
    arrivalAt: retiroBarilocheArrival.toISOString(),
    duration: '22h 00m',
    amenities: ['ticket', 'recline', 'air', 'bathroom', 'drinks'],
    deckCount: 2,
    seatPrices: [
      {
        id: 'bus-1003-semi',
        type: 'semi-cama',
        label: 'Semi cama',
        description: 'Servicio nocturno estándar',
        priceArsCents: 82_000_00,
        availableSeats: 29,
      },
      {
        id: 'bus-1003-cama',
        type: 'cama',
        label: 'Cama',
        description: 'Butaca cama con manta',
        priceArsCents: 98_500_00,
        availableSeats: 16,
      },
      {
        id: 'bus-1003-suite',
        type: 'suite',
        label: 'Suite',
        description: 'Máxima reclinación y servicio abordo',
        priceArsCents: 126_000_00,
        availableSeats: 2,
        promotion: {
          label: 'Promoción',
          originalPriceArsCents: 138_000_00,
        },
      },
    ],
    terms: [
      'El pasaje incluye una valija en bodega de hasta 15 kg.',
      'Cambios y devoluciones dependen de la política vigente de la empresa.',
      'Menores de edad deben viajar con autorización correspondiente.',
    ],
    hasPromotion: true,
    lowSeats: true,
  },
];

export const demoBusTripDetails = new Map<string, BusTripDetail>(
  demoBusTrips.map((trip) => {
    const fallbackSeat = trip.seatPrices[0];

    if (!fallbackSeat) {
      throw new Error(`Demo bus trip ${trip.id} must define at least one seat price`);
    }

    const semiCama = trip.seatPrices.find((seat) => seat.type === 'semi-cama');
    const cama = trip.seatPrices.find((seat) => seat.type === 'cama');
    const suite = trip.seatPrices.find((seat) => seat.type === 'suite');

    return [
      trip.id,
      {
        ...trip,
        seats: createBusSeats({
          semiCamaId: semiCama?.id ?? fallbackSeat.id,
          camaId: cama?.id ?? fallbackSeat.id,
          suiteId: suite?.id,
          deckCount: trip.deckCount,
          unavailable:
            trip.id === 'bus-1001'
              ? ['02', '05', '06', '10', '17', '24', '31']
              : trip.id === 'bus-1002'
                ? ['01', '08', '12', '18', '19', '33']
                : ['03', '04', '07', '11', '16', '22', '26', '29', '34'],
        }),
      },
    ];
  }),
);

// ─── Trips (passenger bookings) ─────────────────────────────

export const demoUpcomingTrips = [
  {
    id: 'trip-201',
    origin: 'Buenos Aires',
    destination: 'Pinamar',
    departureTime: '08:30',
    arrivalTime: '13:15',
    duration: '4h 45m',
    price: 45500,
    currency: 'ARS',
    driverId: 'user-manuel',
    driverName: 'Manuel Belgrano',
    driverInitials: 'MB',
    driverRating: 4.7,
    seats: 4,
    availableSeats: 1,
    date: 'Sábado 24 de mayo',
    status: 'upcoming',
    conditions: ['No fumar', 'Parada corta en Chascomus'],
  },
  {
    id: 'trip-202',
    origin: 'Pilar',
    destination: 'Buenos Aires',
    departureTime: '18:15',
    arrivalTime: '19:20',
    duration: '1h 5m',
    price: 18000,
    currency: 'ARS',
    driverId: 'user-cecilia',
    driverName: 'Cecilia Greirson',
    driverInitials: 'CG',
    driverRating: 4.9,
    seats: 3,
    availableSeats: 2,
    date: 'Hoy',
    status: 'upcoming',
    conditions: ['Aire acondicionado'],
  },
  {
    id: 'trip-203',
    origin: 'Buenos Aires',
    destination: 'La Plata',
    departureTime: '07:10',
    arrivalTime: '08:20',
    duration: '1h 10m',
    price: 12500,
    currency: 'ARS',
    driverId: 'user-lucia',
    driverName: 'Lucía Herrera',
    driverInitials: 'LH',
    driverRating: 4.8,
    seats: 3,
    availableSeats: 1,
    date: 'Mañana',
    status: 'upcoming',
    conditions: ['No fumar', 'Equipaje mediano'],
  },
  {
    id: 'trip-204',
    origin: 'Buenos Aires',
    destination: 'Santa Fe',
    departureTime: '06:30',
    arrivalTime: '11:50',
    duration: '5h 20m',
    price: 68000,
    currency: 'ARS',
    driverId: 'user-cecilia',
    driverName: 'Cecilia Greirson',
    driverInitials: 'CG',
    driverRating: 4.9,
    seats: 4,
    availableSeats: 2,
    date: 'Lunes 26 de mayo',
    status: 'upcoming',
    conditions: ['Aire acondicionado', 'No fumar'],
  },
  {
    id: 'trip-205',
    origin: 'Buenos Aires',
    destination: 'Mar de Ajo',
    departureTime: '09:20',
    arrivalTime: '13:50',
    duration: '4h 30m',
    price: 35000,
    currency: 'ARS',
    driverId: 'user-lucia',
    driverName: 'Lucía Herrera',
    driverInitials: 'LH',
    driverRating: 4.8,
    seats: 3,
    availableSeats: 2,
    date: 'Hoy',
    status: 'upcoming',
    conditions: ['Musica suave'],
  },
];

export const demoHistoryTrips = [
  {
    id: 'trip-301',
    origin: 'Buenos Aires',
    destination: 'La Plata',
    departureTime: '10:10',
    arrivalTime: '11:20',
    duration: '1h 10m',
    price: 14000,
    currency: 'ARS',
    driverId: 'user-lucia',
    driverName: 'Lucía Herrera',
    driverInitials: 'LH',
    driverRating: 4.8,
    seats: 3,
    availableSeats: 0,
    date: '15 Dic 2025',
    status: 'completed',
    conditions: [],
  },
  {
    id: 'trip-302',
    origin: 'Buenos Aires',
    destination: 'Pinamar',
    departureTime: '06:00',
    arrivalTime: '10:45',
    duration: '4h 45m',
    price: 47000,
    currency: 'ARS',
    driverId: 'user-manuel',
    driverName: 'Manuel Belgrano',
    driverInitials: 'MB',
    driverRating: 4.7,
    seats: 4,
    availableSeats: 0,
    date: '10 Nov 2025',
    status: 'completed',
    conditions: [],
  },
  {
    id: 'trip-303',
    origin: 'Pilar',
    destination: 'Buenos Aires',
    departureTime: '14:00',
    arrivalTime: '15:05',
    duration: '1h 5m',
    price: 16500,
    currency: 'ARS',
    driverId: 'user-cecilia',
    driverName: 'Cecilia Greirson',
    driverInitials: 'CG',
    driverRating: 4.9,
    seats: 3,
    availableSeats: 0,
    date: '5 Oct 2025',
    status: 'cancelled',
    conditions: [],
  },
  {
    id: 'trip-304',
    origin: 'Buenos Aires',
    destination: 'Santa Fe',
    departureTime: '05:50',
    arrivalTime: '11:10',
    duration: '5h 20m',
    price: 72000,
    currency: 'ARS',
    driverId: 'user-manuel',
    driverName: 'Manuel Belgrano',
    driverInitials: 'MB',
    driverRating: 4.7,
    seats: 4,
    availableSeats: 0,
    date: '2 Sep 2025',
    status: 'completed',
    conditions: [],
  },
  {
    id: 'trip-305',
    origin: 'Buenos Aires',
    destination: 'Mar de Ajo',
    departureTime: '09:30',
    arrivalTime: '14:00',
    duration: '4h 30m',
    price: 36000,
    currency: 'ARS',
    driverId: 'user-lucia',
    driverName: 'Lucía Herrera',
    driverInitials: 'LH',
    driverRating: 4.8,
    seats: 3,
    availableSeats: 0,
    date: '18 Ago 2025',
    status: 'completed',
    conditions: [],
  },
];

export const demoActiveTrip = {
  id: 'trip-401',
  origin: 'Buenos Aires',
  destination: 'Mar de Ajo',
  departureTime: '08:30',
  arrivalTime: '13:00',
  duration: '4h 30m',
  price: 34500,
  currency: 'ARS',
  driverId: 'user-cecilia',
  driverName: 'Cecilia Greirson',
  driverInitials: 'CG',
  driverRating: 4.9,
  seats: 3,
  availableSeats: 0,
  date: 'Hoy',
  status: 'active',
  conditions: ['No fumar', 'Aire acondicionado'],
};

// ─── Driver ─────────────────────────────────────────────────

export const demoDriverStats = {
  weeklyEarnings: 182500,
  weeklyChangePercent: 24,
  weeklyTrips: 6,
  co2SavedKg: 38.7,
};

export const demoDriverUpcoming = [
  {
    id: 'trip-101',
    origin: 'Buenos Aires',
    destination: 'Pinamar',
    departureTime: '08:30',
    arrivalTime: '13:15',
    duration: '4h 45m',
    price: 45500,
    currency: 'ARS',
    seats: 4,
    availableSeats: 2,
    date: 'Sábado 24 de mayo',
    conditions: ['No fumar', 'Mascotas pequeñas'],
    status: 'upcoming',
  },
  {
    id: 'trip-102',
    origin: 'Buenos Aires',
    destination: 'Santa Fe',
    departureTime: '06:30',
    arrivalTime: '11:50',
    duration: '5h 20m',
    price: 68000,
    currency: 'ARS',
    seats: 4,
    availableSeats: 2,
    date: 'Lunes 26 de mayo',
    conditions: ['Aire acondicionado', 'No fumar'],
    status: 'upcoming',
  },
  {
    id: 'trip-103',
    origin: 'Buenos Aires',
    destination: 'Mar de Ajo',
    departureTime: '09:20',
    arrivalTime: '13:50',
    duration: '4h 30m',
    price: 35000,
    currency: 'ARS',
    seats: 3,
    availableSeats: 1,
    date: 'Miércoles 28 de mayo',
    conditions: ['Musica suave'],
    status: 'upcoming',
  },
];

export const demoDriverCompleted = [
  {
    id: 'trip-111',
    origin: 'Palermo',
    destination: 'Pinamar',
    departureTime: '07:40',
    arrivalTime: '12:25',
    duration: '4h 45m',
    price: 75000,
    currency: 'ARS',
    seats: 4,
    availableSeats: 0,
    date: 'Lunes 18 de mayo',
    conditions: ['No fumar', 'Una valija mediana'],
    status: 'completed',
  },
  {
    id: 'trip-112',
    origin: 'Recoleta',
    destination: 'La Plata',
    departureTime: '18:10',
    arrivalTime: '19:20',
    duration: '1h 10m',
    price: 42000,
    currency: 'ARS',
    seats: 3,
    availableSeats: 0,
    date: 'Viernes 15 de mayo',
    conditions: ['Aire acondicionado'],
    status: 'completed',
  },
  {
    id: 'trip-113',
    origin: 'Retiro',
    destination: 'Santa Fe',
    departureTime: '06:20',
    arrivalTime: '11:40',
    duration: '5h 20m',
    price: 136000,
    currency: 'ARS',
    seats: 4,
    availableSeats: 0,
    date: 'Martes 12 de mayo',
    conditions: ['No fumar', 'Parada corta en Rosario'],
    status: 'completed',
  },
];

// ─── Chat ───────────────────────────────────────────────────

export const demoThreads = [
  {
    id: 'thread-1',
    participantId: 'user-cecilia',
    participantName: 'Cecilia Greirson',
    participantInitials: 'CG',
    lastMessage: '¿Nos encontramos en la puerta principal?',
    lastMessageTime: '10:30',
    unread: true,
    tripId: 'trip-401',
  },
  {
    id: 'thread-2',
    participantId: 'user-manuel',
    participantName: 'Manuel Belgrano',
    participantInitials: 'MB',
    lastMessage: 'Perfecto, te espero ahí.',
    lastMessageTime: 'Ayer',
    unread: false,
    tripId: 'trip-201',
  },
  {
    id: 'thread-3',
    participantId: 'user-lucia',
    participantName: 'Lucía Herrera',
    participantInitials: 'LH',
    lastMessage: 'Gracias por el viaje.',
    lastMessageTime: 'Lun',
    unread: false,
    tripId: 'trip-302',
  },
];

export const demoMessages = new Map([
  [
    'thread-1',
    [
      {
        id: 'msg-1',
        threadId: 'thread-1',
        text: '¡Hola! ¿Ya saliste?',
        fromMe: false,
        time: '10:25',
      },
      {
        id: 'msg-2',
        threadId: 'thread-1',
        text: 'Sí, en camino. Llego en 10 minutos.',
        fromMe: true,
        time: '10:26',
      },
      {
        id: 'msg-3',
        threadId: 'thread-1',
        text: '¿Nos encontramos en la puerta principal?',
        fromMe: false,
        time: '10:30',
      },
    ],
  ],
  [
    'thread-2',
    [
      {
        id: 'msg-4',
        threadId: 'thread-2',
        text: 'Buen día, ¿todo confirmado para mañana?',
        fromMe: true,
        time: 'Ayer 09:00',
      },
      {
        id: 'msg-5',
        threadId: 'thread-2',
        text: 'Sí, todo confirmado. Salgo a las 8:30.',
        fromMe: false,
        time: 'Ayer 09:15',
      },
      {
        id: 'msg-6',
        threadId: 'thread-2',
        text: 'Perfecto, te espero ahí.',
        fromMe: true,
        time: 'Ayer 09:20',
      },
    ],
  ],
  [
    'thread-3',
    [
      {
        id: 'msg-7',
        threadId: 'thread-3',
        text: 'Gracias por el viaje.',
        fromMe: false,
        time: 'Lun 14:30',
      },
      {
        id: 'msg-8',
        threadId: 'thread-3',
        text: 'Un placer, ¡buen viaje de vuelta!',
        fromMe: true,
        time: 'Lun 14:35',
      },
    ],
  ],
]);

// ─── Payments ───────────────────────────────────────────────

export const demoWallet = {
  balance: 45200,
  currency: 'ARS',
  transactions: [
    {
      id: 'tx-1',
      description: 'Viaje a Pinamar',
      amount: -2500,
      currency: 'ARS',
      date: '15 Dic 2025',
      type: 'debit' as const,
    },
    {
      id: 'tx-2',
      description: 'Retiro a Palermo',
      amount: -2200,
      currency: 'ARS',
      date: '12 Dic 2025',
      type: 'debit' as const,
    },
    {
      id: 'tx-3',
      description: 'Recarga de saldo',
      amount: 10000,
      currency: 'ARS',
      date: '10 Dic 2025',
      type: 'credit' as const,
    },
    {
      id: 'tx-4',
      description: 'Viaje La Plata - Córdoba',
      amount: -28000,
      currency: 'ARS',
      date: '10 Nov 2025',
      type: 'debit' as const,
    },
  ],
};

export const demoPaymentMethods = [
  { id: 'pm-1', type: 'card' as const, label: 'Visa', last4: '4242', default: true },
  { id: 'pm-2', type: 'card' as const, label: 'Mastercard', last4: '8888', default: false },
  { id: 'pm-3', type: 'dlocal' as const, label: 'dLocal', default: false },
];
