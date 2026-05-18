import {
  captureAnalyticsEvent,
  captureAnalyticsException,
  getAnalyticsTracingHeaders,
} from './analytics';
import { authClient } from './auth-client';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3007';

function isWebRuntime(): boolean {
  return typeof document !== 'undefined';
}

function getAuthCookie(): string | null {
  if (isWebRuntime()) {
    return null;
  }

  return authClient.getCookie() || null;
}

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const method = init?.method ?? 'GET';
  const authCookie = getAuthCookie();
  const headers = new Headers(init?.headers);

  if (init?.body && !headers.has('content-type')) {
    headers.set('content-type', 'application/json');
  }

  for (const [key, value] of Object.entries(getAnalyticsTracingHeaders())) {
    headers.set(key, value);
  }

  if (authCookie) {
    headers.set('Cookie', authCookie);
  }

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      credentials: authCookie ? 'omit' : 'include',
      headers,
    });

    if (!response.ok) {
      captureAnalyticsEvent('api request failed', {
        path,
        method,
        statusCode: response.status,
      });

      throw new Error(`Request failed with status ${response.status}`);
    }

    return (await response.json()) as T;
  } catch (error) {
    captureAnalyticsException(error, {
      path,
      method,
    });

    throw error;
  }
}
