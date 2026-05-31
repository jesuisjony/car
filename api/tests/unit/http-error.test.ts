import { describe, expect, it } from 'vitest';
import type { ZodError } from 'zod';
import { z } from 'zod';

import { ChatwootApiError } from '@car/integrations';

import {
  AdminAccessError,
  ApiError,
  DiditCapacityExceededError,
  EmailOtpError,
  ExternalReputationImportError,
  MercadoPagoConfigError,
  NotificationServiceError,
  SupportServiceError,
  TripOfferPublishError,
  TripReviewsServiceError,
  WaitlistServiceError,
  getUnknownErrorMessage,
  toErrorResponse,
} from '../../src/lib/http-error';

describe('toErrorResponse', () => {
  it('maps ApiError subclasses to status and body', () => {
    const error = new ApiError(404, 'NOT_FOUND', 'Resource missing');
    const response = toErrorResponse(error, 'req-1');

    expect(response.statusCode).toBe(404);
    expect(response.body).toEqual({
      message: 'Resource missing',
      code: 'NOT_FOUND',
      requestId: 'req-1',
      issues: undefined,
    });
  });

  it('maps ZodError to validation response', () => {
    const schema = z.object({ name: z.string().min(2) });
    let caught: ZodError | null = null;

    try {
      schema.parse({ name: 'a' });
    } catch (error) {
      caught = error as ZodError;
    }

    const response = toErrorResponse(caught, 'req-2');

    expect(response.statusCode).toBe(400);
    expect(response.body.code).toBe('VALIDATION_ERROR');
    expect(response.body.issues).toBeDefined();
  });

  it('maps domain service errors', () => {
    expect(
      toErrorResponse(new NotificationServiceError('missing', 'NOTIFICATION_EVENT_NOT_FOUND'))
        .statusCode,
    ).toBe(404);
    expect(
      toErrorResponse(new SupportServiceError(503, 'SUPPORT_UNAVAILABLE', 'down')).body.code,
    ).toBe('SUPPORT_UNAVAILABLE');
    expect(
      toErrorResponse(new WaitlistServiceError('dup', 409, 'WAITLIST_EMAIL_EXISTS')).statusCode,
    ).toBe(409);
    expect(
      toErrorResponse(new TripReviewsServiceError(403, 'TRIP_REVIEW_FORBIDDEN', 'nope')).statusCode,
    ).toBe(403);
    expect(toErrorResponse(new TripOfferPublishError('coords required')).body.code).toBe(
      'TRIP_COORDINATES_REQUIRED',
    );
    expect(
      toErrorResponse(
        new ExternalReputationImportError(400, 'EXTERNAL_REPUTATION_KYC_REQUIRED', 'kyc'),
      ).statusCode,
    ).toBe(400);
    expect(toErrorResponse(new AdminAccessError(401, 'Unauthorized')).body.code).toBe(
      'ADMIN_UNAUTHORIZED',
    );
    expect(toErrorResponse(new DiditCapacityExceededError(100)).body.issues).toEqual({
      quota: 100,
    });
    expect(toErrorResponse(new MercadoPagoConfigError('missing secret')).statusCode).toBe(503);
  });

  it('maps EmailOtpError with retry metadata in issues', () => {
    const response = toErrorResponse(
      new EmailOtpError('EMAIL_OTP_COOLDOWN_ACTIVE', 'Wait before retrying', 30),
    );

    expect(response.statusCode).toBe(429);
    expect(response.body.code).toBe('EMAIL_OTP_COOLDOWN_ACTIVE');
    expect(response.body.issues).toEqual({ retryAfterSeconds: 30 });
  });

  it('maps ChatwootApiError', () => {
    const response = toErrorResponse(new ChatwootApiError('provider failed', 502));

    expect(response.statusCode).toBe(502);
    expect(response.body.code).toBe('CHATWOOT_PROVIDER_ERROR');
  });

  it('maps unknown errors to internal server error', () => {
    const response = toErrorResponse(new Error('boom'));

    expect(response.statusCode).toBe(500);
    expect(response.body.code).toBe('INTERNAL_SERVER_ERROR');
    expect(response.body.message).toBe('boom');
  });

  it('hides internal error details in production', () => {
    expect(
      getUnknownErrorMessage(new Error('database connection leaked secret'), {
        nodeEnv: 'production',
      }),
    ).toBe('Unexpected server error');
    expect(
      getUnknownErrorMessage(new Error('database connection leaked secret'), {
        nodeEnv: 'development',
      }),
    ).toBe('database connection leaked secret');
  });
});
