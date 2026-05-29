import { createHash, randomBytes } from 'node:crypto';

import {
  mercadoPagoOAuthEnvironmentSchema,
  type MercadoPagoIdentityValidationResult,
  type MercadoPagoOAuthEnvironment,
} from '@car/shared';
import { z } from 'zod';

const mercadoPagoOAuthConfigSchema = z.object({
  clientId: z.string().min(1),
  clientSecret: z.string().min(1),
  redirectUrl: z.string().url(),
  environment: mercadoPagoOAuthEnvironmentSchema.default('sandbox'),
  apiBaseUrl: z.string().url().default('https://api.mercadopago.com'),
  authorizationBaseUrl: z.string().url().default('https://auth.mercadopago.com/authorization'),
});

export type MercadoPagoOAuthConfig = z.input<typeof mercadoPagoOAuthConfigSchema>;

export type MercadoPagoOAuthTokenResponse = {
  accessToken: string;
  tokenType?: string;
  expiresIn?: number;
  refreshToken?: string;
  userId?: number | string;
  publicKey?: string;
  liveMode?: boolean;
};

export type MercadoPagoIdentityProfile = {
  id?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  fullName?: string;
  identificationType?: string;
  identificationNumber?: string;
};

export type MercadoPagoIdentityValidation = {
  result: MercadoPagoIdentityValidationResult;
  dniMatches: boolean;
  nameScore: number | null;
  matchScoreBucket: 'none' | 'low' | 'medium' | 'high';
};

type OAuthTokenApiResponse = {
  access_token?: string;
  token_type?: string;
  expires_in?: number;
  refresh_token?: string;
  user_id?: number | string;
  public_key?: string;
  live_mode?: boolean;
};

function toRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function getString(record: Record<string, unknown>, key: string): string | undefined {
  const value = record[key];
  return typeof value === 'string' && value.trim().length > 0 ? value : undefined;
}

function getNestedRecord(record: Record<string, unknown>, key: string): Record<string, unknown> {
  return toRecord(record[key]) ?? {};
}

function isPlaceholderValue(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length === 0 || /^[.\-_\s]+$/.test(trimmed);
}

function toBase64Url(buffer: Buffer): string {
  return buffer.toString('base64url');
}

export function createMercadoPagoPkceVerifier(): string {
  return randomBytes(32).toString('base64url');
}

export function createMercadoPagoPkceChallenge(codeVerifier: string): string {
  return toBase64Url(createHash('sha256').update(codeVerifier, 'utf8').digest());
}

