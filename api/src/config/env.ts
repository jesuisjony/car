import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { z } from 'zod';

const currentDir = dirname(fileURLToPath(import.meta.url));
const INSECURE_CHAT_KEY_PLACEHOLDER = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';
const INSECURE_PII_KEY_PLACEHOLDER = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';

export function hasInsecureChatKeyPlaceholder(rawValue: string): boolean {
  try {
    const parsed = JSON.parse(rawValue) as Record<string, unknown>;

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return false;
    }

    return Object.values(parsed).some((value) => value === INSECURE_CHAT_KEY_PLACEHOLDER);
  } catch {
    return false;
  }
}

export function hasInsecurePiiKeyPlaceholder(rawValue: string): boolean {
  return rawValue === INSECURE_PII_KEY_PLACEHOLDER || hasInsecureChatKeyPlaceholder(rawValue);
}

function stripWrappingQuotes(value: string): string {
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1);
  }

  return value;
}

function loadEnvFile(filePath: string): void {
  if (!existsSync(filePath)) {
    return;
  }

  const content = readFileSync(filePath, 'utf8');

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();

    if (!line || line.startsWith('#')) {
      continue;
    }

    const separatorIndex = line.indexOf('=');

    if (separatorIndex === -1) {
      continue;
    }

    const key = line.slice(0, separatorIndex).trim();

    if (!key || process.env[key] !== undefined) {
      continue;
    }

    const value = line.slice(separatorIndex + 1).trim();
    process.env[key] = stripWrappingQuotes(value);
  }
}

loadEnvFile(resolve(currentDir, '../../../.env'));
loadEnvFile(resolve(currentDir, '../../../.env.local'));

// Treat empty-string env vars as absent so optional validators don't fire on blank placeholders.
const rawEnv = Object.fromEntries(
  Object.entries(process.env).map(([k, v]) => [k, v === '' ? undefined : v]),
);

