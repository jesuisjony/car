import { ChatwootApiError } from '@car/integrations';
import { ZodError } from 'zod';

import { env } from '../config/env';

const GENERIC_INTERNAL_ERROR_MESSAGE = 'Unexpected server error';

export function getUnknownErrorMessage(error: unknown, options?: { nodeEnv?: string }): string {
  const nodeEnv = options?.nodeEnv ?? env.NODE_ENV;

  if (nodeEnv === 'production') {
    return GENERIC_INTERNAL_ERROR_MESSAGE;
  }

  return error instanceof Error ? error.message : GENERIC_INTERNAL_ERROR_MESSAGE;
}

export function getChatwootProviderErrorMessage(
  error: ChatwootApiError,
  options?: { nodeEnv?: string },
): string {
  const nodeEnv = options?.nodeEnv ?? env.NODE_ENV;

  if (nodeEnv === 'production') {
    return 'Support provider request failed';
  }

  return error.message;
}

export type ErrorResponseBody = {
  message: string;
  code: string;
  requestId?: string;
  issues?: unknown;
};

export class ApiError extends Error {
  constructor(
    readonly statusCode: number,
    readonly code: string,
    message: string,
    readonly issues?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const notificationErrorStatus: Record<
  'NOTIFICATION_EVENT_NOT_FOUND' | 'NOTIFICATION_INVALID_PREFERENCE' | 'NOTIFICATION_INVALID_INPUT',
  number
> = {
  NOTIFICATION_EVENT_NOT_FOUND: 404,
  NOTIFICATION_INVALID_PREFERENCE: 400,
  NOTIFICATION_INVALID_INPUT: 400,
};

export class NotificationServiceError extends ApiError {
  constructor(message: string, code: keyof typeof notificationErrorStatus) {
    super(notificationErrorStatus[code], code, message);
    this.name = 'NotificationServiceError';
  }
}

export class SupportServiceError extends ApiError {
  constructor(
    statusCode: number,
    code:
      | 'SUPPORT_UNAUTHORIZED'
      | 'SUPPORT_USER_NOT_FOUND'
      | 'SUPPORT_UNAVAILABLE'
      | 'SUPPORT_INVALID_WEBHOOK'
      | 'SUPPORT_PROVIDER_ERROR',
    message: string,
  ) {
    super(statusCode, code, message);
    this.name = 'SupportServiceError';
  }
}

export class WaitlistServiceError extends ApiError {
  constructor(
    message: string,
    statusCode: number,
    code: 'WAITLIST_INVALID_INPUT' | 'WAITLIST_EMAIL_EXISTS',
  ) {
    super(statusCode, code, message);
    this.name = 'WaitlistServiceError';
  }
}

export class TripDropoffAddressServiceError extends ApiError {
  constructor(statusCode: number, code: string, message: string) {
    super(statusCode, code, message);
    this.name = 'TripDropoffAddressServiceError';
  }
}

export class TripReviewsServiceError extends ApiError {
  constructor(
    statusCode: number,
    code:
      | 'TRIP_REVIEW_UNAUTHORIZED'
      | 'TRIP_REVIEW_FORBIDDEN'
      | 'TRIP_REVIEW_INVALID_STATE'
      | 'TRIP_REVIEW_EDIT_WINDOW_CLOSED',
    message: string,
  ) {
    super(statusCode, code, message);
    this.name = 'TripReviewsServiceError';
  }
}

export class TripRoutingServiceError extends ApiError {
  constructor(statusCode: number, code: string, message: string) {
    super(statusCode, code, message);
    this.name = 'TripRoutingServiceError';
  }
}

export class TripOfferPublishError extends ApiError {
  constructor(message: string) {
    super(400, 'TRIP_COORDINATES_REQUIRED', message);
    this.name = 'TripOfferPublishError';
  }
}

export class ExternalReputationImportError extends ApiError {
  constructor(
    statusCode: number,
    code:
      | 'EXTERNAL_REPUTATION_DISABLED'
      | 'EXTERNAL_REPUTATION_UNSUPPORTED_PROVIDER'
      | 'EXTERNAL_REPUTATION_USER_NOT_FOUND'
      | 'EXTERNAL_REPUTATION_KYC_REQUIRED'
      | 'EXTERNAL_REPUTATION_NAME_MISMATCH'
      | 'EXTERNAL_REPUTATION_ALREADY_LINKED'
      | 'EXTERNAL_REPUTATION_PROVIDER_ERROR',
    message: string,
  ) {
    super(statusCode, code, message);
    this.name = 'ExternalReputationImportError';
  }
}

export class AdminAccessError extends ApiError {
  constructor(statusCode: number, message: string) {
    super(statusCode, statusCode === 401 ? 'ADMIN_UNAUTHORIZED' : 'ADMIN_FORBIDDEN', message);
    this.name = 'AdminAccessError';
  }
}

export class DiditCapacityExceededError extends ApiError {
  constructor(quota: number) {
    super(429, 'DIDIT_CAPACITY_EXCEEDED', 'Didit monthly verification capacity is full', { quota });
    this.name = 'DiditCapacityExceededError';
  }

  get quota(): number {
    const issues = this.issues as { quota?: number } | undefined;
    return issues?.quota ?? 0;
  }
}

export class MercadoPagoConfigError extends ApiError {
  constructor(message: string) {
    super(503, 'MERCADO_PAGO_CONFIG_ERROR', message);
    this.name = 'MercadoPagoConfigError';
  }
}

const emailOtpErrorStatus: Record<
  | 'EMAIL_OTP_COOLDOWN_ACTIVE'
  | 'EMAIL_OTP_INVALID_CODE'
  | 'EMAIL_OTP_EXPIRED'
  | 'EMAIL_OTP_MAX_ATTEMPTS_EXCEEDED'
  | 'EMAIL_OTP_DELIVERY_FAILED'
  | 'EMAIL_OTP_EMAIL_MISMATCH'
  | 'EMAIL_OTP_USER_NOT_FOUND',
  number
> = {
  EMAIL_OTP_COOLDOWN_ACTIVE: 429,
  EMAIL_OTP_INVALID_CODE: 400,
  EMAIL_OTP_EXPIRED: 400,
  EMAIL_OTP_MAX_ATTEMPTS_EXCEEDED: 400,
  EMAIL_OTP_DELIVERY_FAILED: 502,
  EMAIL_OTP_EMAIL_MISMATCH: 400,
  EMAIL_OTP_USER_NOT_FOUND: 404,
};

export class EmailOtpError extends ApiError {
  constructor(code: keyof typeof emailOtpErrorStatus, message: string, retryAfterSeconds?: number) {
    super(
      emailOtpErrorStatus[code],
      code,
      message,
      retryAfterSeconds !== undefined ? { retryAfterSeconds } : undefined,
    );
    this.name = 'EmailOtpError';
  }

  get retryAfterSeconds(): number | undefined {
    const issues = this.issues as { retryAfterSeconds?: number } | undefined;
    return issues?.retryAfterSeconds;
  }
}

export function toErrorResponse(
  error: unknown,
  requestId?: string,
): {
  statusCode: number;
  body: ErrorResponseBody;
} {
  if (error instanceof ApiError) {
    return {
      statusCode: error.statusCode,
      body: {
        message: error.message,
        code: error.code,
        requestId,
        issues: error.issues,
      },
    };
  }

  if (error instanceof ZodError) {
    return {
      statusCode: 400,
      body: {
        message: 'Invalid request payload',
        code: 'VALIDATION_ERROR',
        requestId,
        issues: error.flatten(),
      },
    };
  }

  if (error instanceof ChatwootApiError) {
    const statusCode = error.statusCode >= 400 && error.statusCode < 600 ? error.statusCode : 502;

    return {
      statusCode,
      body: {
        message: getChatwootProviderErrorMessage(error),
        code: 'CHATWOOT_PROVIDER_ERROR',
        requestId,
      },
    };
  }

  return {
    statusCode: 500,
    body: {
      message: getUnknownErrorMessage(error),
      code: 'INTERNAL_SERVER_ERROR',
      requestId,
    },
  };
}
