import { describe, expect, it } from 'vitest';

import { getAuthRedirectHref, getAuthRedirectParam } from '../src/lib/authRedirect';

describe('auth redirects', () => {
  it('defaults email sign in to the home tab', () => {
    expect(getAuthRedirectHref(undefined)).toBe('/(root)/(tabs)');
    expect(getAuthRedirectParam(undefined)).toBeUndefined();
  });

  it('preserves explicit in-app redirects', () => {
    expect(getAuthRedirectHref('/(root)/(tabs)/profile')).toBe('/(root)/(tabs)/profile');
    expect(getAuthRedirectParam('/(root)/(tabs)/profile')).toBe('/(root)/(tabs)/profile');
  });
});