const envBoolean = z.preprocess((value) => {
  if (typeof value !== 'string') {
    return value;
  }

  const normalized = value.trim().toLowerCase();

  if (['true', '1', 'yes', 'on'].includes(normalized)) {
    return true;
  }

  if (['false', '0', 'no', 'off'].includes(normalized)) {
    return false;
  }

  return value;
}, z.boolean());

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().optional(),
  API_PORT: z.coerce.number().default(3007),
  API_HOST: z.string().default('0.0.0.0'),
  RENDER_EXTERNAL_URL: z.string().url().optional(),
  CORS_ORIGIN: z.string().default('http://localhost:8083,http://localhost:5173'),
  ADMIN_ENABLED: envBoolean.default(false),
  ADMIN_BASE_URL: z.string().url().optional(),
  ADMIN_ROOT_PATH: z.string().default('/admin'),
  ADMIN_ALLOWED_ROLES: z.string().default('superadmin,admin,moderator'),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.string().url().optional(),
  BETTER_AUTH_BASE_PATH: z.string().default('/api/auth'),
  BETTER_AUTH_TRUSTED_ORIGINS: z
    .string()
    .default('http://localhost:8083,http://localhost:5173,http://localhost:19006'),
  BETTER_AUTH_SECURE_COOKIES: envBoolean.optional(),
  BETTER_AUTH_COOKIE_DOMAIN: z.string().optional(),
  EXPO_PUBLIC_APP_SCHEME: z.string().default('car'),
  DATABASE_URL: z.string().min(1),
  DATABASE_POOL_MAX: z.coerce.number().int().min(1).max(50).default(5),
  REDIS_URL: z.string().optional(),
  REDIS_TOKEN: z.string().optional(),
  CHAT_MASTER_KEYS_JSON: z.string().optional(),
  CHAT_MASTER_KEY: z.string().optional(),
  CHAT_ACTIVE_KEY_VERSION: z.coerce.number().int().positive().default(1),
  PII_ENCRYPTION_KEYS_JSON: z.string().optional(),
  PII_ENCRYPTION_KEY: z.string().optional(),
  PII_ACTIVE_KEY_VERSION: z.coerce.number().int().positive().default(1),
  PII_HASH_KEY: z.string().optional(),
  CHAT_RETENTION_DAYS: z.coerce.number().int().min(1).default(90),
  CHAT_STORAGE_BUCKET: z.string().optional(),
  CHAT_STORAGE_PUBLIC_BASE_URL: z.string().url().optional(),
  CHAT_STORAGE_SIGNED_URL_TTL_SECONDS: z.coerce.number().int().min(60).max(3600).default(900),
  POSTHOG_KEY: z.string().optional(),
  POSTHOG_HOST: z.string().url().default('https://us.i.posthog.com'),
  POSTHOG_ENVIRONMENT: z.enum(['development', 'production']).optional(),
  POSTHOG_DEBUG: envBoolean.default(false),
  POSTHOG_DISABLED: envBoolean.default(false),
  POSTHOG_ENABLE_EXCEPTION_AUTOCAPTURE: envBoolean.default(true),
  POSTHOG_PERSONAL_API_KEY: z.string().optional(),
  NOTIFICATIONS_CONFIG_PATH: z.string().optional(),
  NOTIFICATION_RATE_LIMIT_WINDOW_SECONDS: z.coerce.number().int().min(1).default(120),
  EMAIL_OTP_PROVIDER: z.enum(['console', 'resend']).default('console'),
  EMAIL_OTP_FROM: z.string().email().optional(),
  EMAIL_OTP_LENGTH: z.coerce.number().int().min(4).max(8).default(6),
  EMAIL_OTP_TTL_SECONDS: z.coerce.number().int().min(60).max(1800).default(600),
  EMAIL_OTP_RESEND_COOLDOWN_SECONDS: z.coerce.number().int().min(30).max(600).default(60),
  EMAIL_OTP_MAX_ATTEMPTS: z.coerce.number().int().min(1).max(10).default(5),
  RESEND_API_KEY: z.string().optional(),
  RESEND_FROM_EMAIL: z.string().email().optional(),
  RESEND_WEBHOOK_SECRET: z.string().optional(),
  EVOLUTION_API_BASE_URL: z.string().url().default('http://localhost:8085'),
  EVOLUTION_API_KEY: z.string().optional(),
  EVOLUTION_INSTANCE_NAME: z.string().min(1).default('car-waitlist'),
  EVOLUTION_SEND_ENABLED: envBoolean.default(false),
  WAITLIST_WELCOME_MESSAGE: z
    .string()
    .default(
      'Hola {{name}}! Gracias por sumarte a la lista de espera de Car. Te escribimos pronto para conocer tu ruta ideal.',
    ),
  CHATWOOT_BASE_URL: z.string().url().optional(),
  CHATWOOT_ACCOUNT_ID: z.coerce.number().int().positive().optional(),
  CHATWOOT_API_ACCESS_TOKEN: z.string().min(1).optional(),
  CHATWOOT_API_INBOX_ID: z.coerce.number().int().positive().optional(),
  CHATWOOT_CLIENT_INBOX_IDENTIFIER: z.string().min(1).optional(),
  CHATWOOT_CLIENT_HMAC_TOKEN: z.string().min(1).optional(),
  CHATWOOT_WEBHOOK_SECRET: z.string().min(1).optional(),
  JWT_ACCESS_SECRET: z.string().min(16),
  JWT_REFRESH_SECRET: z.string().min(16),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('30d'),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GOOGLE_WEB_CLIENT_ID: z.string().optional(),
  GOOGLE_IOS_CLIENT_ID: z.string().optional(),
  GOOGLE_ANDROID_CLIENT_ID: z.string().optional(),
  GOOGLE_ROUTES_API_KEY: z.string().optional(),
  GOOGLE_ROUTES_BASE_URL: z
    .string()
    .url()
    .default('https://routes.googleapis.com/directions/v2:computeRoutes'),
  GOOGLE_ROUTES_LANGUAGE_CODE: z.string().min(2).default('es-AR'),
  GOOGLE_ROUTES_TRAFFIC_MODEL: z
    .enum(['BEST_GUESS', 'PESSIMISTIC', 'OPTIMISTIC'])
    .default('BEST_GUESS'),
  APPLE_CLIENT_ID: z.string().optional(),
  APPLE_CLIENT_SECRET: z.string().optional(),
  APPLE_TEAM_ID: z.string().optional(),
  APPLE_KEY_ID: z.string().optional(),
  APPLE_PRIVATE_KEY: z.string().optional(),
  TELEGRAM_CLIENT_ID: z.string().optional(),
  TELEGRAM_CLIENT_SECRET: z.string().optional(),
  TELEGRAM_REDIRECT_URI: z.string().url().optional(),
  TELEGRAM_SCOPE: z.string().default('openid profile phone'),
  PHONE_OTP_BACKEND: z.enum(['twilio_verify', 'better_auth', 'console']).default('twilio_verify'),
  TWILIO_ACCOUNT_SID: z.string().optional(),
  TWILIO_AUTH_TOKEN: z.string().optional(),
  TWILIO_VERIFY_SERVICE_SID: z.string().optional(),
  TWILIO_VERIFY_DEFAULT_CHANNEL: z.enum(['sms', 'whatsapp']).default('sms'),
  MERCADO_PAGO_ACCESS_TOKEN: z.string().optional(),
  MERCADO_PAGO_WEBHOOK_SECRET: z.string().optional(),
  MERCADO_PAGO_NOTIFICATION_URL: z.string().url().optional(),
  MERCADO_PAGO_SUCCESS_URL: z.string().url().optional(),
  MERCADO_PAGO_FAILURE_URL: z.string().url().optional(),
  MERCADO_PAGO_PENDING_URL: z.string().url().optional(),
  MERCADO_PAGO_OAUTH_ENV: z.enum(['sandbox', 'production']).default('sandbox'),
  MERCADO_PAGO_OAUTH_CLIENT_ID: z.string().optional(),
  MERCADO_PAGO_OAUTH_CLIENT_SECRET: z.string().optional(),
  MERCADO_PAGO_OAUTH_REDIRECT_URL: z
    .string()
    .url()
    .default('http://localhost:3007/verification/mercadopago/callback'),
  DLOCAL_ENV: z.enum(['sandbox', 'production']).default('sandbox'),
  DLOCAL_PAYINS_BASE_URL: z.string().url().default('https://sandbox.dlocal.com'),
  DLOCAL_PAYINS_X_LOGIN: z.string().optional(),
  DLOCAL_PAYINS_X_TRANS_KEY: z.string().optional(),
  DLOCAL_PAYINS_SECRET_KEY: z.string().optional(),
  DLOCAL_PAYINS_NOTIFICATION_URL: z.string().url().default('http://localhost:3007/webhooks/dlocal'),
  DLOCAL_PAYINS_CALLBACK_URL: z
    .string()
    .url()
    .default('http://localhost:8083/payment/dlocal/return'),
  DLOCAL_PAYOUTS_BASE_URL: z.string().url().default('https://sandbox.dlocal.com'),
  DLOCAL_PAYOUTS_CLIENT_ID: z.string().optional(),
  DLOCAL_PAYOUTS_CLIENT_SECRET: z.string().optional(),
  DLOCAL_PAYOUTS_NOTIFICATION_URL: z
    .string()
    .url()
    .default('http://localhost:3007/webhooks/dlocal'),
  DLOCAL_PLATFORM_FEE_BPS: z.coerce.number().int().min(0).max(5000).default(1000),
  DLOCAL_DEFAULT_COUNTRY: z.string().length(2).default('AR'),
  DLOCAL_DEFAULT_CURRENCY: z.string().length(3).default('ARS'),
  DLOCAL_WEBHOOK_MAX_SKEW_SECONDS: z.coerce.number().int().min(60).max(3600).default(300),
  GEOCODING_BASE_URL: z.string().url().optional(),
  GEOCODING_EMAIL: z.string().email().optional(),
  GEOCODING_REQUEST_TIMEOUT_MS: z.coerce.number().int().min(250).max(30000).default(5000),
  GEOREF_BASE_URL: z.string().url().default('https://apis.datos.gob.ar/georef/api/v2.0'),
  ROUTING_BASE_URL: z.string().url().default('https://router.project-osrm.org'),
  ROUTING_REQUEST_TIMEOUT_MS: z.coerce.number().int().min(250).max(30000).default(5000),
  API_NINJAS_API_KEY: z.string().optional(),
  API_NINJAS_BASE_URL: z.string().url().default('https://api.api-ninjas.com/v1'),
  ENABLE_DEMO_TRIP_OFFERS: envBoolean.optional(),
  CARPOOLEAR_API_BASE_URL: z.string().url().default('https://carpoolear.com.ar/api'),
  CARPOOLEAR_API_TOKEN: z.string().optional(),
  EXTERNAL_REPUTATION_IMPORT_COOLDOWN_SECONDS: z.coerce.number().int().min(0).max(3600).default(60),
  TRIP_COORDINATION_WHATSAPP_PHONE: z
    .string()
    .regex(/^\d{8,18}$/)
    .optional(),
  DIDIT_API_KEY: z.string().min(1),
  DIDIT_WORKFLOW_ID: z.string().min(1),
  DIDIT_WORKFLOW_IDENTITY: z.string().min(1).optional(),
  DIDIT_WORKFLOW_DRIVER_LICENSE: z.string().min(1).optional(),
  DIDIT_WORKFLOW_DRIVER_BACKGROUND_CHECK: z.string().min(1).optional(),
  DIDIT_WEBHOOK_SECRET: z.string().min(1),
  DIDIT_WEBHOOK_SECRET_FALLBACK: z.string().min(1).optional(),
  DIDIT_API_BASE_URL: z.string().url().default('https://verification.didit.me/v3'),
  DIDIT_CALLBACK_URL: z.string().url().default('http://localhost:8083/verification/complete'),
  DIDIT_MONTHLY_FREE_QUOTA: z.coerce.number().int().min(0).default(100),
  BUS_TICKETS_PROVIDER: z.enum(['demo', 'p10']).default('demo'),
  P10_SITE_URL: z.string().url().default('https://www.plataforma10.com.ar'),
  P10_BASE_URL: z.string().url().optional(),
  P10_CLIENT_ID: z.string().optional(),
});

