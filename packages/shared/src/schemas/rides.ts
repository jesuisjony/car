import { z } from 'zod';

export const luggageSizeSchema = z.enum(['small', 'medium', 'large']);

export const luggagePieceCountSchema = z.number().int().min(0).max(20);

export const luggageCapacitySchema = z.object({
  small: luggagePieceCountSchema,
  medium: luggagePieceCountSchema,
  large: luggagePieceCountSchema,
});

export const ridePublishSchema = z.object({
  originCity: z.string().min(2),
  destinationCity: z.string().min(2),
  departureAt: z.string().datetime(),
  seatPriceArsCents: z.number().int().positive(),
  availableSeats: z.number().int().min(1).max(8),
  luggageCapacity: luggageCapacitySchema,
});

export type LuggageSize = z.infer<typeof luggageSizeSchema>;
export type LuggageCapacity = z.infer<typeof luggageCapacitySchema>;
export type RidePublishInput = z.infer<typeof ridePublishSchema>;
