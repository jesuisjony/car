import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      'expo-constants': fileURLToPath(new URL('./tests/mocks/expo-constants.ts', import.meta.url)),
      'expo-secure-store': fileURLToPath(
        new URL('./tests/mocks/expo-secure-store.ts', import.meta.url),
      ),
      'expo-localization': fileURLToPath(
        new URL('./tests/mocks/expo-localization.ts', import.meta.url),
      ),
      'posthog-react-native': fileURLToPath(
        new URL('./tests/mocks/posthog-react-native.ts', import.meta.url),
      ),
      'react-native': fileURLToPath(new URL('./tests/mocks/react-native.ts', import.meta.url)),
      '@better-auth/expo/client': fileURLToPath(
        new URL('./tests/mocks/better-auth-expo-client.ts', import.meta.url),
      ),
      'better-auth/react': fileURLToPath(
        new URL('./tests/mocks/better-auth-react.ts', import.meta.url),
      ),
    },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
  define: {
    __DEV__: 'false',
  },
});
