import { describe, expect, it } from 'vitest';

import {
  buildAdvancedAuthOptions,
  buildTrustedOrigins,
  resolveSecureCookies,
} from '../../src/modules/auth/config';

describe('better auth environment config', () => {
  it('adds expo development origins only in development', () => {
    const developmentOrigins = buildTrustedOrigins({
      nodeEnv: 'development',
      trustedOrigins: 'http://localhost:8083,http://localhost:5173',
      appScheme: 'car',
      appleProviderEnabled: false,
    });

    const testOrigins = buildTrustedOrigins({
      nodeEnv: 'test',
      trustedOrigins: 'http://localhost:8083,http://localhost:5173',
      appScheme: 'car',
      appleProviderEnabled: false,
    });

    expect(developmentOrigins).toContain('car://');
    expect(developmentOrigins).toContain('exp://**');
    expect(testOrigins).toContain('car://');
    expect(testOrigins).not.toContain('exp://**');
  });

  it('adds apple trusted origin only when apple is configured', () => {
    const origins = buildTrustedOrigins({
      nodeEnv: 'production',
      trustedOrigins: 'https://app.example.com',
      appScheme: 'car',
      appleProviderEnabled: true,
    });

    expect(origins).toContain('https://appleid.apple.com');
  });

  it('uses secure cookies by default only in production', () => {
    expect(resolveSecureCookies({ nodeEnv: 'development' })).toBe(false);
    expect(resolveSecureCookies({ nodeEnv: 'test' })).toBe(false);
    expect(resolveSecureCookies({ nodeEnv: 'production' })).toBe(true);
    expect(resolveSecureCookies({ nodeEnv: 'production', secureCookies: false })).toBe(false);
  });

  it('enables cross-subdomain cookies only when a cookie domain is configured', () => {
    const withoutDomain = buildAdvancedAuthOptions({
      nodeEnv: 'production',
    });

    const withDomain = buildAdvancedAuthOptions({
      nodeEnv: 'production',
      cookieDomain: 'example.com',
    });

    expect(withoutDomain.crossSubDomainCookies).toBeUndefined();
    expect(withDomain.crossSubDomainCookies).toEqual({
      enabled: true,
      domain: 'example.com',
    });
    expect(withDomain.cookiePrefix).toBe('better-auth');
  });
});
