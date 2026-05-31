import type { DriverDashboardResponse, DriverDashboardTrip } from '@car/shared';

import { sql } from '../../lib/db';

type DriverTripRow = {
  id: string;
  status: string;
  pickupPointName: string;
  dropoffPointName: string;
  routeDurationSeconds: number;
  routeDistanceMeters: number;
  departureAt: string;
  availableSeats: number;
  seatPriceArsCents: number;
  passengerSeats: number;
  confirmedSeats: number;
  pendingRequestCount: number;
};

type PendingRequestRow = {
  id: string;
  tripId: string;
  userId: string;
  passengerName: string;
  seatsReserved: number;
  requestedAt: string;
};

export type DriverDashboardTripWithRevenue = DriverDashboardTrip & {
  revenueArs: number;
  routeDistanceMeters: number;
};

export type DriverDashboardSnapshot = {
  upcoming: DriverDashboardTripWithRevenue[];
  completed: DriverDashboardTripWithRevenue[];
};

const DRIVER_DASHBOARD_LOCALE = 'es-AR';

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function formatDuration(seconds: number): string {
  const totalMinutes = Math.max(1, Math.round(seconds / 60));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours === 0) {
    return `${minutes} min`;
  }

  if (minutes === 0) {
    return `${hours} h`;
  }

  return `${hours} h ${minutes} min`;
}

function formatTripDate(date: Date): string {
  return new Intl.DateTimeFormat(DRIVER_DASHBOARD_LOCALE, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'America/Argentina/Buenos_Aires',
  }).format(date);
}

function formatTripTime(date: Date): string {
  return new Intl.DateTimeFormat(DRIVER_DASHBOARD_LOCALE, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'America/Argentina/Buenos_Aires',
  }).format(date);
}

function getInitials(name: string): string {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

  return initials || 'U';
}

function mapDriverTrip(
  row: DriverTripRow,
  pendingRequests: PendingRequestRow[] = [],
): DriverDashboardTripWithRevenue {
  const departureAt = new Date(row.departureAt);
  const arrivalAt = new Date(departureAt.getTime() + row.routeDurationSeconds * 1000);
  const passengerSeats = Math.max(0, row.passengerSeats);
  const confirmedSeats = Math.max(0, row.confirmedSeats);
  const pendingRequestCount = Math.max(0, row.pendingRequestCount);
  const seatPriceArs = Math.round(row.seatPriceArsCents / 100);
  const completedRevenueArs = seatPriceArs * passengerSeats;
  const upcomingBookedAmountArs = seatPriceArs * confirmedSeats;
  const revenueArs = row.status === 'completed' ? completedRevenueArs : 0;
  const bookedSeats = row.status === 'completed' ? passengerSeats : confirmedSeats;
  const totalAmount = row.status === 'completed' ? completedRevenueArs : upcomingBookedAmountArs;

  return {
    id: row.id,
    origin: row.pickupPointName,
    destination: row.dropoffPointName,
    departureTime: formatTripTime(departureAt),
    arrivalTime: formatTripTime(arrivalAt),
    duration: formatDuration(row.routeDurationSeconds),
    price: row.status === 'completed' ? revenueArs : seatPriceArs,
    currency: 'ARS',
    seats: row.status === 'completed' ? passengerSeats : row.availableSeats + confirmedSeats,
    availableSeats: row.availableSeats,
    bookedSeats,
    pendingRequestCount,
    pendingRequests: pendingRequests.map((request) => ({
      id: request.id,
      userId: request.userId,
      passengerName: request.passengerName,
      passengerInitials: getInitials(request.passengerName),
      seatsReserved: Math.max(1, request.seatsReserved),
      requestedAt: request.requestedAt,
    })),
    totalAmount,
    date: formatTripDate(departureAt),
    conditions: [],
    status: row.status === 'completed' ? 'completed' : row.status === 'full' ? 'full' : 'upcoming',
    revenueArs,
    routeDistanceMeters: row.routeDistanceMeters,
  };
}

async function listPendingRequestsByTripId(
  tripIds: string[],
): Promise<Map<string, PendingRequestRow[]>> {
  if (tripIds.length === 0) {
    return new Map();
  }

  const rows = await sql<PendingRequestRow[]>`
    SELECT
      p.id::text AS id,
      p.trip_id::text AS "tripId",
      p.user_id::text AS "userId",
      passenger.full_name AS "passengerName",
      p.seats_reserved AS "seatsReserved",
      p.requested_at::text AS "requestedAt"
    FROM trip_participants p
    INNER JOIN users passenger ON passenger.id = p.user_id
    WHERE p.trip_id = ANY(${tripIds}::uuid[])
      AND p.role = 'passenger'
      AND p.status = 'requested'
      AND p.deleted_at IS NULL
    ORDER BY p.requested_at ASC
  `;

  const requestsByTripId = new Map<string, PendingRequestRow[]>();

  for (const row of rows) {
    const requests = requestsByTripId.get(row.tripId) ?? [];
    requests.push(row);
    requestsByTripId.set(row.tripId, requests);
  }

  return requestsByTripId;
}

