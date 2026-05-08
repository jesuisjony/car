import { Elysia, t } from 'elysia';

import { WaitlistServiceError, getWaitlistService } from './service';

function toHttpError(
  status: (code: number, response: unknown) => unknown,
  error: unknown,
): unknown {
  if (error instanceof WaitlistServiceError) {
    return status(error.statusCode, {
      message: error.message,
      code: error.code,
    });
  }

  return status(500, {
    message: error instanceof Error ? error.message : 'Unexpected waitlist error',
    code: 'WAITLIST_UNKNOWN_ERROR',
  });
}

export const waitlistRoutes = new Elysia({ prefix: '/api/waitlist' }).post(
  '/signup',
  async ({ body, status }) => {
    try {
      const service = getWaitlistService();
      const result = await service.signup(body);

      return {
        ok: true,
        ...result,
      };
    } catch (error) {
      return toHttpError(status, error);
    }
  },
  {
    body: t.Object({
      name: t.String({ minLength: 2, maxLength: 120 }),
      phone: t.String({ minLength: 6, maxLength: 24 }),
      city: t.Optional(t.String({ maxLength: 80 })),
    }),
  },
);
