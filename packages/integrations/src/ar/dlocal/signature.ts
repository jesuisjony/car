import { createHmac, timingSafeEqual } from 'node:crypto';

const DLOCAL_AUTH_PREFIX = 'V2-HMAC-SHA256, Signature:';

export type DlocalSignatureInput = {
  xLogin: string;
  xDate: string;
  secretKey: string;
  rawBody?: string;
};

export function createDlocalPayinsSignature({
  xLogin,
  xDate,
  secretKey,
  rawBody = '',
}: DlocalSignatureInput): string {
  const message = `${xLogin}${xDate}${rawBody}`;
  return createHmac('sha256', secretKey).update(message, 'utf8').digest('hex');
}

export function createDlocalAuthorizationHeader(input: DlocalSignatureInput): string {
  return `${DLOCAL_AUTH_PREFIX} ${createDlocalPayinsSignature(input)}`;
}

export function extractDlocalSignature(authorizationHeader: string): string | null {
  if (!authorizationHeader.startsWith(DLOCAL_AUTH_PREFIX)) {
    return null;
  }

  const signature = authorizationHeader.slice(DLOCAL_AUTH_PREFIX.length).trim();
  return /^[a-f0-9]{64}$/i.test(signature) ? signature.toLowerCase() : null;
}

export function isFreshDlocalTimestamp(
  xDate: string,
  maxSkewSeconds: number,
  now = new Date(),
): boolean {
  const timestamp = new Date(xDate).getTime();

  if (Number.isNaN(timestamp)) {
    return false;
  }

  return Math.abs(now.getTime() - timestamp) <= maxSkewSeconds * 1000;
}

export function verifyDlocalPayinsSignature({
  xLogin,
  xDate,
  secretKey,
  rawBody,
  authorizationHeader,
  maxSkewSeconds,
  now,
}: DlocalSignatureInput & {
  rawBody: string;
  authorizationHeader: string;
  maxSkewSeconds?: number;
  now?: Date;
}): boolean {
  if (!xLogin || !xDate || !secretKey || !authorizationHeader) {
    return false;
  }

  if (maxSkewSeconds !== undefined && !isFreshDlocalTimestamp(xDate, maxSkewSeconds, now)) {
    return false;
  }

  const receivedSignature = extractDlocalSignature(authorizationHeader);

  if (!receivedSignature) {
    return false;
  }

  const expectedSignature = createDlocalPayinsSignature({ xLogin, xDate, secretKey, rawBody });
  const receivedBuffer = Buffer.from(receivedSignature, 'hex');
  const expectedBuffer = Buffer.from(expectedSignature, 'hex');

  return (
    receivedBuffer.length === expectedBuffer.length &&
    timingSafeEqual(receivedBuffer, expectedBuffer)
  );
}
