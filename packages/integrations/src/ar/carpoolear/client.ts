import {
  carpoolearRatingsResponseSchema,
  carpoolearUserResponseSchema,
  carpoolearUserSearchResponseSchema,
  type CarpoolearRating,
  type CarpoolearReputationSnapshot,
  type CarpoolearUser,
  type NormalizedExternalRating,
} from './types';

export type CarpoolearClientConfig = {
  baseUrl?: string;
  accessToken?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
};

const DEFAULT_CARPOOLEAR_API_BASE_URL = 'https://carpoolear.com.ar/api';
const DEFAULT_CARPOOLEAR_TIMEOUT_MS = 7_500;

export class CarpoolearClientError extends Error {
  constructor(
    public readonly code:
      | 'CARPOOLEAR_HTTP_ERROR'
      | 'CARPOOLEAR_INVALID_RESPONSE'
      | 'CARPOOLEAR_TIMEOUT'
      | 'CARPOOLEAR_USER_NOT_FOUND',
    message: string,
    public readonly statusCode?: number,
  ) {
    super(message);
    this.name = 'CarpoolearClientError';
  }
}

function trimBaseUrl(value: string): string {
  return value.replace(/\/+$/, '');
}

function normalizeRatingScore(value: CarpoolearRating['rating']): number | null {
  if (value === true || value === 1 || value === '1' || value === 'true') {
    return 5;
  }

  if (value === false || value === 0 || value === '0' || value === 'false') {
    return 1;
  }

  return null;
}

function normalizeComment(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : null;
}

function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

function normalizeRating(input: CarpoolearRating): NormalizedExternalRating | null {
  const score = normalizeRatingScore(input.rating);

  if (!score) {
    return null;
  }

  return {
    externalReviewId: input.id,
    externalAuthorId: input.from?.id ?? null,
    externalAuthorName: input.from?.name?.trim() || 'Carpoolear',
    externalTripId: input.trip?.id ?? null,
    score,
    comment: normalizeComment(input.comment),
    externalCreatedAt: input.rate_at ?? null,
  };
}

async function parseJsonResponse(response: Response): Promise<unknown> {
  if (!response.ok) {
    const body = await response.text().catch(() => '');
    const details = body.trim() ? `: ${body.trim().slice(0, 300)}` : '';
    throw new CarpoolearClientError(
      'CARPOOLEAR_HTTP_ERROR',
      `Carpoolear API returned ${response.status}${details}`,
      response.status,
    );
  }

  try {
    return await response.json();
  } catch {
    throw new CarpoolearClientError(
      'CARPOOLEAR_INVALID_RESPONSE',
      'Carpoolear API returned invalid JSON',
      response.status,
    );
  }
}

