import Constants from 'expo-constants';

import {
  captureAnalyticsEvent,
  captureAnalyticsException,
  getAnalyticsTracingHeaders,
} from './analytics';
import { isWebRuntime, resolveNativeReachableUrl } from './api-url';
import { authClient } from './auth-client';

const DEFAULT_API_BASE_URL = 'http://localhost:3007';

function resolveApiBaseUrl(): string {
  const configuredBaseUrl = process.env.EXPO_PUBLIC_API_URL?.trim() || DEFAULT_API_BASE_URL;
  return resolveNativeReachableUrl(configuredBaseUrl, Constants);
}

const API_BASE_URL = resolveApiBaseUrl();

export class ApiRequestError extends Error {
  readonly statusCode: number;
  readonly code: string | null;
  readonly details: Record<string, unknown> | null;

  constructor(input: {
    message: string;
    statusCode: number;
    code?: string | null;
    details?: Record<string, unknown> | null;
  }) {
    super(input.message);
    this.name = 'ApiRequestError';
    this.statusCode = input.statusCode;
    this.code = input.code ?? null;
    this.details = input.details ?? null;
  }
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
      let message = `Request failed with status ${response.status}`;
      let code: string | null = null;
      let details: Record<string, unknown> | null = null;

      try {
        const payload = (await response.json()) as {
          message?: unknown;
          error?: unknown;
          code?: unknown;
        };
        details = { ...payload };
        const responseMessage = payload.message ?? payload.error;

        if (typeof responseMessage === 'string' && responseMessage.trim().length > 0) {
          message = responseMessage;
        }

        if (typeof payload.code === 'string' && payload.code.trim().length > 0) {
          code = payload.code;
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

      throw new ApiRequestError({
        message,
        statusCode: response.status,
        code,
        details,
      });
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