const parsedEnv = envSchema.parse(rawEnv);

const resolvedChatMasterKeysJson =
  parsedEnv.CHAT_MASTER_KEYS_JSON ??
  (parsedEnv.CHAT_MASTER_KEY
    ? JSON.stringify({
        [String(parsedEnv.CHAT_ACTIVE_KEY_VERSION)]: parsedEnv.CHAT_MASTER_KEY,
      })
    : '{"1":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="}');

const resolvedPiiEncryptionKeysJson =
  parsedEnv.PII_ENCRYPTION_KEYS_JSON ??
  (parsedEnv.PII_ENCRYPTION_KEY
    ? JSON.stringify({
        [String(parsedEnv.PII_ACTIVE_KEY_VERSION)]: parsedEnv.PII_ENCRYPTION_KEY,
      })
    : '{"1":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="}');

const resolvedPiiHashKey = parsedEnv.PII_HASH_KEY ?? INSECURE_PII_KEY_PLACEHOLDER;

if (
  parsedEnv.NODE_ENV === 'production' &&
  hasInsecureChatKeyPlaceholder(resolvedChatMasterKeysJson)
) {
  throw new Error(
    'CHAT_MASTER_KEYS_JSON contains the insecure default placeholder key. Set unique 32-byte base64 keys before starting production.',
  );
}

