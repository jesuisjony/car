import {
  type DlocalPayout,
  type DlocalPayoutRequest,
  type DlocalPayoutsCredentials,
  dlocalPayoutSchema,
} from './index-internal';

type DlocalOAuthToken = {
  access_token: string;
  expires_in: number;
  token_type: 'Bearer';
};

export class DlocalPayoutsError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly responseBody: unknown,
  ) {
    super(message);
    this.name = 'DlocalPayoutsError';
  }
}

async function parseJsonResponse(response: Response): Promise<unknown> {
  const text = await response.text();
  return text ? JSON.parse(text) : {};
}

export class DlocalPayoutsClient {
  private accessToken: string | null = null;
  private accessTokenExpiresAt = 0;

  constructor(private readonly credentials: DlocalPayoutsCredentials) {}

  async submitPayout(payload: DlocalPayoutRequest): Promise<DlocalPayout> {
    const response = await this.request('/payouts/v3', 'POST', payload);
    return dlocalPayoutSchema.parse(response);
  }

  async releasePayout(providerPayoutId: string): Promise<DlocalPayout> {
    const response = await this.request('/payouts/v3/release', 'POST', { id: providerPayoutId });
    return dlocalPayoutSchema.parse(response);
  }

  async getPayout(identifier: string): Promise<DlocalPayout> {
    const response = await this.request(`/payouts/v3/${encodeURIComponent(identifier)}`, 'GET');
    return dlocalPayoutSchema.parse(response);
  }

  private async getAccessToken(): Promise<string> {
    const now = Date.now();

    if (this.accessToken && this.accessTokenExpiresAt - 30_000 > now) {
      return this.accessToken;
    }

    const response = await fetch(`${this.credentials.baseUrl}/oauth/token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        grant_type: 'client_credentials',
        client_id: this.credentials.clientId,
        client_secret: this.credentials.clientSecret,
      }),
    });
    const responseBody = await parseJsonResponse(response);

    if (!response.ok) {
      throw new DlocalPayoutsError(
        'dLocal Payouts token request failed',
        response.status,
        responseBody,
      );
    }

    const token = responseBody as DlocalOAuthToken;
    this.accessToken = token.access_token;
    this.accessTokenExpiresAt = now + token.expires_in * 1000;
    return token.access_token;
  }

  private async request(path: string, method: 'GET' | 'POST', payload?: unknown): Promise<unknown> {
    const token = await this.getAccessToken();
    const headers: Record<string, string> = {
      'X-Date': new Date().toISOString(),
      'X-Version': '3.0',
      Authorization: `Bearer ${token}`,
    };

    if (payload !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    const response = await fetch(`${this.credentials.baseUrl}${path}`, {
      method,
      headers,
      body: payload === undefined ? undefined : JSON.stringify(payload),
    });
    const responseBody = await parseJsonResponse(response);

    if (!response.ok) {
      throw new DlocalPayoutsError('dLocal Payouts request failed', response.status, responseBody);
    }

    return responseBody;
  }
}
