import {
  captureAnalyticsEvent,
  captureAnalyticsException,
  getAnalyticsTracingHeaders,
} from './analytics';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3007';

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const method = init?.method ?? 'GET';

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      credentials: 'include',
      headers: {
        'content-type': 'application/json',
        ...getAnalyticsTracingHeaders(),
        ...(init?.headers ?? {}),
      },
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
