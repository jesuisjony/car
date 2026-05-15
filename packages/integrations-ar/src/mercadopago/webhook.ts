import { createHmac, timingSafeEqual } from 'node:crypto';

type VerifyWebhookSignatureInput = {
  webhookSecret: string;
  signatureHeader: string;
  requestId: string;
  payload: unknown;
};

function parseSignatureHeader(header: string): { ts?: string; v1?: string } {
  const values = header
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .reduce<Record<string, string>>((acc, part) => {
      const [key, value] = part.split('=');
      if (!key || !value) {
        return acc;
      }

      acc[key.trim()] = value.trim();
      return acc;
    }, {});

  return {
    ts: values.ts,
    v1: values.v1,
  };
}

function extractDataId(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') {
    return null;
  }

  const objectPayload = payload as Record<string, unknown>;

  const nestedData = objectPayload.data;
  if (nestedData && typeof nestedData === 'object') {
    const nestedId = (nestedData as Record<string, unknown>).id;
    if (typeof nestedId === 'string' || typeof nestedId === 'number') {
      return String(nestedId);
    }
  }

  const directId = objectPayload.id;
  if (typeof directId === 'string' || typeof directId === 'number') {
    return String(directId);
  }

  const resource = objectPayload.resource;
  if (typeof resource === 'string') {
    const candidate = resource.split('/').filter(Boolean).at(-1);
    return candidate ?? null;
  }

  return null;
}

function compareSignatures(expected: string, provided: string): boolean {
  if (expected.length !== provided.length) {
    return false;
  }

  const left = Buffer.from(expected, 'utf8');
  const right = Buffer.from(provided, 'utf8');

  return timingSafeEqual(left, right);
}

export function verifyMercadoPagoWebhookSignature(input: VerifyWebhookSignatureInput): boolean {
  if (!input.webhookSecret) {
    return true;
  }

  if (!input.signatureHeader || !input.requestId) {
    return false;
  }

  const { ts, v1 } = parseSignatureHeader(input.signatureHeader);
  if (!ts || !v1) {
    return false;
  }

  const dataId = extractDataId(input.payload);
  if (!dataId) {
    return false;
  }

  const manifest = `id:${dataId};request-id:${input.requestId};ts:${ts};`;
  const expected = createHmac('sha256', input.webhookSecret).update(manifest, 'utf8').digest('hex');

  return compareSignatures(expected.toLowerCase(), v1.toLowerCase());
}
