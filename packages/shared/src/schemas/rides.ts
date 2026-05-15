import { z } from 'zod';

export const ridePublishSchema = z.object({
  originCity: z.string().min(2),
  destinationCity: z.string().min(2),
  departureAt: z.string().datetime(),
  seatPriceArsCents: z.number().int().positive(),
  availableSeats: z.number().int().min(1).max(8),
});

export type RidePublishInput = z.infer<typeof ridePublishSchema>;