export function hashMercadoPagoProviderUserId(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

export function extractArgentineDniForComparison(value: string): string | null {
  if (isPlaceholderValue(value)) {
    return null;
  }

  const digits = value.replace(/\D/g, '');

  if (/^\d{7,8}$/.test(digits)) {
    return digits;
  }

  if (/^\d{11}$/.test(digits)) {
    return digits.slice(2, 10);
  }

  return null;
}

export function normalizeMercadoPagoDni(value: string): string {
  return extractArgentineDniForComparison(value) ?? '';
}

export function hashMercadoPagoDni(value: string): string {
  const dni = extractArgentineDniForComparison(value);

  if (!dni) {
    throw new Error('DNI must contain 7 or 8 digits');
  }

  return createHash('sha256').update(dni, 'utf8').digest('hex');
}

export function isValidArgentineDni(value: string): boolean {
  return extractArgentineDniForComparison(value) !== null;
}

export function normalizeMercadoPagoName(value: string): string {
  if (isPlaceholderValue(value)) {
    return '';
  }

  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .join(' ');
}

function tokenSet(value: string): Set<string> {
  return new Set(normalizeMercadoPagoName(value).split(' ').filter(Boolean));
}

function levenshteinDistance(a: string, b: string): number {
  if (a === b) {
    return 0;
  }

  if (a.length === 0) {
    return b.length;
  }

  if (b.length === 0) {
    return a.length;
  }

  const previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  const current = Array.from({ length: b.length + 1 }, () => 0);

  for (let i = 1; i <= a.length; i += 1) {
    current[0] = i;

    for (let j = 1; j <= b.length; j += 1) {
      const substitutionCost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(
        (current[j - 1] ?? 0) + 1,
        (previous[j] ?? 0) + 1,
        (previous[j - 1] ?? 0) + substitutionCost,
      );
    }

    for (let j = 0; j <= b.length; j += 1) {
      previous[j] = current[j] ?? 0;
    }
  }

  return previous[b.length] ?? 0;
}

function levenshteinSimilarity(a: string, b: string): number {
  const denominator = Math.max(a.length, b.length);

  if (denominator === 0) {
    return 0;
  }

  return 1 - levenshteinDistance(a, b) / denominator;
}

export function scoreMercadoPagoNameMatch(expectedName: string, providerName: string): number {
  const normalizedExpected = normalizeMercadoPagoName(expectedName);
  const normalizedProvider = normalizeMercadoPagoName(providerName);
  const expected = tokenSet(normalizedExpected);
  const provider = tokenSet(normalizedProvider);

  if (expected.size === 0 || provider.size === 0) {
    return 0;
  }

  const intersection = [...expected].filter((token) => provider.has(token)).length;
  const denominator = Math.max(expected.size, provider.size);
  const tokenOverlap = intersection / denominator;
  const editSimilarity = levenshteinSimilarity(normalizedExpected, normalizedProvider);

  return Math.max(tokenOverlap, editSimilarity);
}

function bucketNameScore(score: number | null): MercadoPagoIdentityValidation['matchScoreBucket'] {
  if (score === null) {
    return 'none';
  }

  if (score >= 0.8) {
    return 'high';
  }

  if (score >= 0.6) {
    return 'medium';
  }

  return 'low';
}

export function createMercadoPagoOAuthState(): string {
  return randomBytes(24).toString('base64url');
}

export function buildMercadoPagoAuthorizationUrl(input: {
  config: MercadoPagoOAuthConfig;
  state: string;
  codeChallenge: string;
}): string {
  const config = mercadoPagoOAuthConfigSchema.parse(input.config);
  const url = new URL(config.authorizationBaseUrl);
  url.searchParams.set('client_id', config.clientId);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('platform_id', 'mp');
  url.searchParams.set('state', input.state);
  url.searchParams.set('redirect_uri', config.redirectUrl);
  url.searchParams.set('code_challenge', input.codeChallenge);
  url.searchParams.set('code_challenge_method', 'S256');
  return url.toString();
}

export function buildMercadoPagoOAuthTokenBody(input: {
  config: MercadoPagoOAuthConfig;
  code: string;
  codeVerifier: string;
}): Record<string, string> {
  const config = mercadoPagoOAuthConfigSchema.parse(input.config);

  return {
    client_id: config.clientId,
    client_secret: config.clientSecret,
    code: input.code,
    code_verifier: input.codeVerifier,
    grant_type: 'authorization_code',
    redirect_uri: config.redirectUrl,
    test_token: config.environment === 'sandbox' ? 'true' : 'false',
  };
}

async function fetchMercadoPago(input: {
  url: string;
  init?: RequestInit;
  timeoutMs?: number;
}): Promise<Response> {
  const controller = new AbortController();
  const timeoutMs = input.timeoutMs ?? 10000;
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(input.url, {
      ...input.init,
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error(`Mercado Pago request timed out after ${timeoutMs}ms`);
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export async function exchangeMercadoPagoAuthorizationCode(input: {
  config: MercadoPagoOAuthConfig;
  code: string;
  codeVerifier: string;
}): Promise<MercadoPagoOAuthTokenResponse> {
  const config = mercadoPagoOAuthConfigSchema.parse(input.config);
  const response = await fetchMercadoPago({
    url: `${config.apiBaseUrl.replace(/\/$/, '')}/oauth/token`,
    init: {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
      },
      body: JSON.stringify(
        buildMercadoPagoOAuthTokenBody({
          config,
          code: input.code,
          codeVerifier: input.codeVerifier,
        }),
      ),
    },
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(
      `Mercado Pago OAuth token exchange failed with status ${response.status}: ${body}`,
    );
  }

  const payload = (await response.json()) as OAuthTokenApiResponse;

  if (!payload.access_token) {
    throw new Error('Mercado Pago OAuth response did not include an access token');
  }

  return {
    accessToken: payload.access_token,
    tokenType: payload.token_type,
    expiresIn: payload.expires_in,
    refreshToken: payload.refresh_token,
    userId: payload.user_id,
    publicKey: payload.public_key,
    liveMode: payload.live_mode,
  };
}

export async function fetchMercadoPagoIdentityProfile(input: {
  config: MercadoPagoOAuthConfig;
  accessToken: string;
}): Promise<MercadoPagoIdentityProfile> {
  const config = mercadoPagoOAuthConfigSchema.parse(input.config);
  const response = await fetchMercadoPago({
    url: `${config.apiBaseUrl.replace(/\/$/, '')}/users/me`,
    init: {
      headers: {
        accept: 'application/json',
        authorization: `Bearer ${input.accessToken}`,
      },
    },
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Mercado Pago profile fetch failed with status ${response.status}: ${body}`);
  }

  const payload = toRecord(await response.json()) ?? {};
  const identification = getNestedRecord(payload, 'identification');
  const firstName = getString(payload, 'first_name') ?? getString(payload, 'firstName');
  const lastName = getString(payload, 'last_name') ?? getString(payload, 'lastName');
  const fullName =
    getString(payload, 'name') ??
    getString(payload, 'full_name') ??
    [firstName, lastName].filter(Boolean).join(' ');

  return {
    id: getString(payload, 'id'),
    email: getString(payload, 'email'),
    firstName,
    lastName,
    fullName: fullName || undefined,
    identificationType:
      getString(identification, 'type') ?? getString(payload, 'identification_type'),
    identificationNumber:
      getString(identification, 'number') ?? getString(payload, 'identification_number'),
  };
}

export function validateMercadoPagoIdentity(input: {
  expectedDniHash: string;
  expectedName: string;
  profile: MercadoPagoIdentityProfile;
}): MercadoPagoIdentityValidation {
  const providerDni = input.profile.identificationNumber;
  const providerName =
    input.profile.fullName ??
    [input.profile.firstName, input.profile.lastName].filter(Boolean).join(' ');
  const providerComparableDni = providerDni ? extractArgentineDniForComparison(providerDni) : null;
  const normalizedProviderName = normalizeMercadoPagoName(providerName);

  if (!providerComparableDni || !normalizedProviderName) {
    return {
      result: 'insufficient_data',
      dniMatches: false,
      nameScore: null,
      matchScoreBucket: 'none',
    };
  }

  const dniMatches = hashMercadoPagoDni(providerComparableDni) === input.expectedDniHash;
  const nameScore = scoreMercadoPagoNameMatch(input.expectedName, providerName);
  const result = dniMatches && nameScore >= 0.6 ? 'matched' : 'mismatch';

  return {
    result,
    dniMatches,
    nameScore,
    matchScoreBucket: bucketNameScore(nameScore),
  };
}

export function parseMercadoPagoOAuthEnvironment(value: unknown): MercadoPagoOAuthEnvironment {
  return mercadoPagoOAuthEnvironmentSchema.parse(value);
}
