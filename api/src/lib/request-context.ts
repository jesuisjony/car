import { randomUUID } from 'node:crypto';

const REQUEST_ID_HEADER = 'x-request-id';
const REQUEST_ID_MAX_LENGTH = 120;
const CONTROL_CHARS_REGEX = /[\x00-\x1f\x7f-\x9f]/g;

function sanitizeRequestId(value: string | null): string | null {
  if (!value) {
    return null;
  }

  const sanitized = value.replace(CONTROL_CHARS_REGEX, '').trim();
  if (!sanitized) {
    return null;
  }

  return sanitized.slice(0, REQUEST_ID_MAX_LENGTH);
}

export function getOrCreateRequestId(request: Request): string {
  return sanitizeRequestId(request.headers.get(REQUEST_ID_HEADER)) ?? randomUUID();
}

export function getRequestId(request: Request): string | null {
  return sanitizeRequestId(request.headers.get(REQUEST_ID_HEADER));
}

export function setRequestIdHeader(
  headers: Headers | Record<string, string | number | boolean>,
  requestId: string,
): void {
  if (headers instanceof Headers) {
    headers.set(REQUEST_ID_HEADER, requestId);
    return;
  }

  headers[REQUEST_ID_HEADER] = requestId;
}
