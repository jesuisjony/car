import { describe, expect, it } from 'vitest';

import {
  buildMercadoPagoAuthorizationUrl,
  buildMercadoPagoOAuthTokenBody,
  createMercadoPagoPkceChallenge,
  createMercadoPagoPkceVerifier,
  extractArgentineDniForComparison,
  hashMercadoPagoDni,
  isValidArgentineDni,
  normalizeMercadoPagoDni,
  scoreMercadoPagoNameMatch,
  validateMercadoPagoIdentity,
} from '@car/integrations';

const baseConfig = {
  clientId: 'client-id',
  clientSecret: 'client-secret',
  redirectUrl: 'http://localhost:3007/verification/mercadopago/callback',
};

describe('Mercado Pago OAuth identity helpers', () => {
  it('generates PKCE verifier and S256 challenge values', () => {
    const verifier = createMercadoPagoPkceVerifier();
    const challenge = createMercadoPagoPkceChallenge(verifier);

    expect(verifier).toMatch(/^[A-Za-z0-9_-]{43,128}$/);
    expect(challenge).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(challenge).not.toBe(verifier);
  });

  it('includes PKCE parameters in authorization URLs', () => {
    const url = new URL(
      buildMercadoPagoAuthorizationUrl({
        config: {
          ...baseConfig,
          environment: 'sandbox',
        },
        state: 'oauth-state',
        codeChallenge: 'pkce-challenge',
      }),
    );

    expect(url.searchParams.get('state')).toBe('oauth-state');
    expect(url.searchParams.get('code_challenge')).toBe('pkce-challenge');
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
  });

  it('sends test_token=true as a string in sandbox token exchanges', () => {
    const body = buildMercadoPagoOAuthTokenBody({
      config: {
        ...baseConfig,
        environment: 'sandbox',
      },
      code: 'oauth-code',
      codeVerifier: 'pkce-verifier',
    });

    expect(body).toMatchObject({
      grant_type: 'authorization_code',
      code: 'oauth-code',
      code_verifier: 'pkce-verifier',
      test_token: 'true',
    });
  });

  it('sends test_token=false as a string in production token exchanges', () => {
    const body = buildMercadoPagoOAuthTokenBody({
      config: {
        ...baseConfig,
        environment: 'production',
      },
      code: 'oauth-code',
      codeVerifier: 'pkce-verifier',
    });

    expect(body.test_token).toBe('false');
  });

  it('rejects incomplete OAuth config before building a token request', () => {
    expect(() =>
      buildMercadoPagoOAuthTokenBody({
        config: {
          clientId: '',
          clientSecret: 'client-secret',
          redirectUrl: baseConfig.redirectUrl,
          environment: 'sandbox',
        },
        code: 'oauth-code',
        codeVerifier: 'pkce-verifier',
      }),
    ).toThrow();
  });

  it('extracts comparable DNI values from DNI, CUIL, and CUIT formats', () => {
    expect(extractArgentineDniForComparison('12345678')).toBe('12345678');
    expect(extractArgentineDniForComparison('12.345.678')).toBe('12345678');
    expect(extractArgentineDniForComparison('20-12345678-3')).toBe('12345678');
    expect(extractArgentineDniForComparison('27 12345678 4')).toBe('12345678');
    expect(extractArgentineDniForComparison('---')).toBeNull();
    expect(extractArgentineDniForComparison('.')).toBeNull();
    expect(extractArgentineDniForComparison('123456')).toBeNull();
    expect(extractArgentineDniForComparison('123456789')).toBeNull();
  });

  it('validates Argentine DNI comparison inputs', () => {
    expect(isValidArgentineDni('12.345.678')).toBe(true);
    expect(isValidArgentineDni('1234567')).toBe(true);
    expect(isValidArgentineDni('20-12345678-3')).toBe(true);
    expect(isValidArgentineDni('123456')).toBe(false);
  });

  it('normalizes formatted DNI before hashing', () => {
    expect(normalizeMercadoPagoDni('12.345.678')).toBe('12345678');
    expect(normalizeMercadoPagoDni('20-12345678-3')).toBe('12345678');
    expect(hashMercadoPagoDni('12.345.678')).toBe(hashMercadoPagoDni('12345678'));
  });

  it('matches names flexibly while requiring the DNI hash', () => {
    const validation = validateMercadoPagoIdentity({
      expectedDniHash: hashMercadoPagoDni('12.345.678'),
      expectedName: 'Cecilia Grierson',
      profile: {
        fullName: 'Grierson Cecilia',
        identificationNumber: '12345678',
      },
    });

    expect(validation.result).toBe('matched');
    expect(validation.matchScoreBucket).toBe('high');
    expect(scoreMercadoPagoNameMatch('José Manuel Belgrano', 'Jose Belgrano')).toBeGreaterThan(0.6);
    expect(scoreMercadoPagoNameMatch('Cecilia Grierson', 'Cecilia Griersson')).toBeGreaterThan(0.6);
  });

  it('matches provider CUIL/CUIT numbers against expected DNI hash', () => {
    const validation = validateMercadoPagoIdentity({
      expectedDniHash: hashMercadoPagoDni('12.345.678'),
      expectedName: 'Cecilia Grierson',
      profile: {
        fullName: 'Cecilia Grierson',
        identificationNumber: '20-12345678-3',
      },
    });

    expect(validation.result).toBe('matched');
  });

  it('falls back when provider identity data is missing, placeholder-only, or mismatched', () => {
    expect(
      validateMercadoPagoIdentity({
        expectedDniHash: hashMercadoPagoDni('12345678'),
        expectedName: 'Cecilia Grierson',
        profile: {
          fullName: 'Cecilia Grierson',
        },
      }).result,
    ).toBe('insufficient_data');

    expect(
      validateMercadoPagoIdentity({
        expectedDniHash: hashMercadoPagoDni('12345678'),
        expectedName: 'Cecilia Grierson',
        profile: {
          fullName: '---',
          identificationNumber: '.',
        },
      }).result,
    ).toBe('insufficient_data');

    expect(
      validateMercadoPagoIdentity({
        expectedDniHash: hashMercadoPagoDni('12345678'),
        expectedName: 'Cecilia Grierson',
        profile: {
          fullName: 'Manuel Belgrano',
          identificationNumber: '87654321',
        },
      }).result,
    ).toBe('mismatch');
  });
});
