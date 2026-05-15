import {
  createDlocalAuthorizationHeader,
  type DlocalPayinPayment,
  type DlocalPayinPaymentRequest,
  type DlocalPayinsCredentials,
  type DlocalRefund,
  type DlocalRefundRequest,
  dlocalPayinPaymentSchema,
  dlocalRefundSchema,
} from './index-internal';

type RequestOptions = {
  idempotencyKey?: string;
  useSecurePaymentsEndpoint?: boolean;
};

export class DlocalPayinsError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly responseBody: unknown,
  ) {
    super(message);
    this.name = 'DlocalPayinsError';
  }
}

function buildJsonBody(payload: unknown): string {
  return JSON.stringify(payload);
}

async function parseJsonResponse(response: Response): Promise<unknown> {
  const text = await response.text();
  return text ? JSON.parse(text) : {};
}

export class DlocalPayinsClient {
  constructor(private readonly credentials: DlocalPayinsCredentials) {}

  async createPayment(
    payload: DlocalPayinPaymentRequest,
    options: RequestOptions = {},
  ): Promise<DlocalPayinPayment> {
    const path = options.useSecurePaymentsEndpoint ? '/secure_payments' : '/payments';
    const response = await this.request(path, 'POST', payload, options.idempotencyKey);
    return dlocalPayinPaymentSchema.parse(response);
  }

  async getPayment(paymentId: string): Promise<DlocalPayinPayment> {
    const response = await this.request(`/payments/${encodeURIComponent(paymentId)}`, 'GET');
    return dlocalPayinPaymentSchema.parse(response);
  }

  async createRefund(payload: DlocalRefundRequest, idempotencyKey?: string): Promise<DlocalRefund> {
    const response = await this.request('/refunds', 'POST', payload, idempotencyKey);
    return dlocalRefundSchema.parse(response);
  }

  private async request(
    path: string,
    method: 'GET' | 'POST',
    payload?: unknown,
    idempotencyKey?: string,
  ): Promise<unknown> {
    const rawBody = payload === undefined ? '' : buildJsonBody(payload);
    const xDate = new Date().toISOString();
    const headers: Record<string, string> = {
      'X-Date': xDate,
      'X-Login': this.credentials.xLogin,
      'X-Trans-Key': this.credentials.xTransKey,
      'X-Version': '2.1',
      'User-Agent': this.credentials.userAgent,
      Authorization: createDlocalAuthorizationHeader({
        xLogin: this.credentials.xLogin,
        xDate,
        secretKey: this.credentials.secretKey,
        rawBody,
      }),
    };

    if (payload !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    if (idempotencyKey) {
      headers['X-Idempotency-Key'] = idempotencyKey;
    }

    const response = await fetch(`${this.credentials.baseUrl}${path}`, {
      method,
      headers,
      body: payload === undefined ? undefined : rawBody,
    });
    const responseBody = await parseJsonResponse(response);

    if (!response.ok) {
      throw new DlocalPayinsError('dLocal PayIns request failed', response.status, responseBody);
    }

    return responseBody;
  }
}
