import { describe, expect, it } from 'vitest';

import { countPassengerTripsForUser, getHomeModeForTripCounts } from '../src/lib/homeMode';

describe('home mode selection', () => {
  it('shows offer when driver trips are greater than passenger trips', () => {
    expect(getHomeModeForTripCounts({ driverTripCount: 3, passengerTripCount: 1 })).toBe('offer');
  });

  it('shows request when there are no trips', () => {
    expect(getHomeModeForTripCounts({ driverTripCount: 0, passengerTripCount: 0 })).toBe('request');
  });

  it('shows request when passenger trips are greater than driver trips', () => {
    expect(getHomeModeForTripCounts({ driverTripCount: 1, passengerTripCount: 3 })).toBe('request');
  });

  it('does not count current-user driver trips as passenger trips', () => {
    expect(
      countPassengerTripsForUser({
        userId: 'user-1',
        trips: [{ driverId: 'user-1' }, { driverId: 'user-2' }, {}],
      }),
    ).toBe(2);
  });
});
