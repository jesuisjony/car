import { z } from 'zod';

export const apiErrorResponseSchema = z.object({
  message: z.string(),
  code: z.string(),
  requestId: z.string().optional(),
  issues: z.unknown().optional(),
});

export type ApiErrorResponse = z.infer<typeof apiErrorResponseSchema>;

export function parseApiErrorResponse(payload: unknown): ApiErrorResponse | null {
  const parsed = apiErrorResponseSchema.safeParse(payload);
  return parsed.success ? parsed.data : null;
}
