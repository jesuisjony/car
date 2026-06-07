// ─────────────────────────────────────────────────────────────
// Demo / test data for all API modules
// This file is the single source of truth for mock responses.
// When real DB queries replace these, only the route handlers change.
// ─────────────────────────────────────────────────────────────

import type { LatLng, VehicleSummary } from './types/domain';
import type { BusTripDetail, BusTripSummary } from './schemas/bus';
import type { LuggageCapacity, TripPreferences } from './schemas/trips';

export type DemoUser = {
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
  vehicle?: VehicleSummary;
};

export type DemoAuthAccount = {
  key:
    | 'verified-driver'
    | 'driver-upgrade'
    | 'superadmin'
    | 'moderator'
    | 'verified-passenger'
    | 'unverified-passenger'
    | 'driver-costa'
    | 'driver-metro'
    | 'driver-litoral';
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
  driverBackgroundCheckStatus: 'approved' | null;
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
    vehicle: { brand: 'Ford', model: 'Focus', year: 2018 },
  },
  {
    id: 'user-superadmin',
    name: 'SofíaAdmin',
    email: 'admin.super@demo.car.test',
    phone: '+54 11 9999 0001',
    initials: 'SA',
    location: 'Retiro, Buenos Aires',
    rating: 5.0,
    tripCount: 0,
    bio: 'Administradora del sistema. Disponible para soporte y moderación.',
    role: 'both',
    vehicle: { brand: 'Chevrolet', model: 'Onix', year: 2022 },
  },
  {
    id: 'user-moderator',
    name: 'Diego Moderador',
    email: 'admin.moderator@demo.car.test',
    phone: '+54 11 9999 0002',
    initials: 'DM',
    location: 'Palermo, Buenos Aires',
    rating: 4.8,
    tripCount: 12,
    bio: 'Moderador de comunidad. Verifico contenido y resuelvo disputas.',
    role: 'both',
    vehicle: { brand: 'Peugeot', model: '208', year: 2023 },
  },
  {
    id: 'user-valentina',
    name: 'Valentina Costa',
    email: 'valentina@example.com',
    phone: '+54 11 4444 2201',
    initials: 'VC',
    location: 'Caballito, Buenos Aires',
    rating: 4.9,
    tripCount: 36,
    bio: 'Manejo seguido a la costa atlántica. Salgo puntual y confirmo el punto exacto por chat.',
    role: 'driver',
    vehicle: { brand: 'Renault', model: 'Duster', year: 2022 },
  },
  {
    id: 'user-tomas',
    name: 'Tomás Pereyra',
    email: 'tomas@example.com',
    phone: '+54 11 4444 2202',
    initials: 'TP',
    location: 'Villa Crespo, Buenos Aires',
    rating: 4.8,
    tripCount: 24,
    bio: 'Hago viajes cortos y de media distancia desde CABA. Baúl amplio y espacio para equipaje.',
    role: 'driver',
    vehicle: { brand: 'Nissan', model: 'Versa', year: 2021 },
  },
  {
    id: 'user-julian',
    name: 'Julián Ríos',
    email: 'julian@example.com',
    phone: '+54 11 4444 2203',
    initials: 'JR',
    location: 'Nuñez, Buenos Aires',
    rating: 4.7,
    tripCount: 31,
    bio: 'Viajo hacia Rosario y Santa Fe por trabajo. Prefiero coordinar paradas antes de salir.',
    role: 'driver',
    vehicle: { brand: 'Citroën', model: 'C4 Lounge', year: 2020 },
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
  [
    'user-valentina',
    [
      { label: 'Identidad validada', done: true },
      { label: 'Teléfono verificado', done: true },
      { label: 'Licencia de conducir', done: true },
      { label: 'Vehículo verificado', done: true },
      { label: 'Antecedentes penales', done: true },
    ],
  ],
  [
    'user-tomas',
    [
      { label: 'Identidad validada', done: true },
      { label: 'Teléfono verificado', done: true },
      { label: 'Licencia de conducir', done: true },
      { label: 'Vehículo verificado', done: true },
      { label: 'Antecedentes penales', done: false },
    ],
  ],
  [
    'user-julian',
    [
      { label: 'Identidad validada', done: true },
      { label: 'Teléfono verificado', done: true },
      { label: 'Licencia de conducir', done: true },
      { label: 'Vehículo verificado', done: true },
      { label: 'Antecedentes penales', done: true },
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
    driverBackgroundCheckStatus: 'approved',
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
    driverBackgroundCheckStatus: null,
  },
  {
    key: 'superadmin',
    demoUserId: 'user-superadmin',
    email: 'admin.super@demo.car.test',
    password: 'DemoSuperAdmin2026!',
    emailVerified: true,
    phoneNumber: '+541199990001',
    phoneNumberVerified: true,
    countryCode: 'AR',
    verificationStatus: 'dni_verified',
    verificationLevel: 'driver_license_verified',
    declaredHasArgentineLicense: true,
    driverLicenseIssuerCountry: 'AR',
    driverBackgroundCheckStatus: 'approved',
  },
  {
    key: 'moderator',
    demoUserId: 'user-moderator',
    email: 'admin.moderator@demo.car.test',
    password: 'DemoModerator2026!',
    emailVerified: true,
    phoneNumber: '+541199990002',
    phoneNumberVerified: true,
    countryCode: 'AR',
    verificationStatus: 'dni_verified',
    verificationLevel: 'driver_license_verified',
    declaredHasArgentineLicense: true,
    driverLicenseIssuerCountry: 'AR',
    driverBackgroundCheckStatus: 'approved',
  },
  {
    key: 'verified-passenger',
    demoUserId: 'user-cecilia',
    email: 'passenger.cecilia@demo.car.test',
    password: 'DemoCecilia2026!',
    emailVerified: true,
    phoneNumber: '+541112345678',
    phoneNumberVerified: true,
    countryCode: 'AR',
    verificationStatus: 'dni_verified',
    verificationLevel: 'driver_license_verified',
    declaredHasArgentineLicense: true,
    driverLicenseIssuerCountry: 'AR',
    driverBackgroundCheckStatus: 'approved',
  },
  {
    key: 'unverified-passenger',
    demoUserId: 'user-marcos',
    email: 'passenger.marcos@demo.car.test',
    password: 'DemoMarcos2026!',
    emailVerified: true,
    phoneNumber: '+541177773333',
    phoneNumberVerified: false,
    countryCode: 'AR',
    verificationStatus: 'phone_verified',
    verificationLevel: 'identity_verified',
    declaredHasArgentineLicense: false,
    driverLicenseIssuerCountry: null,
    driverBackgroundCheckStatus: null,
  },
  {
    key: 'driver-costa',
    demoUserId: 'user-valentina',
    email: 'driver.costa@demo.car.test',
    password: 'DemoCosta2026!',
    emailVerified: true,
    phoneNumber: '+541144442201',
    phoneNumberVerified: true,
    countryCode: 'AR',
    verificationStatus: 'dni_verified',
    verificationLevel: 'driver_license_verified',
    declaredHasArgentineLicense: true,
    driverLicenseIssuerCountry: 'AR',
    driverBackgroundCheckStatus: 'approved',
  },
  {
    key: 'driver-metro',
    demoUserId: 'user-tomas',
    email: 'driver.metro@demo.car.test',
    password: 'DemoMetro2026!',
    emailVerified: true,
    phoneNumber: '+541144442202',
    phoneNumberVerified: true,
    countryCode: 'AR',
    verificationStatus: 'dni_verified',
    verificationLevel: 'driver_license_verified',
    declaredHasArgentineLicense: true,
    driverLicenseIssuerCountry: 'AR',
    driverBackgroundCheckStatus: 'approved',
  },
  {
    key: 'driver-litoral',
    demoUserId: 'user-julian',
    email: 'driver.litoral@demo.car.test',
    password: 'DemoLitoral2026!',
    emailVerified: true,
    phoneNumber: '+541144442203',
    phoneNumberVerified: true,
    countryCode: 'AR',
    verificationStatus: 'dni_verified',
    verificationLevel: 'driver_license_verified',
    declaredHasArgentineLicense: true,
    driverLicenseIssuerCountry: 'AR',
    driverBackgroundCheckStatus: 'approved',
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
      defaultTripPreferences: {
        smoking: false,
        children: true,
        pets: true,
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
      defaultTripPreferences: {
        smoking: false,
        children: true,
        pets: false,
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
      defaultTripPreferences: {
        smoking: true,
        children: false,
        pets: false,
      },
      updatedAt: '2026-05-18T12:00:00.000Z',
    },
  ],
]);

const defaultTripPreferences: TripPreferences = {
  smoking: true,
  children: true,
  pets: true,
};

function resolveDemoDriverTripPreferences(driverId: string): TripPreferences {
  return demoDriverPreferences.get(driverId)?.defaultTripPreferences ?? defaultTripPreferences;
}

// ─── Trips (search results / published trips) ───────────────

type DemoTrip = {
  id: string;
  originCity: string;
  destinationCity: string;
  departureAt: string;
  seatPriceArsCents: number;
  driverId?: string;
  driverName?: string;
  driverInitials?: string;
  driverRating?: number;
  vehicle?: VehicleSummary;
  availableSeats: number;
  luggageCapacity: LuggageCapacity;
  tripPreferences: TripPreferences;
  originCoords: LatLng;
  destinationCoords: LatLng;
  routeCoordinates: LatLng[];
  duration?: string;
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
  'Mar del Plata': { latitude: -38.0055, longitude: -57.5426 },
  Palermo: { latitude: -34.5889, longitude: -58.43 },
  Pilar: { latitude: -34.4587, longitude: -58.9142 },
  Pinamar: { latitude: -37.107, longitude: -56.8614 },
  Recoleta: { latitude: -34.5875, longitude: -58.3974 },
  Retiro: { latitude: -34.5924, longitude: -58.3742 },
  Rosario: { latitude: -32.9442, longitude: -60.6505 },
  'Santa Fe': { latitude: -31.6333, longitude: -60.7 },
  'Puerto Madero': { latitude: -34.6118, longitude: -58.3636 },
  'Villa Crespo': { latitude: -34.5995, longitude: -58.4369 },
  Bariloche: { latitude: -41.1335, longitude: -71.3103 },
  Córdoba: { latitude: -31.4201, longitude: -64.1888 },
  Cordoba: { latitude: -31.4201, longitude: -64.1888 },
  Mendoza: { latitude: -32.8895, longitude: -68.8458 },
  Neuquén: { latitude: -38.9516, longitude: -68.0591 },
  Neuquen: { latitude: -38.9516, longitude: -68.0591 },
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
  createDemoCitySearchItem('Mar del Plata', 'Buenos Aires', 593337, 'PPLA'),
  createDemoCitySearchItem('Córdoba', 'Córdoba', 1329604, 'PPLA'),
  createDemoCitySearchItem('Rosario', 'Santa Fe', 1193604, 'PPLA'),
  createDemoCitySearchItem('Mendoza', 'Mendoza', 973075, 'PPLA'),
  createDemoCitySearchItem('Neuquén', 'Neuquén', 298000, 'PPLA'),
];

export function resolveDemoCityCoords(city: string): LatLng {
  return demoCityCoords[city] ?? defaultDemoCityCoords;
}

export function getDemoCityCoords(city: string): LatLng | null {
  return demoCityCoords[city] ?? null;
}

export function createDemoTripMapGeometry(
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

export function createRouteLineStringWkt(coordinates: LatLng[]): string {
  const points = coordinates.map((c) => `${c.longitude} ${c.latitude}`).join(', ');
  return `SRID=4326;LINESTRING(${points})`;
}

export function createDemoRouteCoordinates(
  originCoords: LatLng,
  destinationCoords: LatLng,
): LatLng[] {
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

const buenosAiresLaPlataTripSeatPricesArsCents = {
  'trip-1': 1_250_000,
  'trip-2': 1_400_000,
  'trip-3': 1_650_000,
  'trip-6': 1_800_000,
} as const;

function createDemoTrip(input: {
  id: string;
  destinationCity: string;
  departureHour: number;
  departureMinute?: number;
  seatPriceArsCents: number;
  driverId: string;
  availableSeats: number;
  luggageCapacity: LuggageCapacity;
}): DemoTrip {
  const driver = resolveDemoUserById(input.driverId);

  if (!driver?.vehicle) {
    throw new Error(`Demo trip ${input.id} requires a driver with a vehicle`);
  }

  return {
    id: input.id,
    originCity: 'Buenos Aires',
    destinationCity: input.destinationCity,
    departureAt: todayAt(input.departureHour, input.departureMinute ?? 0).toISOString(),
    seatPriceArsCents: input.seatPriceArsCents,
    driverId: driver.id,
    driverName: driver.name,
    driverInitials: driver.initials,
    driverRating: driver.rating,
    vehicle: driver.vehicle,
    availableSeats: input.availableSeats,
    luggageCapacity: input.luggageCapacity,
    tripPreferences: resolveDemoDriverTripPreferences(input.driverId),
    ...createDemoTripMapGeometry('Buenos Aires', input.destinationCity),
  };
}

export const demoTrips: DemoTrip[] = [
  {
    id: 'trip-1',
    originCity: 'Buenos Aires',
    destinationCity: 'La Plata',
    departureAt: todayAt(8, 0).toISOString(),
    seatPriceArsCents: buenosAiresLaPlataTripSeatPricesArsCents['trip-1'],
    driverId: 'user-cecilia',
    driverName: 'Cecilia Greirson',
    driverInitials: 'CG',
    driverRating: 4.9,
    vehicle: { brand: 'Toyota', model: 'Corolla', year: 2019 },
    availableSeats: 1,
    luggageCapacity: standardLuggageCapacity,
    tripPreferences: resolveDemoDriverTripPreferences('user-cecilia'),
    ...createDemoTripMapGeometry('Buenos Aires', 'La Plata'),
  },
  {
    id: 'trip-2',
    originCity: 'Buenos Aires',
    destinationCity: 'La Plata',
    departureAt: todayAt(9, 0).toISOString(),
    seatPriceArsCents: buenosAiresLaPlataTripSeatPricesArsCents['trip-2'],
    driverId: 'user-manuel',
    driverName: 'Manuel Belgrano',
    driverInitials: 'MB',
    driverRating: 4.7,
    vehicle: { brand: 'Volkswagen', model: 'Amarok', year: 2021 },
    availableSeats: 2,
    luggageCapacity: trunkFriendlyLuggageCapacity,
    tripPreferences: resolveDemoDriverTripPreferences('user-manuel'),
    ...createDemoTripMapGeometry('Buenos Aires', 'La Plata'),
  },
  {
    id: 'trip-3',
    originCity: 'Buenos Aires',
    destinationCity: 'La Plata',
    departureAt: todayAt(10, 0).toISOString(),
    seatPriceArsCents: buenosAiresLaPlataTripSeatPricesArsCents['trip-3'],
    driverId: 'user-lucia',
    driverName: 'Lucía Herrera',
    driverInitials: 'LH',
    driverRating: 4.8,
    vehicle: { brand: 'Fiat', model: 'Cronos', year: 2020 },
    availableSeats: 1,
    luggageCapacity: compactLuggageCapacity,
    tripPreferences: resolveDemoDriverTripPreferences('user-lucia'),
    ...createDemoTripMapGeometry('Buenos Aires', 'La Plata'),
  },
  {
    id: 'trip-4',
    originCity: 'Buenos Aires',
    destinationCity: 'Santa Fe',
    departureAt: todayAt(14, 0).toISOString(),
    seatPriceArsCents: 6800000,
    driverId: 'user-cecilia',
    driverName: 'Cecilia Greirson',
    driverInitials: 'CG',
    driverRating: 4.9,
    vehicle: { brand: 'Toyota', model: 'Corolla', year: 2019 },
    availableSeats: 2,
    luggageCapacity: trunkFriendlyLuggageCapacity,
    tripPreferences: resolveDemoDriverTripPreferences('user-cecilia'),
    ...createDemoTripMapGeometry('Buenos Aires', 'Santa Fe'),
  },
  {
    id: 'trip-5',
    originCity: 'Buenos Aires',
    destinationCity: 'Mar de Ajo',
    departureAt: todayAt(12, 0).toISOString(),
    seatPriceArsCents: 3500000,
    driverId: 'user-lucia',
    driverName: 'Lucía Herrera',
    driverInitials: 'LH',
    driverRating: 4.8,
    vehicle: { brand: 'Fiat', model: 'Cronos', year: 2020 },
    availableSeats: 2,
    luggageCapacity: standardLuggageCapacity,
    tripPreferences: resolveDemoDriverTripPreferences('user-lucia'),
    ...createDemoTripMapGeometry('Buenos Aires', 'Mar de Ajo'),
  },
  {
    id: 'trip-6',
    originCity: 'Buenos Aires',
    destinationCity: 'La Plata',
    departureAt: todayAt(16, 0).toISOString(),
    seatPriceArsCents: buenosAiresLaPlataTripSeatPricesArsCents['trip-6'],
    driverId: 'user-manuel',
    driverName: 'Manuel Belgrano',
    driverInitials: 'MB',
    driverRating: 4.7,
    vehicle: { brand: 'Volkswagen', model: 'Amarok', year: 2021 },
    availableSeats: 1,
    luggageCapacity: compactLuggageCapacity,
    tripPreferences: resolveDemoDriverTripPreferences('user-manuel'),
    ...createDemoTripMapGeometry('Buenos Aires', 'La Plata'),
  },
  {
    id: 'trip-7',
    originCity: 'Buenos Aires',
    destinationCity: 'Pinamar',
    departureAt: todayAt(18, 0).toISOString(),
    seatPriceArsCents: 4550000,
    driverId: 'user-marcos',
    driverName: 'Marcos Díaz',
    driverInitials: 'MD',
    driverRating: 4.6,
    vehicle: { brand: 'Ford', model: 'Focus', year: 2018 },
    availableSeats: 2,
    luggageCapacity: trunkFriendlyLuggageCapacity,
    tripPreferences: resolveDemoDriverTripPreferences('user-marcos'),
    ...createDemoTripMapGeometry('Buenos Aires', 'Pinamar'),
  },
  createDemoTrip({
    id: 'trip-8',
    destinationCity: 'Pilar',
    departureHour: 7,
    departureMinute: 30,
    seatPriceArsCents: 1_250_000,
    driverId: 'user-tomas',
    availableSeats: 3,
    luggageCapacity: standardLuggageCapacity,
  }),
  createDemoTrip({
    id: 'trip-9',
    destinationCity: 'Pilar',
    departureHour: 12,
    departureMinute: 45,
    seatPriceArsCents: 1_450_000,
    driverId: 'user-manuel',
    availableSeats: 2,
    luggageCapacity: trunkFriendlyLuggageCapacity,
  }),
  createDemoTrip({
    id: 'trip-10',
    destinationCity: 'Pilar',
    departureHour: 18,
    departureMinute: 15,
    seatPriceArsCents: 1_600_000,
    driverId: 'user-cecilia',
    availableSeats: 1,
    luggageCapacity: compactLuggageCapacity,
  }),
  createDemoTrip({
    id: 'trip-11',
    destinationCity: 'Mar del Plata',
    departureHour: 8,
    departureMinute: 15,
    seatPriceArsCents: 3_550_000,
    driverId: 'user-valentina',
    availableSeats: 3,
    luggageCapacity: trunkFriendlyLuggageCapacity,
  }),
  createDemoTrip({
    id: 'trip-12',
    destinationCity: 'Mar del Plata',
    departureHour: 14,
    departureMinute: 30,
    seatPriceArsCents: 3_850_000,
    driverId: 'user-lucia',
    availableSeats: 2,
    luggageCapacity: standardLuggageCapacity,
  }),
  createDemoTrip({
    id: 'trip-13',
    destinationCity: 'Mar del Plata',
    departureHour: 20,
    departureMinute: 0,
    seatPriceArsCents: 4_100_000,
    driverId: 'user-marcos',
    availableSeats: 2,
    luggageCapacity: trunkFriendlyLuggageCapacity,
  }),
  createDemoTrip({
    id: 'trip-14',
    destinationCity: 'Mar de Ajo',
    departureHour: 9,
    departureMinute: 45,
    seatPriceArsCents: 3_250_000,
    driverId: 'user-valentina',
    availableSeats: 2,
    luggageCapacity: standardLuggageCapacity,
  }),
  createDemoTrip({
    id: 'trip-15',
    destinationCity: 'Mar de Ajo',
    departureHour: 17,
    departureMinute: 30,
    seatPriceArsCents: 3_650_000,
    driverId: 'user-tomas',
    availableSeats: 3,
    luggageCapacity: trunkFriendlyLuggageCapacity,
  }),
  createDemoTrip({
    id: 'trip-16',
    destinationCity: 'Rosario',
    departureHour: 8,
    departureMinute: 0,
    seatPriceArsCents: 3_900_000,
    driverId: 'user-julian',
    availableSeats: 3,
    luggageCapacity: standardLuggageCapacity,
  }),
  createDemoTrip({
    id: 'trip-17',
    destinationCity: 'Rosario',
    departureHour: 13,
    departureMinute: 15,
    seatPriceArsCents: 4_200_000,
    driverId: 'user-manuel',
    availableSeats: 2,
    luggageCapacity: trunkFriendlyLuggageCapacity,
  }),
  createDemoTrip({
    id: 'trip-18',
    destinationCity: 'Rosario',
    departureHour: 19,
    departureMinute: 30,
    seatPriceArsCents: 4_450_000,
    driverId: 'user-marcos',
    availableSeats: 1,
    luggageCapacity: compactLuggageCapacity,
  }),
  createDemoTrip({
    id: 'trip-19',
    destinationCity: 'Santa Fe',
    departureHour: 7,
    departureMinute: 45,
    seatPriceArsCents: 6_350_000,
    driverId: 'user-julian',
    availableSeats: 2,
    luggageCapacity: standardLuggageCapacity,
  }),
  createDemoTrip({
    id: 'trip-20',
    destinationCity: 'Santa Fe',
    departureHour: 20,
    departureMinute: 15,
    seatPriceArsCents: 7_050_000,
    driverId: 'user-valentina',
    availableSeats: 3,
    luggageCapacity: trunkFriendlyLuggageCapacity,
  }),
];

export const demoTripDetails = new Map([
  [
    'trip-1',
    {
      id: 'trip-1',
      originCity: 'Buenos Aires',
      destinationCity: 'La Plata',
      departureAt: todayAt(8, 0).toISOString(),
      seatPriceArsCents: buenosAiresLaPlataTripSeatPricesArsCents['trip-1'],
      driverId: 'user-cecilia',
      driverName: 'Cecilia Greirson',
      driverInitials: 'CG',
      driverRating: 4.9,
      driverTripCount: 27,
      driverLocation: 'Palermo, Buenos Aires',
      vehicle: { brand: 'Toyota', model: 'Corolla', year: 2019 },
      seats: 2,
      availableSeats: 1,
      luggageCapacity: standardLuggageCapacity,
      tripPreferences: resolveDemoDriverTripPreferences('user-cecilia'),
      duration: '65m',
      conditions: ['Aire acondicionado', 'Mascotas pequeñas'],
      meetingPoint: 'Esquina de Av. Santa Fe y Callao',
      ...createDemoTripMapGeometry('Buenos Aires', 'La Plata'),
    },
  ],
  [
    'trip-2',
    {
      id: 'trip-2',
      originCity: 'Buenos Aires',
      destinationCity: 'La Plata',
      departureAt: todayAt(9, 0).toISOString(),
      seatPriceArsCents: buenosAiresLaPlataTripSeatPricesArsCents['trip-2'],
      driverId: 'user-manuel',
      driverName: 'Manuel Belgrano',
      driverInitials: 'MB',
      driverRating: 4.7,
      driverTripCount: 43,
      driverLocation: 'Retiro, Buenos Aires',
      vehicle: { brand: 'Volkswagen', model: 'Amarok', year: 2021 },
      seats: 3,
      availableSeats: 2,
      luggageCapacity: trunkFriendlyLuggageCapacity,
      tripPreferences: resolveDemoDriverTripPreferences('user-manuel'),
      duration: '70m',
      conditions: ['No fumar'],
      meetingPoint: 'Estación Retiro',
      ...createDemoTripMapGeometry('Buenos Aires', 'La Plata'),
    },
  ],
  [
    'trip-3',
    {
      id: 'trip-3',
      originCity: 'Buenos Aires',
      destinationCity: 'La Plata',
      departureAt: todayAt(10, 0).toISOString(),
      seatPriceArsCents: buenosAiresLaPlataTripSeatPricesArsCents['trip-3'],
      driverId: 'user-lucia',
      driverName: 'Lucía Herrera',
      driverInitials: 'LH',
      driverRating: 4.8,
      driverTripCount: 15,
      driverLocation: 'La Plata, Buenos Aires',
      vehicle: { brand: 'Fiat', model: 'Cronos', year: 2020 },
      seats: 2,
      availableSeats: 1,
      luggageCapacity: compactLuggageCapacity,
      tripPreferences: resolveDemoDriverTripPreferences('user-lucia'),
      duration: '68m',
      conditions: ['Música suave'],
      meetingPoint: 'Subte Linea D - Bulnes',
      ...createDemoTripMapGeometry('Buenos Aires', 'La Plata'),
    },
  ],
  [
    'trip-4',
    {
      id: 'trip-4',
      originCity: 'Buenos Aires',
      destinationCity: 'Santa Fe',
      departureAt: todayAt(14, 0).toISOString(),
      seatPriceArsCents: 6800000,
      driverId: 'user-cecilia',
      driverName: 'Cecilia Greirson',
      driverInitials: 'CG',
      driverRating: 4.9,
      driverTripCount: 27,
      driverLocation: 'Palermo, Buenos Aires',
      vehicle: { brand: 'Toyota', model: 'Corolla', year: 2019 },
      seats: 4,
      availableSeats: 2,
      luggageCapacity: trunkFriendlyLuggageCapacity,
      tripPreferences: resolveDemoDriverTripPreferences('user-cecilia'),
      duration: '5h 20m',
      conditions: ['Aire acondicionado', 'No fumar'],
      meetingPoint: 'Av. del Libertador y Cerrito',
      ...createDemoTripMapGeometry('Buenos Aires', 'Santa Fe'),
    },
  ],
  [
    'trip-5',
    {
      id: 'trip-5',
      originCity: 'Buenos Aires',
      destinationCity: 'Mar de Ajo',
      departureAt: todayAt(12, 0).toISOString(),
      seatPriceArsCents: 3500000,
      driverId: 'user-lucia',
      driverName: 'Lucía Herrera',
      driverInitials: 'LH',
      driverRating: 4.8,
      driverTripCount: 15,
      driverLocation: 'La Plata, Buenos Aires',
      vehicle: { brand: 'Fiat', model: 'Cronos', year: 2020 },
      seats: 3,
      availableSeats: 2,
      luggageCapacity: standardLuggageCapacity,
      tripPreferences: resolveDemoDriverTripPreferences('user-lucia'),
      duration: '4h 30m',
      conditions: ['Musica suave', 'Una valija grande'],
      meetingPoint: 'Autopista Buenos Aires - La Plata peaje Dock Sud',
      ...createDemoTripMapGeometry('Buenos Aires', 'Mar de Ajo'),
    },
  ],
  [
    'trip-6',
    {
      id: 'trip-6',
      originCity: 'Buenos Aires',
      destinationCity: 'La Plata',
      departureAt: todayAt(16, 0).toISOString(),
      seatPriceArsCents: buenosAiresLaPlataTripSeatPricesArsCents['trip-6'],
      driverId: 'user-manuel',
      driverName: 'Manuel Belgrano',
      driverInitials: 'MB',
      driverRating: 4.7,
      driverTripCount: 43,
      driverLocation: 'Retiro, Buenos Aires',
      vehicle: { brand: 'Volkswagen', model: 'Amarok', year: 2021 },
      seats: 2,
      availableSeats: 1,
      luggageCapacity: compactLuggageCapacity,
      tripPreferences: resolveDemoDriverTripPreferences('user-manuel'),
      duration: '1h 5m',
      conditions: ['No fumar'],
      meetingPoint: 'Avenida 9 de Julio y San Juan',
      ...createDemoTripMapGeometry('Buenos Aires', 'La Plata'),
    },
  ],
  [
    'trip-7',
    {
      id: 'trip-7',
      originCity: 'Buenos Aires',
      destinationCity: 'Pinamar',
      departureAt: todayAt(18, 0).toISOString(),
      seatPriceArsCents: 4550000,
      driverId: 'user-marcos',
      driverName: 'Marcos Díaz',
      driverInitials: 'MD',
      driverRating: 4.6,
      driverTripCount: 8,
      driverLocation: 'Rosario, Santa Fe',
      vehicle: { brand: 'Ford', model: 'Focus', year: 2018 },
      seats: 4,
      availableSeats: 2,
      luggageCapacity: trunkFriendlyLuggageCapacity,
      tripPreferences: resolveDemoDriverTripPreferences('user-marcos'),
      duration: '4h 45m',
      conditions: ['No fumar', 'Parada corta en Chascomús'],
      meetingPoint: 'Puente Pueyrredón, autopista',
      ...createDemoTripMapGeometry('Buenos Aires', 'Pinamar'),
    },
  ],
]);

// ─── Bus trips (ticketing demo inventory) ───────────────────

function todayAt(hour: number, minute: number = 0): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute);
}

function addMinutes(base: Date, minutes: number): Date {
  return new Date(base.getTime() + minutes * 60000);
}

const retiroMarDeAjoDeparture = todayAt(8, 0);
const retiroMarDeAjoArrival = addMinutes(retiroMarDeAjoDeparture, 300);
const retiroPinamarDeparture = todayAt(10, 0);
const retiroPinamarArrival = addMinutes(retiroPinamarDeparture, 285);
const retiroBarilocheDeparture = todayAt(18, 0);
const retiroBarilocheArrival = addMinutes(retiroBarilocheDeparture, 1320);
const retiroMarDelPlataDeparture = todayAt(9, 0);
const retiroMarDelPlataArrival = addMinutes(retiroMarDelPlataDeparture, 330);
const retiroCordobaDeparture = todayAt(14, 0);
const retiroCordobaArrival = addMinutes(retiroCordobaDeparture, 480);
const retiroRosarioDeparture = todayAt(11, 0);
const retiroRosarioArrival = addMinutes(retiroRosarioDeparture, 240);
const retiroMendozaDeparture = todayAt(20, 0);
const retiroMendozaArrival = addMinutes(retiroMendozaDeparture, 840);
const retiroLaPlataBusDeparture = todayAt(7, 0);
const retiroLaPlataBusArrival = addMinutes(retiroLaPlataBusDeparture, 60);
const retiroNeuquenDeparture = todayAt(19, 0);
const retiroNeuquenArrival = addMinutes(retiroNeuquenDeparture, 1080);
const retiroSantaFeBusDeparture = todayAt(13, 0);
const retiroSantaFeBusArrival = addMinutes(retiroSantaFeBusDeparture, 420);
const cordobaRosarioDeparture = todayAt(16, 0);
const cordobaRosarioArrival = addMinutes(cordobaRosarioDeparture, 360);
const retiroPilarBusDeparture = todayAt(6, 30);
const retiroPilarBusArrival = addMinutes(retiroPilarBusDeparture, 45);
const retiroMarDeAjo2Departure = todayAt(14, 0);
const retiroMarDeAjo2Arrival = addMinutes(retiroMarDeAjo2Departure, 300);
const retiroPinamar2Departure = todayAt(16, 0);
const retiroPinamar2Arrival = addMinutes(retiroPinamar2Departure, 285);
const retiroSantaFe2Departure = todayAt(8, 0);
const retiroSantaFe2Arrival = addMinutes(retiroSantaFe2Departure, 420);
const retiroRosario2Departure = todayAt(20, 0);
const retiroRosario2Arrival = addMinutes(retiroRosario2Departure, 240);
const retiroPilar2Departure = todayAt(12, 0);
const retiroPilar2Arrival = addMinutes(retiroPilar2Departure, 45);
const retiroMarDelPlata3Departure = todayAt(22, 0);
const retiroMarDelPlata3Arrival = addMinutes(retiroMarDelPlata3Departure, 330);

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

function getBusTripUnavailableSeats(tripId: string): string[] {
  const unavailableByTrip: Record<string, string[]> = {
    'bus-1001': ['02', '05', '06', '10', '17', '24', '31'],
    'bus-1002': ['01', '08', '12', '18', '19', '33'],
    'bus-1003': ['03', '04', '07', '11', '16', '22', '26', '29', '34'],
    'bus-1004': ['01', '04', '09', '14', '20', '25', '30', '38', '42', '48'],
    'bus-1005': ['03', '07', '12', '18', '23', '28', '35', '40', '44'],
    'bus-1006': ['02', '06', '11', '15', '21', '27', '33'],
    'bus-1007': ['01', '05', '10', '16', '22', '28', '34'],
    'bus-1008': ['04', '08', '13', '19', '24', '31'],
    'bus-1009': ['05', '10', '15', '20', '25', '30', '35', '40'],
    'bus-1010': [
      '01',
      '02',
      '03',
      '04',
      '05',
      '06',
      '07',
      '08',
      '09',
      '10',
      '11',
      '12',
      '13',
      '14',
      '15',
      '16',
      '17',
      '18',
      '19',
      '20',
      '21',
      '22',
      '23',
      '24',
      '25',
      '26',
      '27',
      '28',
      '29',
      '30',
      '31',
      '32',
      '33',
      '34',
      '35',
      '36',
      '37',
      '38',
      '39',
      '40',
      '41',
      '42',
      '43',
      '44',
      '45',
      '46',
      '47',
      '48',
      '49',
      '51',
      '52',
      '53',
      '54',
      '55',
      '56',
    ],
    'bus-1011': ['02', '08', '14', '20', '26', '32', '38', '44'],
    'bus-1012': [],
    'bus-1013': [
      '01',
      '02',
      '03',
      '04',
      '05',
      '06',
      '07',
      '08',
      '09',
      '10',
      '11',
      '12',
      '13',
      '14',
      '16',
      '17',
      '18',
      '19',
      '20',
      '21',
      '22',
      '23',
      '24',
      '25',
      '26',
      '27',
      '28',
      '29',
      '30',
      '31',
      '32',
      '33',
      '34',
      '35',
      '36',
      '37',
      '38',
      '39',
      '40',
      '41',
      '42',
      '43',
      '44',
      '45',
      '46',
      '47',
      '48',
      '49',
      '50',
      '51',
      '52',
      '53',
      '54',
      '55',
      '56',
    ],
    'bus-1014': ['01', '02'],
    'bus-1015': ['03', '07', '11', '15', '19', '23', '27', '31', '35', '39'],
    'bus-1016': ['04', '09', '14', '19', '24', '29', '34', '39', '44'],
    'bus-1017': ['02', '06', '10', '15', '20', '25', '30', '35', '40'],
    'bus-1018': ['01', '05', '11', '17', '23', '29', '35'],
    'bus-1019': ['03', '08', '13', '18', '23', '28', '33', '38', '43'],
    'bus-1020': ['02', '07', '12', '17', '22', '27', '32', '37'],
    'bus-1021': ['01', '06', '12', '18', '24', '30', '36', '42', '48'],
  };

  return unavailableByTrip[tripId] ?? [];
}

function createDemoBusTrip(input: {
  id: string;
  company: BusTripSummary['company'];
  destinationCity: string;
  destinationTerminal: string;
  departureHour: number;
  departureMinute?: number;
  durationMinutes: number;
  duration: string;
  departurePlatform: string;
  amenities: BusTripSummary['amenities'];
  seatPrices: BusTripSummary['seatPrices'];
  terms: string[];
  hasPromotion?: boolean;
  lowSeats?: boolean;
  deckCount?: 1 | 2;
}): BusTripSummary {
  const departureAt = todayAt(input.departureHour, input.departureMinute ?? 0);

  return {
    id: input.id,
    company: input.company,
    originCity: 'Buenos Aires',
    destinationCity: input.destinationCity,
    departureTerminal: `Terminal Retiro, plataforma ${input.departurePlatform}`,
    destinationTerminal: input.destinationTerminal,
    departureAt: departureAt.toISOString(),
    arrivalAt: addMinutes(departureAt, input.durationMinutes).toISOString(),
    duration: input.duration,
    amenities: input.amenities,
    deckCount: input.deckCount ?? 2,
    seatPrices: input.seatPrices,
    terms: input.terms,
    hasPromotion: input.hasPromotion ?? false,
    lowSeats: input.lowSeats ?? false,
  };
}

export const demoBusTrips: BusTripSummary[] = [
  // ── Happy path: standard 2-deck with promotion ──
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
  // ── Happy path: no promotion, 2 seat types ──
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
  // ── Edge case: low seats, suite tier, long overnight ──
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
  // ── Happy path: 3 tiers, promotion on suite, competition route ──
  {
    id: 'bus-1004',
    company: {
      id: 'company-flecha-bus',
      name: 'Flecha Bus',
      legalName: 'Flecha Bus S.A.',
      fiscalAddress: 'Av. Misiones 33, Retiro, CABA',
      logoText: 'FB',
    },
    originCity: 'Buenos Aires',
    destinationCity: 'Mar del Plata',
    departureTerminal: 'Terminal Retiro, plataforma 15',
    destinationTerminal: 'Terminal Mar del Plata, dársena 8',
    departureAt: retiroMarDelPlataDeparture.toISOString(),
    arrivalAt: retiroMarDelPlataArrival.toISOString(),
    duration: '5h 30m',
    amenities: ['ticket', 'recline', 'air', 'bathroom', 'drinks'],
    deckCount: 2,
    seatPrices: [
      {
        id: 'bus-1004-semi',
        type: 'semi-cama',
        label: 'Semi cama',
        description: 'Servicio estándar con aire acondicionado',
        priceArsCents: 32_000_00,
        availableSeats: 27,
      },
      {
        id: 'bus-1004-cama',
        type: 'cama',
        label: 'Cama',
        description: 'Butaca reclinable 160 grados',
        priceArsCents: 41_000_00,
        availableSeats: 16,
      },
      {
        id: 'bus-1004-suite',
        type: 'suite',
        label: 'Suite',
        description: 'Máximo confort con servicio a bordo',
        priceArsCents: 55_000_00,
        availableSeats: 3,
        promotion: {
          label: 'Promoción',
          originalPriceArsCents: 60_000_00,
        },
      },
    ],
    terms: [
      'El pasaje es nominativo e intransferible.',
      'Equipaje permitido: bolso de mano y una valija de hasta 20 kg.',
      'Cambios sin cargo hasta 12 horas antes de la salida.',
    ],
    hasPromotion: true,
    lowSeats: false,
  },
  // ── Happy path: medium route, no promotion ──
  {
    id: 'bus-1005',
    company: {
      id: 'company-el-rapido',
      name: 'El Rápido Internacional',
      legalName: 'El Rápido Internacional S.A.',
      fiscalAddress: 'Av. Antártida Argentina 1165, Retiro, CABA',
      logoText: 'ER',
    },
    originCity: 'Buenos Aires',
    destinationCity: 'Córdoba',
    departureTerminal: 'Terminal Retiro, plataforma 33',
    destinationTerminal: 'Terminal Córdoba, boletería 12',
    departureAt: retiroCordobaDeparture.toISOString(),
    arrivalAt: retiroCordobaArrival.toISOString(),
    duration: '8h 00m',
    amenities: ['ticket', 'recline', 'air', 'bathroom'],
    deckCount: 2,
    seatPrices: [
      {
        id: 'bus-1005-semi',
        type: 'semi-cama',
        label: 'Semi cama',
        description: 'Servicio directo día',
        priceArsCents: 45_000_00,
        availableSeats: 28,
      },
      {
        id: 'bus-1005-cama',
        type: 'cama',
        label: 'Cama ejecutivo',
        description: 'Butaca premium reclinable',
        priceArsCents: 58_000_00,
        availableSeats: 19,
      },
    ],
    terms: [
      'Pasaje nominativo. Documento obligatorio.',
      'Cambios sujetos a disponibilidad y política vigente.',
    ],
    hasPromotion: false,
    lowSeats: false,
  },
  // ── Happy path: short route, promotion on cama ──
  {
    id: 'bus-1006',
    company: {
      id: 'company-cata',
      name: 'CATA Internacional',
      legalName: 'CATA Internacional S.A.',
      fiscalAddress: 'Av. 9 de Julio 1580, CABA',
      logoText: 'CT',
    },
    originCity: 'Buenos Aires',
    destinationCity: 'Rosario',
    departureTerminal: 'Terminal Retiro, plataforma 19',
    destinationTerminal: 'Terminal Rosario, dársena 5',
    departureAt: retiroRosarioDeparture.toISOString(),
    arrivalAt: retiroRosarioArrival.toISOString(),
    duration: '4h 00m',
    amenities: ['ticket', 'recline', 'air', 'bathroom', 'drinks'],
    deckCount: 2,
    seatPrices: [
      {
        id: 'bus-1006-semi',
        type: 'semi-cama',
        label: 'Semi cama',
        description: 'Servicio express',
        priceArsCents: 22_000_00,
        availableSeats: 30,
      },
      {
        id: 'bus-1006-cama',
        type: 'cama',
        label: 'Cama',
        description: 'Mayor espacio y confort',
        priceArsCents: 28_500_00,
        availableSeats: 19,
        promotion: {
          label: 'Promoción',
          originalPriceArsCents: 32_000_00,
        },
      },
    ],
    terms: ['Presentate 20 minutos antes de la salida.', 'Una valija de hasta 15 kg incluida.'],
    hasPromotion: true,
    lowSeats: false,
  },
  // ── Happy path: premium-only tiers, long route ──
  {
    id: 'bus-1007',
    company: {
      id: 'company-andesmar-2',
      name: 'Andesmar',
      legalName: 'Andesmar S.A.',
      fiscalAddress: 'Av. Antártida Argentina 1175, Retiro, CABA',
      logoText: 'AN',
    },
    originCity: 'Buenos Aires',
    destinationCity: 'Mendoza',
    departureTerminal: 'Terminal Retiro, plataforma 55',
    destinationTerminal: 'Terminal Mendoza, boletería 3',
    departureAt: retiroMendozaDeparture.toISOString(),
    arrivalAt: retiroMendozaArrival.toISOString(),
    duration: '14h 00m',
    amenities: ['ticket', 'recline', 'air', 'bathroom', 'drinks'],
    deckCount: 2,
    seatPrices: [
      {
        id: 'bus-1007-cama',
        type: 'cama',
        label: 'Cama',
        description: 'Servicio nocturno premium',
        priceArsCents: 95_000_00,
        availableSeats: 16,
      },
      {
        id: 'bus-1007-suite',
        type: 'suite',
        label: 'Suite',
        description: 'Máximo confort para larga distancia',
        priceArsCents: 120_000_00,
        availableSeats: 3,
      },
    ],
    terms: ['Incluye cena y desayuno a bordo.', 'Dos valijas de hasta 20 kg cada una.'],
    hasPromotion: false,
    lowSeats: false,
  },
  // ── Happy path: inter-city (not from BA), no promotion ──
  {
    id: 'bus-1008',
    company: {
      id: 'company-plusmar-2',
      name: 'Plusmar',
      legalName: 'Transportes Automotores Plusmar S.A.',
      fiscalAddress: 'Av. Ramos Mejía 1680, Retiro, CABA',
      logoText: 'PL',
    },
    originCity: 'Córdoba',
    destinationCity: 'Rosario',
    departureTerminal: 'Terminal Córdoba, plataforma 7',
    destinationTerminal: 'Terminal Rosario, dársena 2',
    departureAt: cordobaRosarioDeparture.toISOString(),
    arrivalAt: cordobaRosarioArrival.toISOString(),
    duration: '6h 00m',
    amenities: ['ticket', 'recline', 'air', 'bathroom'],
    deckCount: 2,
    seatPrices: [
      {
        id: 'bus-1008-semi',
        type: 'semi-cama',
        label: 'Semi cama',
        description: 'Servicio regional',
        priceArsCents: 35_000_00,
        availableSeats: 31,
      },
      {
        id: 'bus-1008-cama',
        type: 'cama',
        label: 'Cama',
        description: 'Mayor reclinación',
        priceArsCents: 44_000_00,
        availableSeats: 19,
      },
    ],
    terms: ['Pasaje nominativo. Documento obligatorio.', 'Una valija de hasta 15 kg incluida.'],
    hasPromotion: false,
    lowSeats: false,
  },
  // ── Edge case: single deck, semi-only, very cheap, very short ──
  {
    id: 'bus-1009',
    company: {
      id: 'company-el-rapido-2',
      name: 'El Rápido Internacional',
      legalName: 'El Rápido Internacional S.A.',
      fiscalAddress: 'Av. Antártida Argentina 1165, Retiro, CABA',
      logoText: 'ER',
    },
    originCity: 'Buenos Aires',
    destinationCity: 'La Plata',
    departureTerminal: 'Terminal Retiro, plataforma 2',
    destinationTerminal: 'Terminal La Plata, dársena 1',
    departureAt: retiroLaPlataBusDeparture.toISOString(),
    arrivalAt: retiroLaPlataBusArrival.toISOString(),
    duration: '1h 00m',
    amenities: ['ticket', 'air'],
    deckCount: 1,
    seatPrices: [
      {
        id: 'bus-1009-semi',
        type: 'semi-cama',
        label: 'Semi cama',
        description: 'Servicio económico rápido',
        priceArsCents: 8_500_00,
        availableSeats: 16,
      },
    ],
    terms: [
      'Sin equipaje en bodega. Solo bolso de mano.',
      'No se permiten cambios ni devoluciones.',
    ],
    hasPromotion: false,
    lowSeats: false,
  },
  // ── Edge case: very expensive, very long, only 1 seat left ──
  {
    id: 'bus-1010',
    company: {
      id: 'company-don-otto',
      name: 'Don Otto',
      legalName: 'Don Otto S.R.L.',
      fiscalAddress: 'Av. Corrientes 1450, CABA',
      logoText: 'DO',
    },
    originCity: 'Buenos Aires',
    destinationCity: 'Neuquén',
    departureTerminal: 'Terminal Retiro, plataforma 62',
    destinationTerminal: 'Terminal Neuquén, acceso sur',
    departureAt: retiroNeuquenDeparture.toISOString(),
    arrivalAt: retiroNeuquenArrival.toISOString(),
    duration: '18h 00m',
    amenities: ['ticket', 'recline', 'air', 'bathroom', 'drinks'],
    deckCount: 2,
    seatPrices: [
      {
        id: 'bus-1010-semi',
        type: 'semi-cama',
        label: 'Semi cama',
        description: 'Servicio nocturno estándar',
        priceArsCents: 145_000_00,
        availableSeats: 1,
      },
      {
        id: 'bus-1010-cama',
        type: 'cama',
        label: 'Cama',
        description: 'Butaca premium para larga distancia',
        priceArsCents: 168_000_00,
        availableSeats: 0,
      },
    ],
    terms: [
      'El pasaje incluye dos valijas de hasta 20 kg.',
      'Cambios permitidos hasta 24 horas antes.',
    ],
    hasPromotion: false,
    lowSeats: true,
  },
  // ── Edge case: minimal amenities, medium route ──
  {
    id: 'bus-1011',
    company: {
      id: 'company-flecha-bus-2',
      name: 'Flecha Bus',
      legalName: 'Flecha Bus S.A.',
      fiscalAddress: 'Av. Misiones 33, Retiro, CABA',
      logoText: 'FB',
    },
    originCity: 'Buenos Aires',
    destinationCity: 'Santa Fe',
    departureTerminal: 'Terminal Retiro, plataforma 11',
    destinationTerminal: 'Terminal Santa Fe, dársena 4',
    departureAt: retiroSantaFeBusDeparture.toISOString(),
    arrivalAt: retiroSantaFeBusArrival.toISOString(),
    duration: '7h 00m',
    amenities: ['ticket', 'bathroom'],
    deckCount: 2,
    seatPrices: [
      {
        id: 'bus-1011-semi',
        type: 'semi-cama',
        label: 'Semi cama',
        description: 'Servicio básico',
        priceArsCents: 38_000_00,
        availableSeats: 28,
      },
      {
        id: 'bus-1011-cama',
        type: 'cama',
        label: 'Cama',
        description: 'Mayor confort',
        priceArsCents: 48_000_00,
        availableSeats: 20,
      },
    ],
    terms: ['Servicio básico. Sin comidas incluidas.', 'Una valija de hasta 15 kg.'],
    hasPromotion: false,
    lowSeats: false,
  },
  // ── Edge case: all seats available, premium only ──
  {
    id: 'bus-1012',
    company: {
      id: 'company-via-bariloche-2',
      name: 'Via Bariloche',
      legalName: 'Via Bariloche S.R.L.',
      fiscalAddress: 'Av. Corrientes 980, CABA',
      logoText: 'VB',
    },
    originCity: 'Buenos Aires',
    destinationCity: 'Mar del Plata',
    departureTerminal: 'Terminal Retiro, plataforma 18',
    destinationTerminal: 'Terminal Mar del Plata, dársena 10',
    departureAt: todayAt(15, 0).toISOString(),
    arrivalAt: addMinutes(todayAt(15, 0), 300).toISOString(),
    duration: '5h 00m',
    amenities: ['ticket', 'recline', 'air', 'bathroom', 'drinks'],
    deckCount: 2,
    seatPrices: [
      {
        id: 'bus-1012-cama',
        type: 'cama',
        label: 'Cama',
        description: 'Butaca reclinable 160 grados',
        priceArsCents: 42_000_00,
        availableSeats: 20,
      },
      {
        id: 'bus-1012-suite',
        type: 'suite',
        label: 'Suite',
        description: 'Máximo confort',
        priceArsCents: 58_000_00,
        availableSeats: 4,
      },
    ],
    terms: ['Todos los asientos disponibles.', 'Incluye una valija de hasta 20 kg.'],
    hasPromotion: false,
    lowSeats: false,
  },
  // ── Edge case: very low seats (2 total), medium route ──
  {
    id: 'bus-1013',
    company: {
      id: 'company-andesmar-3',
      name: 'Andesmar',
      legalName: 'Andesmar S.A.',
      fiscalAddress: 'Av. Antártida Argentina 1175, Retiro, CABA',
      logoText: 'AN',
    },
    originCity: 'Buenos Aires',
    destinationCity: 'Córdoba',
    departureTerminal: 'Terminal Retiro, plataforma 36',
    destinationTerminal: 'Terminal Córdoba, boletería 14',
    departureAt: todayAt(21, 0).toISOString(),
    arrivalAt: addMinutes(todayAt(21, 0), 480).toISOString(),
    duration: '8h 00m',
    amenities: ['ticket', 'recline', 'air', 'bathroom'],
    deckCount: 2,
    seatPrices: [
      {
        id: 'bus-1013-semi',
        type: 'semi-cama',
        label: 'Semi cama',
        description: 'Servicio estándar',
        priceArsCents: 42_000_00,
        availableSeats: 1,
      },
      {
        id: 'bus-1013-cama',
        type: 'cama',
        label: 'Cama ejecutivo',
        description: 'Butaca premium',
        priceArsCents: 55_000_00,
        availableSeats: 1,
      },
    ],
    terms: ['Últimos asientos disponibles.', 'Cambios no permitidos para esta tarifa.'],
    hasPromotion: false,
    lowSeats: true,
  },
  // ── Edge case: suite-only, extremely expensive, very long ──
  {
    id: 'bus-1014',
    company: {
      id: 'company-el-rapido-3',
      name: 'El Rápido Internacional',
      legalName: 'El Rápido Internacional S.A.',
      fiscalAddress: 'Av. Antártida Argentina 1165, Retiro, CABA',
      logoText: 'ER',
    },
    originCity: 'Buenos Aires',
    destinationCity: 'Bariloche',
    departureTerminal: 'Terminal Retiro, plataforma 60',
    destinationTerminal: 'Terminal Bariloche, acceso norte',
    departureAt: todayAt(17, 0).toISOString(),
    arrivalAt: addMinutes(todayAt(17, 0), 1320).toISOString(),
    duration: '22h 00m',
    amenities: ['ticket', 'recline', 'air', 'bathroom', 'drinks'],
    deckCount: 2,
    seatPrices: [
      {
        id: 'bus-1014-suite',
        type: 'suite',
        label: 'Suite Premium',
        description: 'Experiencia de lujo con cama completa',
        priceArsCents: 185_000_00,
        availableSeats: 2,
      },
    ],
    terms: [
      'Servicio exclusivo suite. Mínimo 2 asientos por reserva.',
      'Incluye todas las comidas y bebidas.',
      'Tres valijas de hasta 25 kg.',
    ],
    hasPromotion: false,
    lowSeats: false,
  },
  // ── Edge case: single deck, cheapest price, very short ──
  {
    id: 'bus-1015',
    company: {
      id: 'company-plusmar-3',
      name: 'Plusmar',
      legalName: 'Transportes Automotores Plusmar S.A.',
      fiscalAddress: 'Av. Ramos Mejía 1680, Retiro, CABA',
      logoText: 'PL',
    },
    originCity: 'Buenos Aires',
    destinationCity: 'Pilar',
    departureTerminal: 'Terminal Retiro, plataforma 5',
    destinationTerminal: 'Terminal Pilar, dársena 1',
    departureAt: retiroPilarBusDeparture.toISOString(),
    arrivalAt: retiroPilarBusArrival.toISOString(),
    duration: '45m',
    amenities: ['ticket'],
    deckCount: 1,
    seatPrices: [
      {
        id: 'bus-1015-semi',
        type: 'semi-cama',
        label: 'Semi cama',
        description: 'Servicio metropolitano',
        priceArsCents: 5_500_00,
        availableSeats: 16,
      },
    ],
    terms: ['Sin equipaje en bodega.', 'No se permiten cambios.'],
    hasPromotion: false,
    lowSeats: false,
  },
  // ── Extra: BA → Mar de Ajó afternoon ──
  {
    id: 'bus-1016',
    company: {
      id: 'company-plusmar-4',
      name: 'Plusmar',
      legalName: 'Transportes Automotores Plusmar S.A.',
      fiscalAddress: 'Av. Ramos Mejía 1680, Retiro, CABA',
      logoText: 'PL',
    },
    originCity: 'Buenos Aires',
    destinationCity: 'Mar de Ajo',
    departureTerminal: 'Terminal Retiro, plataforma 44',
    destinationTerminal: 'Terminal Mar de Ajó, boletería 3',
    departureAt: retiroMarDeAjo2Departure.toISOString(),
    arrivalAt: retiroMarDeAjo2Arrival.toISOString(),
    duration: '5h 00m',
    amenities: ['ticket', 'recline', 'air', 'bathroom'],
    deckCount: 2,
    seatPrices: [
      {
        id: 'bus-1016-semi',
        type: 'semi-cama',
        label: 'Semi cama',
        description: 'Servicio directo tarde',
        priceArsCents: 29_000_00,
        availableSeats: 29,
      },
      {
        id: 'bus-1016-cama',
        type: 'cama',
        label: 'Cama',
        description: 'Mayor confort para la tarde',
        priceArsCents: 36_000_00,
        availableSeats: 17,
      },
    ],
    terms: ['Pasaje nominativo. Documento obligatorio.', 'Una valija de hasta 15 kg incluida.'],
    hasPromotion: false,
    lowSeats: false,
  },
  // ── Extra: BA → Pinamar afternoon ──
  {
    id: 'bus-1017',
    company: {
      id: 'company-via-bariloche-3',
      name: 'Via Bariloche',
      legalName: 'Via Bariloche S.R.L.',
      fiscalAddress: 'Av. Corrientes 980, CABA',
      logoText: 'VB',
    },
    originCity: 'Buenos Aires',
    destinationCity: 'Pinamar',
    departureTerminal: 'Terminal Retiro, plataforma 30',
    destinationTerminal: 'Terminal Pinamar, dársena 5',
    departureAt: retiroPinamar2Departure.toISOString(),
    arrivalAt: retiroPinamar2Arrival.toISOString(),
    duration: '4h 45m',
    amenities: ['ticket', 'recline', 'air', 'bathroom', 'drinks'],
    deckCount: 2,
    seatPrices: [
      {
        id: 'bus-1017-semi',
        type: 'semi-cama',
        label: 'Semi cama',
        description: 'Servicio directo con bebidas',
        priceArsCents: 32_500_00,
        availableSeats: 30,
      },
      {
        id: 'bus-1017-cama',
        type: 'cama',
        label: 'Cama',
        description: 'Butaca reclinable 160 grados',
        priceArsCents: 40_000_00,
        availableSeats: 19,
      },
    ],
    terms: [
      'El pasaje queda confirmado al aprobarse el pago.',
      'Presentate 30 minutos antes de la salida.',
    ],
    hasPromotion: false,
    lowSeats: false,
  },
  // ── Extra: BA → Santa Fe morning ──
  {
    id: 'bus-1018',
    company: {
      id: 'company-el-rapido-4',
      name: 'El Rápido Internacional',
      legalName: 'El Rápido Internacional S.A.',
      fiscalAddress: 'Av. Antártida Argentina 1165, Retiro, CABA',
      logoText: 'ER',
    },
    originCity: 'Buenos Aires',
    destinationCity: 'Santa Fe',
    departureTerminal: 'Terminal Retiro, plataforma 12',
    destinationTerminal: 'Terminal Santa Fe, dársena 2',
    departureAt: retiroSantaFe2Departure.toISOString(),
    arrivalAt: retiroSantaFe2Arrival.toISOString(),
    duration: '7h 00m',
    amenities: ['ticket', 'recline', 'air', 'bathroom'],
    deckCount: 2,
    seatPrices: [
      {
        id: 'bus-1018-semi',
        type: 'semi-cama',
        label: 'Semi cama',
        description: 'Servicio matutino directo',
        priceArsCents: 39_000_00,
        availableSeats: 27,
      },
      {
        id: 'bus-1018-cama',
        type: 'cama',
        label: 'Cama ejecutivo',
        description: 'Confort para larga distancia',
        priceArsCents: 49_000_00,
        availableSeats: 18,
      },
    ],
    terms: ['Pasaje nominativo. Documento obligatorio.', 'Cambios permitidos hasta 6 horas antes.'],
    hasPromotion: false,
    lowSeats: false,
  },
  // ── Extra: BA → Rosario night ──
  {
    id: 'bus-1019',
    company: {
      id: 'company-plusmar-5',
      name: 'Plusmar',
      legalName: 'Transportes Automotores Plusmar S.A.',
      fiscalAddress: 'Av. Ramos Mejía 1680, Retiro, CABA',
      logoText: 'PL',
    },
    originCity: 'Buenos Aires',
    destinationCity: 'Rosario',
    departureTerminal: 'Terminal Retiro, plataforma 22',
    destinationTerminal: 'Terminal Rosario, dársena 6',
    departureAt: retiroRosario2Departure.toISOString(),
    arrivalAt: retiroRosario2Arrival.toISOString(),
    duration: '4h 00m',
    amenities: ['ticket', 'recline', 'air', 'bathroom', 'drinks'],
    deckCount: 2,
    seatPrices: [
      {
        id: 'bus-1019-semi',
        type: 'semi-cama',
        label: 'Semi cama',
        description: 'Servicio nocturno express',
        priceArsCents: 23_000_00,
        availableSeats: 28,
        promotion: {
          label: 'Promoción',
          originalPriceArsCents: 26_000_00,
        },
      },
      {
        id: 'bus-1019-cama',
        type: 'cama',
        label: 'Cama',
        description: 'Mayor espacio nocturno',
        priceArsCents: 29_000_00,
        availableSeats: 19,
      },
    ],
    terms: ['Presentate 20 minutos antes de la salida.', 'Una valija de hasta 15 kg incluida.'],
    hasPromotion: true,
    lowSeats: false,
  },
  // ── Extra: BA → Pilar midday ──
  {
    id: 'bus-1020',
    company: {
      id: 'company-el-rapido-5',
      name: 'El Rápido Internacional',
      legalName: 'El Rápido Internacional S.A.',
      fiscalAddress: 'Av. Antártida Argentina 1165, Retiro, CABA',
      logoText: 'ER',
    },
    originCity: 'Buenos Aires',
    destinationCity: 'Pilar',
    departureTerminal: 'Terminal Retiro, plataforma 4',
    destinationTerminal: 'Terminal Pilar, dársena 2',
    departureAt: retiroPilar2Departure.toISOString(),
    arrivalAt: retiroPilar2Arrival.toISOString(),
    duration: '45m',
    amenities: ['ticket', 'air'],
    deckCount: 1,
    seatPrices: [
      {
        id: 'bus-1020-semi',
        type: 'semi-cama',
        label: 'Semi cama',
        description: 'Servicio rápido metropolitano',
        priceArsCents: 5_800_00,
        availableSeats: 17,
      },
    ],
    terms: ['Sin equipaje en bodega.', 'No se permiten cambios.'],
    hasPromotion: false,
    lowSeats: false,
  },
  // ── Extra: BA → Mar del Plata late night ──
  {
    id: 'bus-1021',
    company: {
      id: 'company-cata-2',
      name: 'CATA Internacional',
      legalName: 'CATA Internacional S.A.',
      fiscalAddress: 'Av. 9 de Julio 1580, CABA',
      logoText: 'CT',
    },
    originCity: 'Buenos Aires',
    destinationCity: 'Mar del Plata',
    departureTerminal: 'Terminal Retiro, plataforma 17',
    destinationTerminal: 'Terminal Mar del Plata, dársena 11',
    departureAt: retiroMarDelPlata3Departure.toISOString(),
    arrivalAt: retiroMarDelPlata3Arrival.toISOString(),
    duration: '5h 30m',
    amenities: ['ticket', 'recline', 'air', 'bathroom', 'drinks'],
    deckCount: 2,
    seatPrices: [
      {
        id: 'bus-1021-semi',
        type: 'semi-cama',
        label: 'Semi cama',
        description: 'Servicio nocturno a la costa',
        priceArsCents: 33_000_00,
        availableSeats: 26,
      },
      {
        id: 'bus-1021-cama',
        type: 'cama',
        label: 'Cama',
        description: 'Butaca amplia reclinable',
        priceArsCents: 42_000_00,
        availableSeats: 17,
      },
      {
        id: 'bus-1021-suite',
        type: 'suite',
        label: 'Suite',
        description: 'Máximo confort nocturno',
        priceArsCents: 56_000_00,
        availableSeats: 3,
      },
    ],
    terms: [
      'El pasaje es nominativo e intransferible.',
      'Incluye una valija de hasta 20 kg.',
      'Cambios sin cargo hasta 12 horas antes.',
    ],
    hasPromotion: false,
    lowSeats: false,
  },
  createDemoBusTrip({
    id: 'bus-1022',
    company: {
      id: 'company-costera-criolla',
      name: 'Costera Criolla',
      legalName: 'Costera Criolla S.A.',
      fiscalAddress: 'Av. Antártida Argentina 1180, Retiro, CABA',
      logoText: 'CC',
    },
    destinationCity: 'Pilar',
    destinationTerminal: 'Terminal Pilar, dársena 3',
    departureHour: 18,
    departureMinute: 45,
    durationMinutes: 50,
    duration: '50m',
    departurePlatform: '6',
    amenities: ['ticket', 'air'],
    deckCount: 1,
    seatPrices: [
      {
        id: 'bus-1022-semi',
        type: 'semi-cama',
        label: 'Semi cama',
        description: 'Servicio metropolitano tarde',
        priceArsCents: 6_200_00,
        availableSeats: 21,
      },
    ],
    terms: ['Sin equipaje en bodega.', 'Presentate 15 minutos antes de la salida.'],
  }),
  createDemoBusTrip({
    id: 'bus-1023',
    company: {
      id: 'company-rutatlantica',
      name: 'Rutatlántica',
      legalName: 'Rutatlántica S.A.',
      fiscalAddress: 'Av. Ramos Mejía 1702, Retiro, CABA',
      logoText: 'RA',
    },
    destinationCity: 'Mar de Ajo',
    destinationTerminal: 'Terminal Mar de Ajó, boletería 8',
    departureHour: 21,
    departureMinute: 15,
    durationMinutes: 300,
    duration: '5h 00m',
    departurePlatform: '46',
    amenities: ['ticket', 'recline', 'air', 'bathroom', 'drinks'],
    seatPrices: [
      {
        id: 'bus-1023-semi',
        type: 'semi-cama',
        label: 'Semi cama',
        description: 'Servicio nocturno a la costa',
        priceArsCents: 30_500_00,
        availableSeats: 25,
      },
      {
        id: 'bus-1023-cama',
        type: 'cama',
        label: 'Cama',
        description: 'Butaca amplia para viaje nocturno',
        priceArsCents: 38_500_00,
        availableSeats: 15,
      },
    ],
    terms: ['Pasaje nominativo. Documento obligatorio.', 'Incluye una valija de hasta 20 kg.'],
  }),
  createDemoBusTrip({
    id: 'bus-1024',
    company: {
      id: 'company-general-urquiza',
      name: 'General Urquiza',
      legalName: 'General Urquiza S.R.L.',
      fiscalAddress: 'Av. Antártida Argentina 1190, Retiro, CABA',
      logoText: 'GU',
    },
    destinationCity: 'Rosario',
    destinationTerminal: 'Terminal Rosario, dársena 9',
    departureHour: 7,
    departureMinute: 45,
    durationMinutes: 240,
    duration: '4h 00m',
    departurePlatform: '21',
    amenities: ['ticket', 'recline', 'air', 'bathroom'],
    seatPrices: [
      {
        id: 'bus-1024-semi',
        type: 'semi-cama',
        label: 'Semi cama',
        description: 'Servicio express mañana',
        priceArsCents: 21_500_00,
        availableSeats: 32,
        promotion: {
          label: 'Promoción',
          originalPriceArsCents: 24_500_00,
        },
      },
      {
        id: 'bus-1024-cama',
        type: 'cama',
        label: 'Cama',
        description: 'Mayor espacio para trabajar',
        priceArsCents: 28_000_00,
        availableSeats: 17,
      },
    ],
    terms: ['Presentate 20 minutos antes de la salida.', 'Una valija de hasta 15 kg incluida.'],
    hasPromotion: true,
  }),
  createDemoBusTrip({
    id: 'bus-1025',
    company: {
      id: 'company-el-norte',
      name: 'El Norte Bis',
      legalName: 'El Norte Bis S.A.',
      fiscalAddress: 'Av. Misiones 41, Retiro, CABA',
      logoText: 'NB',
    },
    destinationCity: 'Santa Fe',
    destinationTerminal: 'Terminal Santa Fe, dársena 7',
    departureHour: 22,
    departureMinute: 0,
    durationMinutes: 420,
    duration: '7h 00m',
    departurePlatform: '14',
    amenities: ['ticket', 'recline', 'air', 'bathroom', 'drinks'],
    seatPrices: [
      {
        id: 'bus-1025-semi',
        type: 'semi-cama',
        label: 'Semi cama',
        description: 'Servicio nocturno directo',
        priceArsCents: 40_500_00,
        availableSeats: 26,
      },
      {
        id: 'bus-1025-cama',
        type: 'cama',
        label: 'Cama ejecutivo',
        description: 'Butaca premium nocturna',
        priceArsCents: 51_000_00,
        availableSeats: 16,
      },
    ],
    terms: ['Pasaje nominativo. Documento obligatorio.', 'Cambios permitidos hasta 6 horas antes.'],
  }),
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
          unavailable: getBusTripUnavailableSeats(trip.id),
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
    date: 'Hoy',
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
    date: 'Hoy',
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
    date: 'Hoy',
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
    id: 'trip-306',
    origin: 'Belgrano',
    destination: 'Pilar',
    departureTime: '11:15',
    arrivalTime: '12:20',
    duration: '1h 5m',
    price: 18000,
    currency: 'ARS',
    driverId: 'user-marcos',
    driverName: 'Marcos Paz',
    driverInitials: 'MP',
    driverRating: 4.6,
    seats: 3,
    availableSeats: 0,
    date: 'Ayer',
    status: 'completed',
    conditions: [],
    pendingPassengerReview: true,
  },
  {
    id: 'trip-307',
    origin: 'Recoleta',
    destination: 'La Plata',
    departureTime: '10:30',
    arrivalTime: '11:40',
    duration: '1h 10m',
    price: 14500,
    currency: 'ARS',
    driverId: 'user-cecilia',
    driverName: 'Cecilia Greirson',
    driverInitials: 'CG',
    driverRating: 4.9,
    seats: 3,
    availableSeats: 0,
    date: 'Ayer',
    status: 'completed',
    conditions: [],
    pendingPassengerReview: true,
  },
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
    date: 'Ayer',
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
    date: 'Ayer',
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
    date: 'Ayer',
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
    date: 'Ayer',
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
    date: 'Ayer',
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
    departureTime: '16:00',
    arrivalTime: '20:45',
    duration: '4h 45m',
    price: 45500,
    currency: 'ARS',
    seats: 4,
    availableSeats: 3,
    bookedSeats: 1,
    pendingRequestCount: 1,
    totalAmount: 45500,
    date: 'Hoy',
    conditions: ['No fumar', 'Mascotas pequeñas'],
    status: 'upcoming',
  },
  {
    id: 'trip-102',
    origin: 'Buenos Aires',
    destination: 'Pinamar',
    departureTime: '19:00',
    arrivalTime: '23:45',
    duration: '4h 45m',
    price: 45500,
    currency: 'ARS',
    seats: 4,
    availableSeats: 0,
    bookedSeats: 3,
    pendingRequestCount: 0,
    totalAmount: 136500,
    date: 'Hoy',
    conditions: ['Aire acondicionado', 'No fumar'],
    status: 'full',
  },
  {
    id: 'trip-103',
    origin: 'Buenos Aires',
    destination: 'Santa Fe',
    departureTime: '22:00',
    arrivalTime: '03:20',
    duration: '5h 20m',
    price: 65000,
    currency: 'ARS',
    seats: 4,
    availableSeats: 3,
    bookedSeats: 1,
    pendingRequestCount: 0,
    totalAmount: 65000,
    date: 'Hoy',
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
    price: 47000,
    currency: 'ARS',
    seats: 2,
    availableSeats: 0,
    bookedSeats: 2,
    pendingRequestCount: 0,
    totalAmount: 94000,
    date: 'Ayer',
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
    date: 'Ayer',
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
    date: 'Ayer',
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
  balance: 272000,
  currency: 'ARS',
  transactions: [
    {
      id: 'tx-1',
      description: 'Viaje a Pinamar',
      amount: 94000,
      currency: 'ARS',
      date: 'Ayer',
      type: 'credit' as const,
    },
    {
      id: 'tx-2',
      description: 'Viaje a La Plata',
      amount: 42000,
      currency: 'ARS',
      date: 'Ayer',
      type: 'credit' as const,
    },
    {
      id: 'tx-3',
      description: 'Viaje a Santa Fe',
      amount: 136000,
      currency: 'ARS',
      date: 'Ayer',
      type: 'credit' as const,
    },
  ],
};

export const demoPaymentMethods = [
  { id: 'pm-1', type: 'card' as const, label: 'Visa', last4: '4242', default: true },
  { id: 'pm-2', type: 'card' as const, label: 'Mastercard', last4: '8888', default: false },
  { id: 'pm-3', type: 'dlocal' as const, label: 'dLocal', default: false },
];
