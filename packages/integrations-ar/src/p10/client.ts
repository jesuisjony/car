import type { BusCreateReservationRequest, BusReservation } from '@car/shared';

import { p10SearchResponseSchema, p10StopsResponseSchema, type P10Stop } from './schemas';
import {
  type BusTicketBookingProvider,
  type BusTripSearchInput,
  type BusTripSearchResult,
  type P10ClientConfig,
  type P10StopSearchInput,
  type P10TripSearchInput,
  UnsupportedProviderOperationError,
} from './types';
import { mapP10ServiceToTripSummary } from './mapper';

const DEFAULT_BASE_URL = 'https://services.plataforma10.com';
const DEFAULT_SITE_URL = 'https://www.plataforma10.com.ar';
const SEARCH_ENDPOINT = '/pcom/p10-backend-for-frontend/api/buses/SearchBusTickets';
const STOPS_ENDPOINT = '/pcom/stops/stops/search';

function buildUrl(baseUrl: string, pathname: string): URL {
  return new URL(pathname, baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`);
}

function getJsonHeaders(siteUrl: string, clientId: string | undefined): HeadersInit {
  const headers: Record<string, string> = {
    accept: 'application/json',
    'content-type': 'application/json',
    referer: siteUrl,
  };

  if (clientId) {
    headers['x-client-id'] = clientId;
  }

  return headers;
}

export class P10Client implements BusTicketBookingProvider {
  readonly provider = 'p10' as const;

  readonly capabilities = {
    provider: this.provider,
    searchTrips: true,
    tripDetails: false,
    seatMap: false,
    createReservation: false,
    loadPassengerData: false,
    payment: false,
    officialIntegrationRequired: true,
  };

  private readonly baseUrl: string;

  private readonly siteUrl: string;

  private readonly clientId: string | undefined;

  private readonly fetchImpl: typeof fetch;

  constructor(config: P10ClientConfig = {}) {
    this.baseUrl = config.baseUrl ?? DEFAULT_BASE_URL;
    this.siteUrl = config.siteUrl ?? DEFAULT_SITE_URL;
    this.clientId = config.clientId;
    this.fetchImpl = config.fetchImpl ?? fetch;
  }

  async searchStops(input: P10StopSearchInput): Promise<P10Stop[]> {
    const url = buildUrl(this.baseUrl, STOPS_ENDPOINT);
    url.searchParams.set('term', input.term);
    url.searchParams.set('idCountry', String(input.countryId ?? 1));

    const response = await this.fetchImpl(url, {
      headers: getJsonHeaders(this.siteUrl, this.clientId),
    });

    if (!response.ok) {
      throw new Error(`P10 stop search failed with HTTP ${response.status}`);
    }

    return p10StopsResponseSchema.parse(await response.json());
  }

  async searchBusTickets(input: P10TripSearchInput): Promise<BusTripSearchResult> {
    const url = buildUrl(this.baseUrl, SEARCH_ENDPOINT);
    const response = await this.fetchImpl(url, {
      method: 'POST',
      headers: getJsonHeaders(this.siteUrl, this.clientId),
      body: JSON.stringify({
        IdPais: '1',
        IdPadOrigen: input.originStopId,
        IdPadDestino: input.destinationStopId,
        FechaIda: input.departureDate,
        FechaVuelta: input.returnDate ?? input.departureDate,
        Adultos: input.adults,
        Menores: input.minors,
        Infantes: input.infants,
        OrigenEsAgrupador: 0,
        DestinoEsAgrupador: 0,
      }),
    });

    if (!response.ok) {
      throw new Error(`P10 trip search failed with HTTP ${response.status}`);
    }

    const parsed = p10SearchResponseSchema.parse(await response.json());
    const items = parsed.servicios.map((service) => mapP10ServiceToTripSummary(service));

    return {
      items,
      total: items.length,
      provider: this.provider,
    };
  }

  async searchTrips(input: BusTripSearchInput): Promise<BusTripSearchResult> {
    const [originStops, destinationStops] = await Promise.all([
      this.searchStops({ term: input.origin }),
      this.searchStops({ term: input.destination }),
    ]);
    const originStop = originStops[0];
    const destinationStop = destinationStops[0];

    if (!originStop || !destinationStop) {
      return {
        items: [],
        total: 0,
        provider: this.provider,
      };
    }

    return this.searchBusTickets({
      originStopId: originStop.idPad ?? originStop.id,
      destinationStopId: destinationStop.idPad ?? destinationStop.id,
      departureDate: input.departureDate,
      adults: input.passengers.adults,
      minors: input.passengers.minors,
      infants: input.passengers.infants,
    });
  }

  async createReservation(input: BusCreateReservationRequest): Promise<BusReservation> {
    void input;
    throw new UnsupportedProviderOperationError(this.provider, 'createReservation');
  }
}

export function createP10Client(config?: P10ClientConfig): P10Client {
  return new P10Client(config);
}
