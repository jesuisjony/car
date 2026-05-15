import { describe, expect, it } from 'vitest';

import { clearSessionTokens, setSessionTokens, useSessionStore } from '../src/store/session';

describe('session store', () => {
  it('stores and clears access and refresh tokens', () => {
    clearSessionTokens();

    setSessionTokens({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    });

    const afterSet = useSessionStore.getState();
    expect(afterSet.accessToken).toBe('access-token');
    expect(afterSet.refreshToken).toBe('refresh-token');

    clearSessionTokens();

    const afterClear = useSessionStore.getState();
    expect(afterClear.accessToken).toBeNull();
    expect(afterClear.refreshToken).toBeNull();
  });
});
