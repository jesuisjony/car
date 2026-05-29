import { z } from 'zod';

import { externalReputationBannerSchema } from './external-reputation';

export const driverDashboardNextActionSchema = z.enum([
  'create_driver_profile',
  'start_identity_verification',
  'wait_for_review',
  'none',
]);

// Keep publishing requirements intentionally narrow: identity is the only hard blocker.
export const driverDashboardMissingRequirementSchema = z.enum(['identity']);

export const driverDashboardTripSchema = z.object({
  id: z.string().min(1),
  origin: z.string().min(1),
  destination: z.string().min(1),
  departureTime: z.string().min(1),
  arrivalTime: z.string().min(1),
  duration: z.string().min(1),
  price: z.number().nonnegative(),
  currency: z.string().min(1),
  seats: z.number().int().nonnegative(),
  availableSeats: z.number().int().nonnegative(),
  bookedSeats: z.number().int().nonnegative().optional(),
  pendingRequestCount: z.number().int().nonnegative().optional(),
  pendingRequests: z
    .array(
      z.object({
        id: z.string().min(1),
        userId: z.string().min(1),
        passengerName: z.string().min(1),
        passengerInitials: z.string().min(1),
        seatsReserved: z.number().int().positive(),
        requestedAt: z.string().min(1),
      }),
    )
    .optional(),
  totalAmount: z.number().nonnegative().optional(),
  date: z.string().min(1),
  conditions: z.array(z.string()),
  status: z.string().min(1),
});

export const driverDashboardResponseSchema = z.object({
  profile: z.object({
    hasDriverProfile: z.boolean(),
    canCreateTrips: z.boolean(),
    nextAction: driverDashboardNextActionSchema,
    missingRequirements: z.array(driverDashboardMissingRequirementSchema),
    statusLabel: z.string().min(1),
    statusDescription: z.string().min(1),
  }),
  balance: z.object({
    isLocked: z.boolean(),
    displayValue: z.string().min(1),
    currency: z.string().min(1),
    amount: z.number().nonnegative().nullable(),
    subtitle: z.string().min(1),
  }),
  stats: z
    .object({
      weeklyEarnings: z.number().nonnegative(),
      weeklyChangePercent: z.number(),
      weeklyTrips: z.number().int().nonnegative(),
      co2SavedKg: z.number().nonnegative(),
    })
    .nullable(),
  trips: z.object({
    upcoming: z.array(driverDashboardTripSchema),
    completed: z.array(driverDashboardTripSchema),
  }),
  externalReputationImport: externalReputationBannerSchema.nullable(),
});

export type DriverDashboardNextAction = z.infer<typeof driverDashboardNextActionSchema>;
export type DriverDashboardMissingRequirement = z.infer<
  typeof driverDashboardMissingRequirementSchema
>;
export type DriverDashboardTrip = z.infer<typeof driverDashboardTripSchema>;
export type DriverDashboardResponse = z.infer<typeof driverDashboardResponseSchema>;
