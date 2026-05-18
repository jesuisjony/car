import {
  type ValhallaRouteRequest,
  type ValhallaRouteResponse,
  type ValhallaRoutingClientConfig,
  valhallaRouteRequestSchema,
  valhallaRouteResponseSchema,
} from './types';

type ValhallaRoutingClientOptions = {
  fetchImpl?: typeof fetch;
};

function getBaseUrl(baseUrl: string): string {
  return baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
}

async function parseJsonResponse(response: Response): Promise<unknown> {
  const text = await response.text();
  return text ? JSON.parse(text) : {};
}

export class ValhallaRoutingError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly responseBody: unknown,
  ) {
    super(message);
    this.name = 'ValhallaRoutingError';
  }
}

export class ValhallaRoutingClient {
  private readonly fetchImpl: typeof fetch;

  constructor(
    private readonly config: ValhallaRoutingClientConfig,
    options?: ValhallaRoutingClientOptions,
  ) {
    this.fetchImpl = options?.fetchImpl ?? fetch;
  }

  async route(input: ValhallaRouteRequest): Promise<ValhallaRouteResponse> {
    const payload = valhallaRouteRequestSchema.parse(input);
    const controller = new AbortController();
    const timeoutMs = this.config.timeoutMs ?? 5000;
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await this.fetchImpl(`${getBaseUrl(this.config.baseUrl)}/route`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(this.config.userAgent ? { 'User-Agent': this.config.userAgent } : {}),
          ...(this.config.apiKey ? { Authorization: `Bearer ${this.config.apiKey}` } : {}),
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      const responseBody = await parseJsonResponse(response);

      if (!response.ok) {
        throw new ValhallaRoutingError(
          'Valhalla route request failed',
          response.status,
          responseBody,
        );
      }

      return valhallaRouteResponseSchema.parse(responseBody);
    } catch (error) {
      if (error instanceof ValhallaRoutingError) {
        throw error;
      }

      if (error instanceof Error && error.name === 'AbortError') {
        throw new ValhallaRoutingError('Valhalla route request timed out', 504, {
          timeoutMs,
        });
      }

      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }
}
