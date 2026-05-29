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

export type LuggageSize = z.infer<typeof luggageSizeSchema>;
export type LuggageCapacity = z.infer<typeof luggageCapacitySchema>;
export type TripPreferences = z.infer<typeof tripPreferencesSchema>;
export type TripPublishInput = z.infer<typeof tripPublishSchema>;
