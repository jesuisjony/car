import { z } from 'zod';

export const luggageSizeSchema = z.enum(['small', 'medium', 'large']);

export const luggagePieceCountSchema = z.number().int().min(0).max(20);

export const luggageCapacitySchema = z.object({
  small: luggagePieceCountSchema,
  medium: luggagePieceCountSchema,
  large: luggagePieceCountSchema,
});

export const tripPreferencesSchema = z.object({
  smoking: z.boolean(),
  children: z.boolean(),
  pets: z.boolean(),
});

export const defaultTripPreferences = {
  smoking: true,
  children: true,
  pets: true,
} satisfies z.infer<typeof tripPreferencesSchema>;

export const tripPublishSchema = z.object({
  originCity: z.string().min(2),
  destinationCity: z.string().min(2),
  originLatitude: z.number().finite().min(-90).max(90).optional(),
  originLongitude: z.number().finite().min(-180).max(180).optional(),
  destinationLatitude: z.number().finite().min(-90).max(90).optional(),
  destinationLongitude: z.number().finite().min(-180).max(180).optional(),
  departureAt: z.string().datetime(),
  seatPriceArsCents: z.number().int().positive(),
  availableSeats: z.number().int().min(1).max(8),
  luggageCapacity: luggageCapacitySchema,
  tripPreferences: tripPreferencesSchema.default(defaultTripPreferences),
});

export const createTripSchema = z.object({
  pickupCityId: z.string().uuid().optional(),
  destinationCityId: z.string().uuid().optional(),
  pickupPointName: z.string().trim().min(2).max(160),
  pickupPointLatitude: z.number().finite().min(-90).max(90),
  pickupPointLongitude: z.number().finite().min(-180).max(180),
  dropoffPointName: z.string().trim().min(2).max(160),
  dropoffPointLatitude: z.number().finite().min(-90).max(90),
  dropoffPointLongitude: z.number().finite().min(-180).max(180),
  departureAt: z.coerce.date(),
  availableSeats: z.number().int().min(1).max(8),
  tripPreferences: tripPreferencesSchema.default(defaultTripPreferences),
  seatPriceArsCents: z.number().int().positive(),
});

export const searchTripsSchema = z
  .object({
    pickupLatitude: z.number().finite().min(-90).max(90),
    pickupLongitude: z.number().finite().min(-180).max(180),
    dropoffLatitude: z.number().finite().min(-90).max(90),
    dropoffLongitude: z.number().finite().min(-180).max(180),
    seats: z.number().int().min(1).max(8).default(1),
    exactRadiusMeters: z.number().int().min(250).max(10000).default(3000),
    corridorRadiusMeters: z.number().int().min(500).max(15000).default(7000),
    departureWindowStart: z.coerce.date().optional(),
    departureWindowEnd: z.coerce.date().optional(),
    limit: z.number().int().min(1).max(50).default(30),
  })
  .transform((value) => ({
    ...value,
    departureWindowStart: value.departureWindowStart ?? new Date(),
    departureWindowEnd: value.departureWindowEnd ?? new Date(Date.now() + 1000 * 60 * 60 * 24 * 30),
  }));

export function toTripPublishPayload(input: z.infer<typeof createTripSchema>): TripPublishInput {
  return tripPublishSchema.parse({
    originCity: input.pickupPointName,
    destinationCity: input.dropoffPointName,
    originLatitude: input.pickupPointLatitude,
    originLongitude: input.pickupPointLongitude,
    destinationLatitude: input.dropoffPointLatitude,
    destinationLongitude: input.dropoffPointLongitude,
    departureAt: input.departureAt.toISOString(),
    seatPriceArsCents: input.seatPriceArsCents,
    availableSeats: input.availableSeats,
    luggageCapacity: {
      small: 0,
      medium: 0,
      large: 0,
    },
    tripPreferences: input.tripPreferences,
  });
}

export type LuggageSize = z.infer<typeof luggageSizeSchema>;
export type LuggageCapacity = z.infer<typeof luggageCapacitySchema>;
export type TripPreferences = z.infer<typeof tripPreferencesSchema>;
export type TripPublishInput = z.infer<typeof tripPublishSchema>;
