import { osrmRouteResponseSchema, type OsrmRouteResponse } from './types';

export type OsrmRoutingClientConfig = {
  baseUrl: string;
  timeoutMs?: number;
  userAgent?: string;
};

export class OsrmRoutingError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly responseBody: unknown,
  ) {
    super(message);
    this.name = 'OsrmRoutingError';
  }
}

function getBaseUrl(baseUrl: string): string {
  return baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
}

export class OsrmRoutingClient {
  private readonly config: OsrmRoutingClientConfig;

  constructor(config: OsrmRoutingClientConfig) {
    this.config = config;
  }

  async route(params: {
    coordinates: Array<{ latitude: number; longitude: number }>;
  }): Promise<OsrmRouteResponse> {
    const coordinateString = params.coordinates
      .map((point) => `${point.longitude},${point.latitude}`)
      .join(';');

    const url = new URL(`${getBaseUrl(this.config.baseUrl)}/route/v1/driving/${coordinateString}`);
    url.searchParams.set('overview', 'full');
    url.searchParams.set('geometries', 'polyline6');

    const controller = new AbortController();
    const timeoutMs = this.config.timeoutMs ?? 5000;
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url.toString(), {
        method: 'GET',
        headers: {
          accept: 'application/json',
          ...(this.config.userAgent ? { 'User-Agent': this.config.userAgent } : {}),
        },
        signal: controller.signal,
      });

      const responseBody = await response.json().catch(() => null);

      if (!response.ok) {
        throw new OsrmRoutingError('OSRM route request failed', response.status, responseBody);
      }

      return osrmRouteResponseSchema.parse(responseBody);
    } catch (error) {
      if (error instanceof OsrmRoutingError) {
        throw error;
      }

      if (error instanceof Error && error.name === 'AbortError') {
        throw new OsrmRoutingError('OSRM route request timed out', 504, { timeoutMs });
      }

      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }
}