function isMissingTripsSchemaError(error: unknown): boolean {
  let current: unknown = error;

  while (typeof current === 'object' && current !== null) {
    const candidate = current as { code?: unknown; cause?: unknown };

    if (candidate.code === '42P01') {
      return true;
    }

    current = candidate.cause;
  }

  return false;
}

export async function listDriverTrips(
  userId: string,
  timeframe: 'upcoming' | 'completed',
): Promise<DriverDashboardTripWithRevenue[]> {
  if (!isUuid(userId)) {
    return [];
  }

  const statusFilter =
    timeframe === 'upcoming'
      ? sql`AND t.status IN ('published', 'full') AND t.departure_at >= now()`
      : sql`AND t.status = 'completed'`;
  const orderDirection = timeframe === 'upcoming' ? sql`ASC` : sql`DESC`;

  const rows = await sql<DriverTripRow[]>`
    SELECT
      t.id::text AS id,
      t.status::text AS status,
      COALESCE(pickup_city.name, t.pickup_point_name) AS "pickupPointName",
      COALESCE(destination_city.name, t.dropoff_point_name) AS "dropoffPointName",
      t.route_duration_seconds AS "routeDurationSeconds",
      t.route_distance_meters AS "routeDistanceMeters",
      t.departure_at::text AS "departureAt",
      t.available_seats AS "availableSeats",
      t.seat_price_ars_cents AS "seatPriceArsCents",
      COALESCE(SUM(
        CASE
          WHEN p.role = 'passenger' AND p.status = 'completed'
          THEN p.seats_reserved
          ELSE 0
        END
      ), 0)::int AS "passengerSeats",
      COALESCE(SUM(
        CASE
          WHEN p.role = 'passenger' AND p.status IN ('confirmed', 'completed')
          THEN p.seats_reserved
          ELSE 0
        END
      ), 0)::int AS "confirmedSeats",
      COUNT(*) FILTER (
        WHERE p.role = 'passenger' AND p.status = 'requested'
      )::int AS "pendingRequestCount"
    FROM trips t
    LEFT JOIN trip_participants p ON p.trip_id = t.id AND p.deleted_at IS NULL
    LEFT JOIN cities pickup_city ON pickup_city.id = t.pickup_city_id
    LEFT JOIN cities destination_city ON destination_city.id = t.destination_city_id
    WHERE t.driver_user_id = ${userId}::uuid
      AND t.deleted_at IS NULL
      ${statusFilter}
    GROUP BY t.id, pickup_city.name, destination_city.name
    ORDER BY t.departure_at ${orderDirection}
    LIMIT 20
  `;

  const pendingRequestsByTripId = await listPendingRequestsByTripId(rows.map((row) => row.id));

  return rows.map((row) => mapDriverTrip(row, pendingRequestsByTripId.get(row.id) ?? []));
}

export async function getDriverDashboardSnapshot(userId: string): Promise<DriverDashboardSnapshot> {
  try {
    const [upcoming, completed] = await Promise.all([
      listDriverTrips(userId, 'upcoming'),
      listDriverTrips(userId, 'completed'),
    ]);

    return { upcoming, completed };
  } catch (error) {
    if (isMissingTripsSchemaError(error)) {
      return { upcoming: [], completed: [] };
    }

    throw error;
  }
}

export function calculateDriverBalanceAmount(
  completedTrips: Array<Pick<DriverDashboardTripWithRevenue, 'revenueArs'>>,
): number {
  return completedTrips.reduce((total, trip) => total + trip.revenueArs, 0);
}

export function buildDriverStatsFromTrips(
  completedTrips: Array<Pick<DriverDashboardTripWithRevenue, 'revenueArs' | 'routeDistanceMeters'>>,
): DriverDashboardResponse['stats'] {
  const weeklyEarnings = calculateDriverBalanceAmount(completedTrips);
  const totalDistanceMeters = completedTrips.reduce(
    (total, trip) => total + trip.routeDistanceMeters,
    0,
  );

  return {
    weeklyEarnings,
    weeklyChangePercent: 0,
    weeklyTrips: completedTrips.length,
    co2SavedKg: Number(((totalDistanceMeters / 1000) * 0.12).toFixed(1)),
  };
}

export function buildDriverBalanceFromCompletedTrips(
  completedTrips: Array<Pick<DriverDashboardTripWithRevenue, 'revenueArs'>>,
): DriverDashboardResponse['balance'] {
  const amount = calculateDriverBalanceAmount(completedTrips);

  return {
    isLocked: false,
    displayValue: `ARS ${amount.toLocaleString(DRIVER_DASHBOARD_LOCALE)}`,
    currency: 'ARS',
    amount,
    subtitle: `${completedTrips.length} viajes completados disponibles para liquidar`,
  };
}
