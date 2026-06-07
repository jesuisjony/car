import type { DemoAuthAccount } from '@car/shared';

export type DemoPersonaGroup = 'drivers' | 'passengers' | 'admin';

export type DemoPersonaShowcaseItem = {
  accountKey: DemoAuthAccount['key'];
  group: DemoPersonaGroup;
  title: string;
  description: string;
};

export const demoPersonaShowcase: DemoPersonaShowcaseItem[] = [
  {
    accountKey: 'verified-driver',
    group: 'drivers',
    title: 'Verified driver',
    description: 'Fully verified driver for offer, wallet, and trip management flows.',
  },
  {
    accountKey: 'driver-upgrade',
    group: 'drivers',
    title: 'Driver upgrade',
    description: 'Identity verified without an Argentine license yet — useful for upgrade gates.',
  },
  {
    accountKey: 'driver-costa',
    group: 'drivers',
    title: 'Coast driver',
    description: 'Atlantic coast routes with Mar del Plata and Mar de Ajó inventory.',
  },
  {
    accountKey: 'driver-metro',
    group: 'drivers',
    title: 'Metro driver',
    description: 'Short metro-area trips with generous luggage defaults.',
  },
  {
    accountKey: 'driver-litoral',
    group: 'drivers',
    title: 'Litoral driver',
    description: 'Rosario and Santa Fe corridor trips for regional search demos.',
  },
  {
    accountKey: 'verified-passenger',
    group: 'passengers',
    title: 'Verified passenger',
    description: 'Fully verified passenger with the richest booking and trip history.',
  },
  {
    accountKey: 'unverified-passenger',
    group: 'passengers',
    title: 'Onboarding passenger',
    description: 'Phone not verified yet — onboarding and verification gating.',
  },
  {
    accountKey: 'superadmin',
    group: 'admin',
    title: 'Superadmin',
    description: 'Platform administration and elevated role checks.',
  },
  {
    accountKey: 'moderator',
    group: 'admin',
    title: 'Moderator',
    description: 'Community moderation and review workflows.',
  },
];

export const demoPersonaGroupLabels: Record<DemoPersonaGroup, string> = {
  drivers: 'Drivers',
  passengers: 'Passengers',
  admin: 'Admin',
};

export const demoStackItems = [
  'Expo Router',
  'Elysia + Bun',
  'Postgres + PostGIS',
  'Drizzle ORM',
  'TanStack Query',
  'NativeWind + UI kit',
  'Zustand + RHF + Zod',
  'MapLibre maps',
];

export const demoFeatureItems = [
  'Ride search + publishing',
  'Driver offers + earnings',
  'Bus search + seat maps',
  'Identity + vehicle review',
  'Wallet + payouts',
  'Trip chat + reviews',
  'es-AR, en-US, pt-BR, ru',
];

export const demoIntegrationItems = [
  'dLocal payments',
  'Didit identity',
  'P10 bus inventory',
  'OSRM / Valhalla',
  'GeoRef + Nominatim',
  'Expo Push + Chatwoot',
  'PostHog analytics',
];
