import { createRemoteJWKSet, jwtVerify } from 'jose';

import { env } from '../../config/env';

type TelegramTokenResponse = {
  access_token: string;
  token_type: string;
  expires_in: number;
  id_token: string;
};

type PendingTelegramFlow = {
  callbackUrl: string;
  nonce: string;
  codeVerifier: string;
  expiresAt: number;
};

export type TelegramProfile = {
  id: string;
  name?: string;
  preferredUsername?: string;
  picture?: string;
  phoneNumber?: string;
};

type BeginTelegramFlowInput = {
  callbackUrl: string;
};

type CompleteTelegramFlowInput = {
  code: string;
  state: string;
};

type CompleteTelegramFlowResult = {
  profile: TelegramProfile;
  rawIdToken: string;
};

const TELEGRAM_AUTH_URL = 'https://oauth.telegram.org/auth';
const TELEGRAM_TOKEN_URL = 'https://oauth.telegram.org/token';
const TELEGRAM_ISSUER = 'https://oauth.telegram.org';
const TELEGRAM_JWKS_URL = new URL('https://oauth.telegram.org/.well-known/jwks.json');
const TELEGRAM_FLOW_TTL_MS = 10 * 60 * 1000;
const pendingFlows = new Map<string, PendingTelegramFlow>();
const jwks = createRemoteJWKSet(TELEGRAM_JWKS_URL);

function base64Url(input: Uint8Array): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

async function createCodeChallenge(codeVerifier: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(codeVerifier));
  return base64Url(new Uint8Array(digest));
}

function randomString(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return base64Url(bytes);
}

function assertTelegramConfig(): void {
  if (!env.TELEGRAM_CLIENT_ID || !env.TELEGRAM_CLIENT_SECRET || !env.TELEGRAM_REDIRECT_URI) {
    throw new Error('Telegram OIDC is not configured');
  }
}

function buildTokenRequestBody(params: Record<string, string>): string {
  const search = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    search.set(key, value);
  }

  return search.toString();
}

function buildTelegramProfile(payload: Record<string, unknown>): TelegramProfile {
  const subject = payload.sub;

  return {
    id: typeof subject === 'string' ? subject : String(payload.id ?? ''),
    name: typeof payload.name === 'string' ? payload.name : undefined,
    preferredUsername:
      typeof payload.preferred_username === 'string' ? payload.preferred_username : undefined,
    picture: typeof payload.picture === 'string' ? payload.picture : undefined,
    phoneNumber: typeof payload.phone_number === 'string' ? payload.phone_number : undefined,
  };
}

export function isTelegramConfigured(): boolean {
  return Boolean(env.TELEGRAM_CLIENT_ID && env.TELEGRAM_CLIENT_SECRET && env.TELEGRAM_REDIRECT_URI);
}

export async function beginTelegramOidcFlow({
  callbackUrl,
}: BeginTelegramFlowInput): Promise<string> {
  assertTelegramConfig();

  const state = randomString();
  const nonce = randomString();
  const codeVerifier = randomString();
  const codeChallenge = await createCodeChallenge(codeVerifier);

  pendingFlows.set(state, {
    callbackUrl,
    nonce,
    codeVerifier,
    expiresAt: Date.now() + TELEGRAM_FLOW_TTL_MS,
  });

  const authUrl = new URL(TELEGRAM_AUTH_URL);
  authUrl.searchParams.set('client_id', env.TELEGRAM_CLIENT_ID!);
  authUrl.searchParams.set('redirect_uri', env.TELEGRAM_REDIRECT_URI!);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', env.TELEGRAM_SCOPE);
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('nonce', nonce);
  authUrl.searchParams.set('code_challenge', codeChallenge);
  authUrl.searchParams.set('code_challenge_method', 'S256');

  return authUrl.toString();
}

export async function completeTelegramOidcFlow({
  code,
  state,
}: CompleteTelegramFlowInput): Promise<CompleteTelegramFlowResult> {
  assertTelegramConfig();

  const flow = pendingFlows.get(state);
  if (!flow) {
    throw new Error('Telegram OIDC state is invalid');
  }

  pendingFlows.delete(state);

  if (flow.expiresAt < Date.now()) {
    throw new Error('Telegram OIDC state is expired');
  }

  const basicAuth = Buffer.from(
    `${env.TELEGRAM_CLIENT_ID!}:${env.TELEGRAM_CLIENT_SECRET!}`,
    'utf8',
  ).toString('base64');

  const tokenResponse = await fetch(TELEGRAM_TOKEN_URL, {
    method: 'POST',
    headers: {
      authorization: `Basic ${basicAuth}`,
      'content-type': 'application/x-www-form-urlencoded',
    },
    body: buildTokenRequestBody({
      grant_type: 'authorization_code',
      code,
      redirect_uri: env.TELEGRAM_REDIRECT_URI!,
      client_id: env.TELEGRAM_CLIENT_ID!,
      code_verifier: flow.codeVerifier,
    }),
  });

  if (!tokenResponse.ok) {
    throw new Error(`Telegram token exchange failed with status ${tokenResponse.status}`);
  }

  const tokenPayload = (await tokenResponse.json()) as TelegramTokenResponse;

  if (!tokenPayload.id_token) {
    throw new Error('Telegram token exchange did not return an id_token');
  }

  const verified = await jwtVerify(tokenPayload.id_token, jwks, {
    issuer: TELEGRAM_ISSUER,
    audience: env.TELEGRAM_CLIENT_ID!,
  });

  if (verified.payload.nonce !== flow.nonce) {
    throw new Error('Telegram OIDC nonce mismatch');
  }

  return {
    profile: buildTelegramProfile(verified.payload as Record<string, unknown>),
    rawIdToken: tokenPayload.id_token,
  };
}
