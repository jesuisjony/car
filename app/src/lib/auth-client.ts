import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';

import { expoClient } from '@better-auth/expo/client';
import { createAuthClient } from 'better-auth/react';

import { resolveNativeReachableUrl } from './api-url';

const DEFAULT_API_URL = 'http://localhost:3007';
const DEFAULT_APP_SCHEME = 'car';
const DEFAULT_AUTH_PATH = '/api/auth';

export function resolveBetterAuthBaseUrl(): string {
  const explicitUrl = process.env.EXPO_PUBLIC_BETTER_AUTH_URL?.trim();

  if (explicitUrl) {
    return resolveNativeReachableUrl(explicitUrl, Constants);
  }

  const apiUrl = resolveNativeReachableUrl(
    process.env.EXPO_PUBLIC_API_URL?.trim() || DEFAULT_API_URL,
    Constants,
  );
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
