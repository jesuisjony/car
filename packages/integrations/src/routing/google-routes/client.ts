import {
  googleRoutesComputeRoutesResponseSchema,
  type GoogleRoutesComputeRoutesResponse,
  type GoogleRoutesRoutingPreference,
  type GoogleRoutesTrafficModel,
} from './types';

export type GoogleRoutesClientConfig = {
  apiKey: string;
  baseUrl?: string;
  languageCode?: string;
  timeoutMs?: number;
  userAgent?: string;
};

export class GoogleRoutesError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly responseBody: unknown,
  ) {
    super(message);
    this.name = 'GoogleRoutesError';
  }
}

function parseResponseBody(response: Response): Promise<unknown> {
  return response.json().catch(() => null);
}

export class GoogleRoutesClient {
  private readonly config: GoogleRoutesClientConfig;

  constructor(config: GoogleRoutesClientConfig) {
    this.config = config;
  }

  async computeRoutes(params: {
    origin: { latitude: number; longitude: number };
    destination: { latitude: number; longitude: number };
    departureTime?: Date;
    routingPreference?: GoogleRoutesRoutingPreference;
    trafficModel?: GoogleRoutesTrafficModel;
  }): Promise<GoogleRoutesComputeRoutesResponse> {
    const url = new URL(
      this.config.baseUrl ?? 'https://routes.googleapis.com/directions/v2:computeRoutes',
    );
    const routingPreference = params.routingPreference ?? 'TRAFFIC_AWARE_OPTIMAL';
    const body = {
      origin: {
        location: {
          latLng: {
            latitude: params.origin.latitude,
            longitude: params.origin.longitude,
          },
        },
      },
      destination: {
        location: {
          latLng: {
            latitude: params.destination.latitude,
            longitude: params.destination.longitude,
          },
        },
      },
      travelMode: 'DRIVE',
      routingPreference,
      trafficModel: routingPreference === 'TRAFFIC_AWARE_OPTIMAL' ? params.trafficModel : undefined,
      departureTime: params.departureTime?.toISOString(),
      polylineQuality: 'OVERVIEW',
      polylineEncoding: 'ENCODED_POLYLINE',
      languageCode: this.config.languageCode ?? 'es-AR',
      units: 'METRIC',
    };
    const controller = new AbortController();
    const timeoutMs = this.config.timeoutMs ?? 5000;
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url.toString(), {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-goog-api-key': this.config.apiKey,
          'x-goog-fieldmask':
            'routes.distanceMeters,routes.duration,routes.polyline.encodedPolyline',
          ...(this.config.userAgent ? { 'User-Agent': this.config.userAgent } : {}),
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      const responseBody = await parseResponseBody(response);

      if (!response.ok) {
        throw new GoogleRoutesError(
          'Google Routes computeRoutes request failed',
          response.status,
          responseBody,
        );
      }

      return googleRoutesComputeRoutesResponseSchema.parse(responseBody);
    } catch (error) {
      if (error instanceof GoogleRoutesError) {
        throw error;
      }

      if (error instanceof Error && error.name === 'AbortError') {
        throw new GoogleRoutesError('Google Routes request timed out', 504, { timeoutMs });
      }

      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }
}
