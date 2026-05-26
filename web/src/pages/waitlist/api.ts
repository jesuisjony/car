import type { LeadPayload } from './schema';
import { posthog } from '../../lib/posthog';

type WaitlistSignupResponse = {
  ok: boolean;
};

type WaitlistErrorResponse = {
  code?: string;
  message?: string;
};

const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ??
  (import.meta.env.VITE_API_URL as string | undefined);

function buildWaitlistUrl(): string {
  if (!API_BASE_URL) {
    return '/api/waitlist/signup';
  }

  return new URL('/api/waitlist/signup', API_BASE_URL).toString();
}

function getPostHogTracingHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};

  const distinctId = posthog.get_distinct_id();
  const sessionId = posthog.get_session_id();

  if (distinctId) {
    headers['X-POSTHOG-DISTINCT-ID'] = distinctId;
  }

  if (sessionId) {
    headers['X-POSTHOG-SESSION-ID'] = sessionId;
  }

  return headers;
}

export async function submitLead(payload: LeadPayload): Promise<WaitlistSignupResponse> {
  const response = await fetch(buildWaitlistUrl(), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getPostHogTracingHeaders(),
    },
    body: JSON.stringify(payload),
  });

  if (response.ok) {
    return (await response.json()) as WaitlistSignupResponse;
  }

  const error = (await response.json().catch(() => ({}))) as WaitlistErrorResponse;

  if (response.status === 409 || error.code === 'WAITLIST_EMAIL_EXISTS') {
    throw new Error('Ese email ya está anotado en la lista.');
  }

  if (response.status === 429) {
    throw new Error('Recibimos muchos intentos. Probá de nuevo en unos minutos.');
  }

  throw new Error(error.message ?? 'No pudimos guardar tus datos. Probá de nuevo.');
}
