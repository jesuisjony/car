import Constants from 'expo-constants';

import {
  captureAnalyticsEvent,
  captureAnalyticsException,
  getAnalyticsTracingHeaders,
} from './analytics';
import { authClient } from './auth-client';

const DEFAULT_API_BASE_URL = 'http://localhost:3007';
const LOCALHOST_PATTERN = /^(localhost|127\.0\.0\.1|0\.0\.0\.0)$/i;

function isWebRuntime(): boolean {
  return typeof document !== 'undefined';
}

function getDevServerHost(): string | null {
  const candidates = [
    Constants.expoConfig?.hostUri,
    Constants.platform?.hostUri,
    Constants.experienceUrl,
  ];

  for (const candidate of candidates) {
    if (!candidate) {
      continue;
    }

    const normalizedCandidate = candidate.includes('://') ? candidate : `http://${candidate}`;

    try {
      const hostname = new URL(normalizedCandidate).hostname;

      if (hostname && !LOCALHOST_PATTERN.test(hostname)) {
        return hostname;
      }
    } catch {
      continue;
    }
  }

  return null;
}

function resolveApiBaseUrl(): string {
  const configuredBaseUrl = process.env.EXPO_PUBLIC_API_URL?.trim() || DEFAULT_API_BASE_URL;

  if (isWebRuntime()) {
    return configuredBaseUrl;
  }

  try {
    const url = new URL(configuredBaseUrl);

    if (!LOCALHOST_PATTERN.test(url.hostname)) {
      return configuredBaseUrl;
    }

    const devServerHost = getDevServerHost();

    if (!devServerHost) {
      return configuredBaseUrl;
    }

    url.hostname = devServerHost;
    return url.toString().replace(/\/$/, '');
  } catch {
    return configuredBaseUrl;
  }
}

const API_BASE_URL = resolveApiBaseUrl();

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
      let message = `Request failed with status ${response.status}`;

      try {
        const payload = (await response.json()) as { message?: unknown; error?: unknown };
        const responseMessage = payload.message ?? payload.error;

        if (typeof responseMessage === 'string' && responseMessage.trim().length > 0) {
          message = responseMessage;
        }
      } catch {
        try {
          const responseText = await response.text();

          if (responseText.trim().length > 0) {
            message = responseText;
          }
        } catch {
          // Keep the generic status message when the response body cannot be read.
        }
      }

      captureAnalyticsEvent('api request failed', {
        path,
        method,
        statusCode: response.status,
      });

      throw new Error(message);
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
