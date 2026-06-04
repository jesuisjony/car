import Constants from 'expo-constants';

import { parseApiErrorResponse } from '@car/shared';

import {
  captureAnalyticsEvent,
  captureAnalyticsException,
  getAnalyticsTracingHeaders,
} from './analytics';
import { isWebRuntime, resolveNativeReachableUrl } from './api-url';
import { authClient } from './auth-client';
import { isStaticDemoMode } from './demoMode';
import { StaticDemoApiError, staticDemoApiRequest } from './staticDemoApi';

const DEFAULT_API_BASE_URL = 'http://localhost:3007';

function resolveApiBaseUrl(): string {
  const configuredBaseUrl = process.env.EXPO_PUBLIC_API_URL?.trim() || DEFAULT_API_BASE_URL;
  return resolveNativeReachableUrl(configuredBaseUrl, Constants);
}

const API_BASE_URL = resolveApiBaseUrl();

export class ApiRequestError extends Error {
  readonly statusCode: number;
  readonly code: string | null;
  readonly requestId: string | null;
  readonly issues: unknown;
  readonly details: Record<string, unknown> | null;

  constructor(input: {
    message: string;
    statusCode: number;
    code?: string | null;
    requestId?: string | null;
    issues?: unknown;
    details?: Record<string, unknown> | null;
  }) {
    super(input.message);
    this.name = 'ApiRequestError';
    this.statusCode = input.statusCode;
    this.code = input.code ?? null;
    this.requestId = input.requestId ?? null;
    this.issues = input.issues;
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

  if (isStaticDemoMode()) {
    try {
      return await staticDemoApiRequest<T>(path, init);
    } catch (error) {
      if (error instanceof StaticDemoApiError) {
        throw new ApiRequestError({
          message: error.message,
          statusCode: error.statusCode,
          code: error.statusCode === 401 ? 'UNAUTHORIZED' : 'STATIC_DEMO_ERROR',
        });
      }

      throw error;
    }
  }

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
      let requestId: string | null = response.headers.get('x-request-id');
      let issues: unknown;
      let details: Record<string, unknown> | null = null;

      try {
        const payload = (await response.json()) as unknown;
        const parsed = parseApiErrorResponse(payload);

        if (parsed) {
          message = parsed.message;
          code = parsed.code;
          requestId = parsed.requestId ?? requestId;
          issues = parsed.issues;
          details = { ...parsed };
        } else if (payload && typeof payload === 'object') {
          details = payload as Record<string, unknown>;
          const responseMessage =
            'message' in details && typeof details.message === 'string'
              ? details.message
              : 'error' in details && typeof details.error === 'string'
                ? details.error
                : null;

          if (responseMessage && responseMessage.trim().length > 0) {
            message = responseMessage;
          }

          if ('code' in details && typeof details.code === 'string') {
            code = details.code;
          }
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
        code: code ?? undefined,
        requestId: requestId ?? undefined,
      });

      throw new ApiRequestError({
        message,
        statusCode: response.status,
        code,
        requestId,
        issues,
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