if (
  parsedEnv.NODE_ENV === 'production' &&
  (hasInsecurePiiKeyPlaceholder(resolvedPiiEncryptionKeysJson) ||
    hasInsecurePiiKeyPlaceholder(resolvedPiiHashKey))
) {
  throw new Error(
    'PII encryption/hash keys contain insecure defaults. Set PII_ENCRYPTION_KEYS_JSON and PII_HASH_KEY before starting production.',
  );
}

export const env = {
  ...parsedEnv,
  API_PORT: parsedEnv.PORT ?? parsedEnv.API_PORT,
  ENABLE_DEMO_TRIP_OFFERS: parsedEnv.ENABLE_DEMO_TRIP_OFFERS ?? parsedEnv.NODE_ENV !== 'production',
  BETTER_AUTH_URL:
    parsedEnv.BETTER_AUTH_URL ?? parsedEnv.RENDER_EXTERNAL_URL ?? 'http://localhost:3007',
  CHAT_MASTER_KEYS_JSON: resolvedChatMasterKeysJson,
  PII_ENCRYPTION_KEYS_JSON: resolvedPiiEncryptionKeysJson,
  PII_HASH_KEY: resolvedPiiHashKey,
  POSTHOG_ENVIRONMENT:
    parsedEnv.POSTHOG_ENVIRONMENT ??
    (parsedEnv.NODE_ENV === 'production' ? 'production' : 'development'),
  PHONE_OTP_BACKEND_CONFIGURED: Boolean(rawEnv.PHONE_OTP_BACKEND),
};
