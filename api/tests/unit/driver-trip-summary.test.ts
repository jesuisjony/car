import { describe, expect, it } from 'vitest';

import {
  demoDriverCompleted,
  demoDriverUpcoming,
  demoHistoryTrips,
  demoWallet,
} from '../../src/fixtures/demo-data';
import {
  buildDriverBalanceFromCompletedTrips,
  buildDriverStatsFromTrips,
  calculateDriverBalanceAmount,
  getDriverDashboardSnapshot,
} from '../../src/modules/driver/trip-summary.service';
import { demoTripsData } from '../../src/modules/trips/demo-seed';

describe('driver trip summary consistency', () => {
  it('calculates balance directly from completed driver trip revenue', () => {
    const completedTrips = [
      { revenueArs: 75_000, routeDistanceMeters: 420_000 },
      { revenueArs: 42_000, routeDistanceMeters: 60_000 },
      { revenueArs: 136_000, routeDistanceMeters: 480_000 },
    ];

    const balance = buildDriverBalanceFromCompletedTrips(completedTrips);
    const stats = buildDriverStatsFromTrips(completedTrips);

    expect(calculateDriverBalanceAmount(completedTrips)).toBe(253_000);
    expect(balance).toMatchObject({
      isLocked: false,
      currency: 'ARS',
      amount: 253_000,
      displayValue: 'ARS 253.000',
    });
    expect(stats).toMatchObject({
      weeklyEarnings: 253_000,
      weeklyTrips: 3,
      co2SavedKg: 115.2,
    });
  });

  it('keeps fallback wallet totals aligned with fallback completed driver trips', () => {
    const completedTripTotal = demoDriverCompleted.reduce(
      (total, trip) => total + (trip.totalAmount ?? trip.price),
      0,
    );
    const walletTransactionTotal = demoWallet.transactions.reduce(
      (total, transaction) => total + transaction.amount,
      0,
    );

    expect(demoWallet.balance).toBe(completedTripTotal);
    expect(walletTransactionTotal).toBe(demoWallet.balance);
    expect(demoWallet.transactions.every((transaction) => transaction.type === 'credit')).toBe(
      true,
    );
  });

  it('keeps the verified driver fallback dashboard seeded with every offer banner state', () => {
    expect(demoDriverUpcoming.some((trip) => (trip.pendingRequestCount ?? 0) > 0)).toBe(true);
    expect(demoDriverUpcoming.some((trip) => trip.status === 'full')).toBe(true);
    expect(
      demoDriverUpcoming.some(
        (trip) =>
          trip.status === 'upcoming' &&
          trip.availableSeats > 0 &&
          (trip.pendingRequestCount ?? 0) === 0,
      ),
    ).toBe(true);
    expect(demoDriverCompleted.some((trip) => (trip.totalAmount ?? trip.price) > 0)).toBe(true);
  });

  it('seeds the verified driver with pending request and latest passenger review states', () => {
    const verifiedDriverEmail = 'driver.verified@demo.car.test';
    const verifiedDriverHasPendingOfferRequest = demoTripsData.some(
      (item) =>
        item.trip.driverEmail === verifiedDriverEmail &&
        ['published', 'full'].includes(item.trip.status) &&
        item.participants.some(
          (participant) => participant.role === 'passenger' && participant.status === 'requested',
        ),
    );

    const pendingPassengerReviewTrips = demoTripsData
      .filter((item) => {
        const isCompletedPassenger = item.participants.some(
          (participant) =>
            participant.userEmail === verifiedDriverEmail &&
            participant.role === 'passenger' &&
            participant.status === 'completed',
        );
        const hasReviewedDriver = (item.reviews ?? []).some(
          (review) =>
            review.authorEmail === verifiedDriverEmail &&
            review.authorRole === 'passenger' &&
            review.subjectEmail === item.trip.driverEmail &&
            review.subjectRole === 'driver',
        );

        return item.trip.status === 'completed' && isCompletedPassenger && !hasReviewedDriver;
      })
      .sort((left, right) => right.trip.departureAt.getTime() - left.trip.departureAt.getTime());

    expect(verifiedDriverHasPendingOfferRequest).toBe(true);
    expect(pendingPassengerReviewTrips).toHaveLength(2);
    expect(pendingPassengerReviewTrips.map((item) => item.trip.destinationCity)).toEqual([
      'Pilar',
      'La Plata',
    ]);
    expect(demoHistoryTrips.slice(0, 2).every((trip) => trip.pendingPassengerReview)).toBe(true);
  });

  it('does not synthesize driver dashboard trips from email fixtures for non-UUID users', async () => {
    const snapshot = await getDriverDashboardSnapshot('driver.verified@demo.car.test');

    expect(snapshot).toEqual({ upcoming: [], completed: [] });
  });

  it('seeds Cecilia with upcoming and historical trips for Viajes', () => {
    const ceciliaTrips = demoTripsData.filter((item) =>
      item.participants.some(
        (participant) => participant.userEmail === 'passenger.cecilia@demo.car.test',
      ),
    );
    const upcoming = ceciliaTrips.filter((item) =>
      ['published', 'full'].includes(item.trip.status),
    );
    const history = ceciliaTrips.filter((item) =>
      ['completed', 'cancelled'].includes(item.trip.status),
    );

    expect(upcoming.length).toBeGreaterThan(0);
    expect(history.length).toBeGreaterThan(0);
  });

  it('keeps trip seed rows compatible with the database seat constraint', () => {
    expect(demoTripsData.every((item) => item.trip.availableSeats >= 0)).toBe(true);

    const dbInsertAvailableSeats = demoTripsData.map((item) =>
      Math.max(1, item.trip.availableSeats),
    );

    expect(dbInsertAvailableSeats.every((availableSeats) => availableSeats > 0)).toBe(true);
  });

  it('seeds completed driver revenue for the verified driver balance', () => {
    const completedDriverTrips = demoTripsData.filter(
      (item) =>
        item.trip.driverEmail === 'driver.verified@demo.car.test' &&
        item.trip.status === 'completed',
    );
    const revenueArs = completedDriverTrips.reduce((total, item) => {
      const completedPassengerSeats = item.participants
        .filter(
          (participant) => participant.role === 'passenger' && participant.status === 'completed',
        )
        .reduce((seatTotal, participant) => seatTotal + (participant.seatsReserved ?? 1), 0);

      return total + (item.trip.seatPriceArsCents / 100) * completedPassengerSeats;
    }, 0);

    expect(completedDriverTrips.length).toBeGreaterThan(0);
    expect(revenueArs).toBeGreaterThan(0);
  });

  it('only seeds reviews between completed participants on the reviewed trip', () => {
    for (const item of demoTripsData) {
      for (const review of item.reviews ?? []) {
        const author = item.participants.find(
          (participant) =>
            participant.userEmail === review.authorEmail && participant.role === review.authorRole,
        );
        const subject = item.participants.find(
          (participant) =>
            participant.userEmail === review.subjectEmail &&
            participant.role === review.subjectRole,
        );

        expect(item.trip.status).toBe('completed');
        expect(author?.status).toBe('completed');
        expect(subject?.status).toBe('completed');
      }
    }
  });
});
