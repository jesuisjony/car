export type HomeMode = 'request' | 'offer';

type TripRoleItem = {
  driverId?: string;
};

export function getHomeModeForTripCounts(input: {
  driverTripCount: number;
  passengerTripCount: number;
}): HomeMode {
  return input.driverTripCount > input.passengerTripCount ? 'offer' : 'request';
}

export function countPassengerTripsForUser(input: {
  trips: TripRoleItem[];
  userId: string | null;
}): number {
  if (!input.userId) {
    return input.trips.length;
  }

  return input.trips.filter((trip) => trip.driverId !== input.userId).length;
}