async function requestJson(input: {
  url: string;
  headers: HeadersInit;
  fetcher: typeof fetch;
  timeoutMs: number;
}): Promise<unknown> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), input.timeoutMs);

  try {
    const response = await input.fetcher(input.url, {
      headers: input.headers,
      signal: controller.signal,
    });
    return await parseJsonResponse(response);
  } catch (error) {
    if (error instanceof CarpoolearClientError) {
      throw error;
    }

    if (error instanceof Error && error.name === 'AbortError') {
      throw new CarpoolearClientError(
        'CARPOOLEAR_TIMEOUT',
        `Carpoolear API request timed out after ${input.timeoutMs}ms`,
      );
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

async function resolveCarpoolearUserByEmail(input: {
  email: string;
  baseUrl: string;
  headers: HeadersInit;
  fetcher: typeof fetch;
  timeoutMs: number;
}): Promise<CarpoolearUser> {
  const searchParams = new URLSearchParams({ name: input.email });
  const payload = await requestJson({
    url: `${input.baseUrl}/users/search?${searchParams.toString()}`,
    headers: input.headers,
    fetcher: input.fetcher,
    timeoutMs: input.timeoutMs,
  });
  const parsed = carpoolearUserSearchResponseSchema
    .transform((value) => (Array.isArray(value) ? value : value.data))
    .safeParse(payload);

  if (!parsed.success) {
    throw new CarpoolearClientError(
      'CARPOOLEAR_INVALID_RESPONSE',
      'Carpoolear user search returned an unexpected response',
    );
  }

  const requestedEmail = normalizeEmail(input.email);
  const usersWithEmail = parsed.data.filter((user) => user.email);
  const user =
    usersWithEmail.find((candidate) => normalizeEmail(candidate.email ?? '') === requestedEmail) ??
    (usersWithEmail.length === 0 && parsed.data.length === 1 ? parsed.data[0] : undefined);

  if (!user) {
    throw new CarpoolearClientError(
      'CARPOOLEAR_USER_NOT_FOUND',
      usersWithEmail.length > 0
        ? 'Carpoolear user search did not return an exact email match'
        : 'Carpoolear user search returned multiple ambiguous matches',
    );
  }

  return user;
}

export async function fetchCarpoolearReputationSnapshot(
  externalUserId: string,
  config: CarpoolearClientConfig = {},
): Promise<CarpoolearReputationSnapshot> {
  const fetcher = config.fetchImpl ?? fetch;
  const baseUrl = trimBaseUrl(config.baseUrl ?? DEFAULT_CARPOOLEAR_API_BASE_URL);
  const timeoutMs = config.timeoutMs ?? DEFAULT_CARPOOLEAR_TIMEOUT_MS;
  const headers: HeadersInit = config.accessToken
    ? { Authorization: `Bearer ${config.accessToken}` }
    : {};
  const encodedUserId = encodeURIComponent(externalUserId);

  const [userPayload, ratingsPayload] = await Promise.all([
    requestJson({
      url: `${baseUrl}/users/${encodedUserId}`,
      headers,
      fetcher,
      timeoutMs,
    }),
    requestJson({
      url: `${baseUrl}/users/${encodedUserId}/ratings`,
      headers,
      fetcher,
      timeoutMs,
    }),
  ]);

  const user = carpoolearUserResponseSchema.parse(userPayload).data;
  const ratingsResponse = carpoolearRatingsResponseSchema.parse(ratingsPayload);
  const rawRatings = Array.isArray(ratingsResponse) ? ratingsResponse : ratingsResponse.data;
  const ratings = rawRatings
    .map((rating) => normalizeRating(rating))
    .filter((rating): rating is NormalizedExternalRating => Boolean(rating));
  const distinctRatedTripIds = new Set(
    ratings
      .map((rating) => rating.externalTripId)
      .filter((externalTripId): externalTripId is string => Boolean(externalTripId)),
  );

  return {
    externalUserId: user.id,
    displayName: user.name,
    positiveRatings: user.positive_ratings,
    negativeRatings: user.negative_ratings,
    tripsCount:
      distinctRatedTripIds.size > 0
        ? distinctRatedTripIds.size
        : user.positive_ratings + user.negative_ratings,
    ratings,
  };
}

export async function fetchCarpoolearReputationSnapshotByEmail(
  email: string,
  config: CarpoolearClientConfig = {},
): Promise<CarpoolearReputationSnapshot> {
  const fetcher = config.fetchImpl ?? fetch;
  const baseUrl = trimBaseUrl(config.baseUrl ?? DEFAULT_CARPOOLEAR_API_BASE_URL);
  const timeoutMs = config.timeoutMs ?? DEFAULT_CARPOOLEAR_TIMEOUT_MS;
  const headers: HeadersInit = config.accessToken
    ? { Authorization: `Bearer ${config.accessToken}` }
    : {};
  const user = await resolveCarpoolearUserByEmail({ email, baseUrl, headers, fetcher, timeoutMs });

  return await fetchCarpoolearReputationSnapshot(user.id, {
    ...config,
    baseUrl,
    fetchImpl: fetcher,
    timeoutMs,
  });
}
