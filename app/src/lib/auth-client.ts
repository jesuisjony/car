import * as SecureStore from 'expo-secure-store';

import { expoClient } from '@better-auth/expo/client';
import { createAuthClient } from 'better-auth/react';

const DEFAULT_API_URL = 'http://localhost:3007';
const DEFAULT_APP_SCHEME = 'car';
const DEFAULT_AUTH_PATH = '/api/auth';

function trimTrailingSlash(value: string): string {
  return value.endsWith('/') ? value.slice(0, -1) : value;
}

export function resolveBetterAuthBaseUrl(): string {
  const explicitUrl = process.env.EXPO_PUBLIC_BETTER_AUTH_URL?.trim();

  if (explicitUrl) {
    return trimTrailingSlash(explicitUrl);
  }

  const apiUrl = trimTrailingSlash(process.env.EXPO_PUBLIC_API_URL?.trim() || DEFAULT_API_URL);
  return `${apiUrl}${DEFAULT_AUTH_PATH}`;
}

export const authClient = createAuthClient({
  baseURL: resolveBetterAuthBaseUrl(),
  plugins: [
    expoClient({
      scheme: process.env.EXPO_PUBLIC_APP_SCHEME?.trim() || DEFAULT_APP_SCHEME,
      storage: SecureStore,
      storagePrefix: 'car.auth',
      cookiePrefix: 'better-auth',
    }),
  ],
});
