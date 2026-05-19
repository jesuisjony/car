// ─────────────────────────────────────────────────────────────
// Demo / test data for all API modules
// This file is the single source of truth for mock responses.
// When real DB queries replace these, only the route handlers change.
// ─────────────────────────────────────────────────────────────

import type { LuggageCapacity } from '@car/shared';

// ─── Users ──────────────────────────────────────────────────

export const demoUsers = [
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
]);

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
  availableSeats: number;
  luggageCapacity: LuggageCapacity;
};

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

export const demoRides: DemoRide[] = [
  {
    id: 'ride-1',
    originCity: 'Palermo',
    destinationCity: 'Retiro',
    departureAt: new Date().toISOString(),
    seatPriceArsCents: 2500,
    availableSeats: 1,
    luggageCapacity: standardLuggageCapacity,
  },
  {
    id: 'ride-2',
    originCity: 'Palermo',
    destinationCity: 'Retiro',
    departureAt: new Date(Date.now() + 3600000).toISOString(),
    seatPriceArsCents: 2200,
    availableSeats: 2,
    luggageCapacity: trunkFriendlyLuggageCapacity,
  },
  {
    id: 'ride-3',
    originCity: 'Palermo',
    destinationCity: 'Retiro',
    departureAt: new Date(Date.now() + 7200000).toISOString(),
    seatPriceArsCents: 2000,
    availableSeats: 1,
    luggageCapacity: compactLuggageCapacity,
  },
];

export const demoRideDetails = new Map([
  [
    'ride-1',
    {
      id: 'ride-1',
      originCity: 'Palermo',
      destinationCity: 'Retiro',
      departureAt: new Date().toISOString(),
      seatPriceArsCents: 2500,
      driverId: 'user-cecilia',
      driverName: 'Cecilia Greirson',
      driverInitials: 'CG',
      driverRating: 4.9,
      driverTripCount: 27,
      driverLocation: 'Palermo, Buenos Aires',
      seats: 2,
      availableSeats: 1,
      luggageCapacity: standardLuggageCapacity,
      duration: '20m',
      conditions: ['Aire acondicionado', 'Mascotas pequeñas'],
      meetingPoint: 'Esquina de Av. Santa Fe y Callao',
    },
  ],
  [
    'ride-2',
    {
      id: 'ride-2',
      originCity: 'Palermo',
      destinationCity: 'Retiro',
      departureAt: new Date(Date.now() + 3600000).toISOString(),
      seatPriceArsCents: 2200,
      driverId: 'user-manuel',
      driverName: 'Manuel Belgrano',
      driverInitials: 'MB',
      driverRating: 4.7,
      driverTripCount: 43,
      driverLocation: 'Retiro, Buenos Aires',
      seats: 3,
      availableSeats: 2,
      luggageCapacity: trunkFriendlyLuggageCapacity,
      duration: '25m',
      conditions: ['No fumar'],
      meetingPoint: 'Estación Retiro',
    },
  ],
  [
    'ride-3',
    {
      id: 'ride-3',
      originCity: 'Palermo',
      destinationCity: 'Retiro',
      departureAt: new Date(Date.now() + 7200000).toISOString(),
      seatPriceArsCents: 2000,
      driverId: 'user-lucia',
      driverName: 'Lucía Herrera',
      driverInitials: 'LH',
      driverRating: 4.8,
      driverTripCount: 15,
      driverLocation: 'La Plata, Buenos Aires',
      seats: 2,
      availableSeats: 1,
      luggageCapacity: compactLuggageCapacity,
      duration: '22m',
      conditions: ['Música suave'],
      meetingPoint: 'Subte Linea D - Bulnes',
    },
  ],
]);

// ─── Trips (passenger bookings) ─────────────────────────────

export const demoUpcomingTrips = [
  {
    id: 'trip-201',
    origin: 'Buenos Aires',
    destination: 'Pinamar',
    departureTime: '08:30',
    arrivalTime: '12:30',
    duration: '4h',
    price: 18500,
    currency: 'ARS',
    driverId: 'user-manuel',
    driverName: 'Manuel Belgrano',
    driverInitials: 'MB',
    driverRating: 4.7,
    seats: 3,
    availableSeats: 1,
    date: 'Sábado 17 de mayo',
    status: 'upcoming',
    conditions: ['No fumar'],
  },
  {
    id: 'trip-202',
    origin: 'Palermo',
    destination: 'Retiro',
    departureTime: '18:45',
    arrivalTime: '19:05',
    duration: '20m',
    price: 2500,
    currency: 'ARS',
    driverId: 'user-cecilia',
    driverName: 'Cecilia Greirson',
    driverInitials: 'CG',
    driverRating: 4.9,
    seats: 2,
    availableSeats: 1,
    date: 'Hoy',
    status: 'upcoming',
    conditions: ['Aire acondicionado'],
  },
];

export const demoHistoryTrips = [
  {
    id: 'trip-301',
    origin: 'Retiro, Buenos Aires',
    destination: 'Mar del Plata',
    departureTime: '10:00',
    arrivalTime: '14:00',
    duration: '4h',
    price: 12400,
    currency: 'ARS',
    driverId: 'user-cecilia',
    driverName: 'Cecilia Greirson',
    driverInitials: 'CG',
    driverRating: 4.9,
    seats: 2,
    availableSeats: 0,
    date: '15 Dic 2025',
    status: 'completed',
    conditions: [],
  },
  {
    id: 'trip-302',
    origin: 'La Plata',
    destination: 'Córdoba',
    departureTime: '06:00',
    arrivalTime: '12:30',
    duration: '6h 30m',
    price: 28000,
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
    origin: 'Rosario',
    destination: 'Buenos Aires',
    departureTime: '14:00',
    arrivalTime: '17:30',
    duration: '3h 30m',
    price: 15000,
    currency: 'ARS',
    driverId: 'user-lucia',
    driverName: 'Lucía Herrera',
    driverInitials: 'LH',
    driverRating: 4.8,
    seats: 3,
    availableSeats: 0,
    date: '5 Oct 2025',
    status: 'cancelled',
    conditions: [],
  },
];

export const demoActiveTrip = {
  id: 'trip-401',
  origin: 'Retiro, Buenos Aires',
  destination: 'Mar del Plata',
  departureTime: '08:30',
  arrivalTime: '12:30',
  duration: '4h',
  price: 12400,
  currency: 'ARS',
  driverId: 'user-cecilia',
  driverName: 'Cecilia Greirson',
  driverInitials: 'CG',
  driverRating: 4.9,
  seats: 2,
  availableSeats: 0,
  date: 'Hoy',
  status: 'active',
  conditions: ['No fumar'],
};

// ─── Driver ─────────────────────────────────────────────────

export const demoDriverStats = {
  weeklyEarnings: 12400,
  weeklyChangePercent: 18,
  weeklyTrips: 4,
  co2SavedKg: 12.4,
};

export const demoDriverUpcoming = [
  {
    id: 'trip-101',
    origin: 'Buenos Aires',
    destination: 'Pinamar',
    departureTime: '08:30',
    arrivalTime: '12:30',
    duration: '4h',
    price: 2500,
    currency: 'ARS',
    seats: 3,
    availableSeats: 2,
    date: 'Sábado 17 de mayo',
    conditions: ['No fumar', 'Mascotas pequeñas'],
    status: 'upcoming',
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
