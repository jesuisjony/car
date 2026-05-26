import { describe, expect, it } from 'vitest';

import { resolveNativeReachableUrl } from '../src/lib/api-url';

describe('native reachable URL resolver', () => {
  it('keeps non-localhost URLs unchanged', () => {
    expect(
      resolveNativeReachableUrl('https://api.example.com/', {
        expoConfig: {
          hostUri: '192.168.1.20:8083',
        },
      }),
    ).toBe('https://api.example.com');
  });

  it('rewrites localhost URLs to the Expo dev server host on native runtimes', () => {
    expect(
      resolveNativeReachableUrl('http://localhost:3007', {
        expoConfig: {
          hostUri: '192.168.1.20:8083',
        },
      }),
    ).toBe('http://192.168.1.20:3007');
  });

  it('rewrites explicit Better Auth URLs with paths', () => {
    expect(
      resolveNativeReachableUrl('http://127.0.0.1:3007/api/auth/', {
        platform: {
          hostUri: '10.0.2.2:8083',
        },
      }),
    ).toBe('http://10.0.2.2:3007/api/auth');
  });

  it('falls back to the configured URL when no device-reachable host is available', () => {
    expect(resolveNativeReachableUrl('http://localhost:3007')).toBe('http://localhost:3007');
  });
});
