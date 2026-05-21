import { z } from 'zod';

export const busSeatTypeSchema = z.enum(['semi-cama', 'cama', 'suite']);

export const busAmenitySchema = z.enum(['ticket', 'recline', 'air', 'bathroom', 'drinks']);

export const busDocumentTypeSchema = z.enum(['dni', 'passport', 'foreign_id']);

export const busPaymentMethodSchema = z.enum(['card', 'mercado_pago', 'modo', 'transfer']);

export const busPassengerTypeSchema = z.enum(['adult', 'kid', 'older']);

export const busBookingProviderSchema = z.enum(['demo', 'p10', 'official']);

export const busReservationStatusSchema = z.enum([
  'draft',
  'seat_held',
  'passenger_data_loaded',
  'pending_payment',
  'handoff_required',
  'confirmed',
  'expired',
  'failed',
]);

export const busPassengerGenderSchema = z.enum([
  'female',
  'male',
  'non_binary',
  'prefer_not_to_say',
]);

export const busSeatPriceSchema = z.object({
  id: z.string().min(1),
  type: busSeatTypeSchema,
  label: z.string().min(1),
  description: z.string().min(1),
  priceArsCents: z.number().int().positive(),
  availableSeats: z.number().int().min(0),
  promotion: z
    .object({
      label: z.string().min(1),
      originalPriceArsCents: z.number().int().positive(),
    })
    .optional(),
});

export const busCompanySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  legalName: z.string().min(1),
  fiscalAddress: z.string().min(1),
  logoText: z.string().min(1).max(3),
});

export const busTripSummarySchema = z.object({
  id: z.string().min(1),
  provider: busBookingProviderSchema.optional(),
  company: busCompanySchema,
  originCity: z.string().min(1),
  destinationCity: z.string().min(1),
  departureTerminal: z.string().min(1),
  destinationTerminal: z.string().min(1),
  departureAt: z.string().datetime(),
  arrivalAt: z.string().datetime(),
  duration: z.string().min(1),
  amenities: z.array(busAmenitySchema),
  seatPrices: z.array(busSeatPriceSchema).min(1),
  deckCount: z.number().int().min(1).max(2),
  terms: z.array(z.string().min(1)).min(1),
  hasPromotion: z.boolean(),
  lowSeats: z.boolean(),
});

export const busTripDetailSchema = busTripSummarySchema.extend({
  seats: z.array(
    z.object({
      number: z.string().min(1),
      seatTypeId: z.string().min(1),
      deck: z.number().int().min(1).max(2),
      available: z.boolean(),
    }),
  ),
});

export const busLowestPriceReferenceSchema = z.object({
  originCity: z.string().min(1),
  destinationCity: z.string().min(1),
  date: z.string().min(1),
  lowestPriceArsCents: z.number().int().positive(),
  companyName: z.string().min(1),
  departureAt: z.string().datetime(),
  seatTypeLabel: z.string().min(1),
});

export const busPriceReferenceResponseSchema = z.object({
  enabled: z.boolean(),
  reference: busLowestPriceReferenceSchema.nullable(),
});

export const busPassengerDetailsSchema = z.object({
  passengerType: busPassengerTypeSchema,
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(8),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  nationality: z.string().length(2),
  gender: busPassengerGenderSchema,
  document: z.object({
    issuanceCountry: z.string().length(2),
    type: busDocumentTypeSchema,
    number: z.string().min(5),
  }),
});

export const busPassengerSeatSchema = z.object({
  seatNumber: z.string().min(1),
  passenger: busPassengerDetailsSchema,
});

export const busCheckoutRequestSchema = z.object({
  tripId: z.string().min(1),
  seatTypeId: z.string().min(1),
  passengers: z.array(busPassengerSeatSchema).min(1).max(5),
  paymentMethod: busPaymentMethodSchema,
});

export const busCreateReservationRequestSchema = busCheckoutRequestSchema.omit({
  paymentMethod: true,
});

export const busBookingProviderCapabilitiesSchema = z.object({
  provider: busBookingProviderSchema,
  searchTrips: z.boolean(),
  tripDetails: z.boolean(),
  seatMap: z.boolean(),
  createReservation: z.boolean(),
  loadPassengerData: z.boolean(),
  payment: z.boolean(),
  officialIntegrationRequired: z.boolean(),
});

export const busReservationSchema = z.object({
  id: z.string().min(1),
  status: busReservationStatusSchema,
  provider: busBookingProviderSchema,
  tripId: z.string().min(1),
  seatNumbers: z.array(z.string().min(1)).min(1).max(5),
  seatNumber: z.string().min(1),
  seatType: z.string().min(1),
  passengerNames: z.array(z.string().min(1)).min(1).max(5),
  passengerName: z.string().min(1),
  passengers: z.array(busPassengerDetailsSchema).min(1).max(5),
  passenger: busPassengerDetailsSchema,
  totalArsCents: z.number().int().positive(),
  providerReservationId: z.string().min(1).nullable(),
  handoffUrl: z.string().url().nullable(),
  paymentRequired: z.boolean(),
});

export type BusSeatType = z.infer<typeof busSeatTypeSchema>;
export type BusAmenity = z.infer<typeof busAmenitySchema>;
export type BusDocumentType = z.infer<typeof busDocumentTypeSchema>;
export type BusPaymentMethod = z.infer<typeof busPaymentMethodSchema>;
export type BusPassengerType = z.infer<typeof busPassengerTypeSchema>;
export type BusBookingProvider = z.infer<typeof busBookingProviderSchema>;
export type BusReservationStatus = z.infer<typeof busReservationStatusSchema>;
export type BusPassengerGender = z.infer<typeof busPassengerGenderSchema>;
export type BusSeatPrice = z.infer<typeof busSeatPriceSchema>;
export type BusCompany = z.infer<typeof busCompanySchema>;
export type BusTripSummary = z.infer<typeof busTripSummarySchema>;
export type BusTripDetail = z.infer<typeof busTripDetailSchema>;
export type BusLowestPriceReference = z.infer<typeof busLowestPriceReferenceSchema>;
export type BusPriceReferenceResponse = z.infer<typeof busPriceReferenceResponseSchema>;
export type BusPassengerDetails = z.infer<typeof busPassengerDetailsSchema>;
export type BusPassengerSeat = z.infer<typeof busPassengerSeatSchema>;
export type BusCheckoutRequest = z.infer<typeof busCheckoutRequestSchema>;
export type BusCreateReservationRequest = z.infer<typeof busCreateReservationRequestSchema>;
export type BusBookingProviderCapabilities = z.infer<typeof busBookingProviderCapabilitiesSchema>;
export type BusReservation = z.infer<typeof busReservationSchema>;
