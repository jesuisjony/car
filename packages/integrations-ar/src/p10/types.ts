import type {
  BusBookingProvider,
  BusBookingProviderCapabilities,
  BusCreateReservationRequest,
  BusReservation,
  BusTripSummary,
} from '@car/shared';

export type BusTripSearchInput = {
  origin: string;
  destination: string;
  departureDate: string;
  passengers: {
    adults: number;
    minors: number;
    infants: number;
  };
};

export type BusTripSearchResult = {
  items: BusTripSummary[];
  total: number;
  provider: BusBookingProvider;
};

export type BusTicketBookingProvider = {
  readonly provider: BusBookingProvider;
  readonly capabilities: BusBookingProviderCapabilities;
  searchTrips(input: BusTripSearchInput): Promise<BusTripSearchResult>;
  createReservation(input: BusCreateReservationRequest): Promise<BusReservation>;
};

export class UnsupportedProviderOperationError extends Error {
  constructor(
    readonly provider: BusBookingProvider,
    readonly operation: string,
    message = `${provider} does not support ${operation} through the configured integration`,
  ) {
    super(message);
    this.name = 'UnsupportedProviderOperationError';
  }
}

export type P10ClientConfig = {
  baseUrl?: string;
  siteUrl?: string;
  clientId?: string;
  fetchImpl?: typeof fetch;
};

export type P10StopSearchInput = {
  term: string;
  countryId?: number;
};

export type P10TripSearchInput = {
  originStopId: number;
  destinationStopId: number;
  departureDate: string;
  returnDate?: string;
  adults: number;
  minors: number;
  infants: number;
};
