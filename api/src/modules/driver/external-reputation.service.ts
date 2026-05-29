import { and, desc, eq, ne, sql } from 'drizzle-orm';
import {
  CarpoolearClientError,
  fetchCarpoolearReputationSnapshotByEmail,
  type NormalizedExternalRating,
} from '@car/integrations';
import type {
  ExternalReputationBanner,
  ExternalReputationImportStatus,
  ExternalReputationProvider,
  ExternalReputationImportSummary,
} from '@car/shared';

import { db } from '../../lib/db';
import { env } from '../../config/env';
import { externalReputationImports, externalUserReviews, users } from '../../db/schema';

const PROVIDER_LABELS: Record<ExternalReputationProvider, string> = {
  carpoolear: 'Carpoolear',
  blablacar: 'BlaBlaCar',
};

const NAME_MATCH_MIN_SCORE = 0.85;

type ExistingImportRow = {
  provider: ExternalReputationProvider;
  externalUserId: string;
  externalDisplayName: string | null;
  status: ExternalReputationImportStatus;
  nameMatchScore: number | null;
  tripsCount: number;
  ratingsCount: number;
  commentsCount: number;
  importedAt: Date | null;
};

export class ExternalReputationImportError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code:
      | 'EXTERNAL_REPUTATION_DISABLED'
      | 'EXTERNAL_REPUTATION_UNSUPPORTED_PROVIDER'
      | 'EXTERNAL_REPUTATION_USER_NOT_FOUND'
      | 'EXTERNAL_REPUTATION_KYC_REQUIRED'
      | 'EXTERNAL_REPUTATION_NAME_MISMATCH'
      | 'EXTERNAL_REPUTATION_ALREADY_LINKED'
      | 'EXTERNAL_REPUTATION_PROVIDER_ERROR',
    message: string,
  ) {
    super(message);
    this.name = 'ExternalReputationImportError';
  }
}

function normalizeName(value: string): string[] {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

export function getNameMatchScore(verifiedName: string, externalName: string): number {
  const verifiedTokens = new Set(normalizeName(verifiedName));
  const externalTokens = new Set(normalizeName(externalName));

  if (verifiedTokens.size === 0 || externalTokens.size === 0) {
    return 0;
  }

  const matches = Array.from(verifiedTokens).filter((token) => externalTokens.has(token)).length;
  const minimumSize = Math.min(verifiedTokens.size, externalTokens.size);

  return matches / minimumSize;
}

function isIdentityComplete(input: {
  verificationStatus: string;
  verificationLevel: string;
}): boolean {
  return (
    input.verificationStatus === 'dni_verified' ||
    input.verificationLevel === 'identity_verified' ||
    input.verificationLevel === 'driver_license_verified'
  );
}

function toSummary(row: ExistingImportRow): ExternalReputationImportSummary {
  return {
    provider: row.provider,
    providerLabel: PROVIDER_LABELS[row.provider],
    status: row.status,
    externalUserId: row.externalUserId,
    externalDisplayName: row.externalDisplayName,
    tripsCount: row.tripsCount,
    ratingsCount: row.ratingsCount,
    commentsCount: row.commentsCount,
    importedAt: row.importedAt?.toISOString() ?? null,
    nameMatchScore: row.nameMatchScore,
  };
}

function hasDatabaseErrorCode(error: unknown, code: string, constraintName?: string): boolean {
  let current: unknown = error;

  while (typeof current === 'object' && current !== null) {
    const candidate = current as {
      code?: unknown;
      constraint?: unknown;
      constraint_name?: unknown;
      cause?: unknown;
    };
    const matchesCode = candidate.code === code;
    const matchesConstraint =
      !constraintName ||
      candidate.constraint === constraintName ||
      candidate.constraint_name === constraintName;

    if (matchesCode && matchesConstraint) {
      return true;
    }

    current = candidate.cause;
  }

  return false;
}

function isExternalProfileUniqueConflict(error: unknown): boolean {
  return hasDatabaseErrorCode(
    error,
    '23505',
    'external_reputation_imports_provider_external_user_unique',
  );
}

function createAlreadyLinkedError(): ExternalReputationImportError {
  return new ExternalReputationImportError(
    409,
    'EXTERNAL_REPUTATION_ALREADY_LINKED',
    'This external reputation profile is already linked to another account',
  );
}

async function ensureExternalProfileAvailable(input: {
  provider: ExternalReputationProvider;
  externalUserId: string;
  userId: string;
}): Promise<void> {
  const rows = await db
    .select({ id: externalReputationImports.id })
    .from(externalReputationImports)
    .where(
      and(
        eq(externalReputationImports.provider, input.provider),
        eq(externalReputationImports.externalUserId, input.externalUserId),
        ne(externalReputationImports.userId, input.userId),
      ),
    )
    .limit(1);

  if (rows.length > 0) {
    throw createAlreadyLinkedError();
  }
}

export async function getExternalReputationImportSummary(
  userId: string,
  provider: ExternalReputationProvider,
): Promise<ExternalReputationImportSummary | null> {
  const rows = await db
    .select({
      provider: externalReputationImports.provider,
      externalUserId: externalReputationImports.externalUserId,
      externalDisplayName: externalReputationImports.externalDisplayName,
      status: externalReputationImports.status,
      nameMatchScore: externalReputationImports.nameMatchScore,
      tripsCount: externalReputationImports.tripsCount,
      ratingsCount: externalReputationImports.ratingsCount,
      commentsCount: externalReputationImports.commentsCount,
      importedAt: externalReputationImports.importedAt,
    })
    .from(externalReputationImports)
    .where(
      and(
        eq(externalReputationImports.userId, userId),
        eq(externalReputationImports.provider, provider),
      ),
    )
    .orderBy(desc(externalReputationImports.updatedAt))
    .limit(1);

  const row = rows[0] as ExistingImportRow | undefined;
  return row ? toSummary(row) : null;
}

export async function buildExternalReputationBanner(input: {
  userId: string;
  enabled: boolean;
  canCreateTrips: boolean;
}): Promise<ExternalReputationBanner | null> {
  if (!input.enabled || !input.canCreateTrips) {
    return null;
  }

  const summary = await getExternalReputationImportSummary(input.userId, 'carpoolear');

  if (summary?.status === 'imported') {
    return null;
  }

  return {
    provider: 'carpoolear',
    providerLabel: PROVIDER_LABELS.carpoolear,
    logoKey: 'carpoolear',
    status: summary?.status ?? 'not_started',
    summary,
  };
}

function parseExternalCreatedAt(value: string | null): Date | null {
  if (!value) {
    return null;
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

async function replaceExternalReviews(input: {
  executor: Pick<typeof db, 'delete' | 'insert'>;
  userId: string;
  provider: ExternalReputationProvider;
  ratings: NormalizedExternalRating[];
}): Promise<void> {
  await input.executor
    .delete(externalUserReviews)
    .where(
      and(
        eq(externalUserReviews.userId, input.userId),
        eq(externalUserReviews.provider, input.provider),
      ),
    );

  if (input.ratings.length === 0) {
    return;
  }

  await input.executor.insert(externalUserReviews).values(
    input.ratings.map((rating) => ({
      userId: input.userId,
      provider: input.provider,
      externalReviewId: rating.externalReviewId,
      externalAuthorId: rating.externalAuthorId,
      externalAuthorName: rating.externalAuthorName,
      subjectRole: 'driver' as const,
      score: rating.score,
      comment: rating.comment,
      externalTripId: rating.externalTripId,
      externalCreatedAt: parseExternalCreatedAt(rating.externalCreatedAt),
      updatedAt: new Date(),
    })),
  );
}

async function markImportFailure(input: {
  userId: string;
  provider: ExternalReputationProvider;
  externalUserId: string;
  externalDisplayName?: string | null;
  status: ExternalReputationImportStatus;
  nameMatchScore?: number | null;
  errorCode: string;
  errorMessage: string;
}): Promise<void> {
  try {
    await db
      .insert(externalReputationImports)
      .values({
        userId: input.userId,
        provider: input.provider,
        externalUserId: input.externalUserId,
        externalDisplayName: input.externalDisplayName ?? null,
        status: input.status,
        nameMatchScore: input.nameMatchScore ?? null,
        errorCode: input.errorCode,
        errorMessage: input.errorMessage,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [externalReputationImports.userId, externalReputationImports.provider],
        set: {
          externalUserId: input.externalUserId,
          externalDisplayName: input.externalDisplayName ?? null,
          status: input.status,
          nameMatchScore: input.nameMatchScore ?? null,
          errorCode: input.errorCode,
          errorMessage: input.errorMessage,
          updatedAt: new Date(),
        },
      });
  } catch (error) {
    if (isExternalProfileUniqueConflict(error)) {
      throw createAlreadyLinkedError();
    }

    throw error;
  }
}

export async function importExternalReputation(input: {
  userId: string;
  provider: ExternalReputationProvider;
  externalEmail: string;
  enabled: boolean;
}): Promise<ExternalReputationImportSummary> {
  if (!input.enabled) {
    throw new ExternalReputationImportError(
      403,
      'EXTERNAL_REPUTATION_DISABLED',
      'External reputation imports are disabled',
    );
  }

  if (input.provider !== 'carpoolear') {
    throw new ExternalReputationImportError(
      400,
      'EXTERNAL_REPUTATION_UNSUPPORTED_PROVIDER',
      'Provider is not supported yet',
    );
  }

  const userRows = await db
    .select({
      id: users.id,
      fullName: users.fullName,
      verificationStatus: users.verificationStatus,
      verificationLevel: users.verificationLevel,
    })
    .from(users)
    .where(eq(users.id, input.userId))
    .limit(1);
  const user = userRows[0];

  if (!user) {
    throw new ExternalReputationImportError(
      404,
      'EXTERNAL_REPUTATION_USER_NOT_FOUND',
      'User not found',
    );
  }

  if (!isIdentityComplete(user)) {
    throw new ExternalReputationImportError(
      409,
      'EXTERNAL_REPUTATION_KYC_REQUIRED',
      'Complete KYC before importing external reviews',
    );
  }

  let snapshot: Awaited<ReturnType<typeof fetchCarpoolearReputationSnapshotByEmail>>;

  try {
    snapshot = await fetchCarpoolearReputationSnapshotByEmail(input.externalEmail, {
      baseUrl: env.CARPOOLEAR_API_BASE_URL,
      accessToken: env.CARPOOLEAR_API_TOKEN,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not fetch Carpoolear data';
    const isUserNotFound =
      error instanceof CarpoolearClientError && error.code === 'CARPOOLEAR_USER_NOT_FOUND';
    await markImportFailure({
      userId: input.userId,
      provider: input.provider,
      externalUserId: input.externalEmail,
      status: 'provider_error',
      errorCode: isUserNotFound ? 'provider_user_not_found' : 'provider_fetch_failed',
      errorMessage: message,
    });

    if (isUserNotFound) {
      throw new ExternalReputationImportError(404, 'EXTERNAL_REPUTATION_USER_NOT_FOUND', message);
    }

    throw new ExternalReputationImportError(502, 'EXTERNAL_REPUTATION_PROVIDER_ERROR', message);
  }

  const nameMatchScore = getNameMatchScore(user.fullName, snapshot.displayName);

  await ensureExternalProfileAvailable({
    userId: input.userId,
    provider: input.provider,
    externalUserId: snapshot.externalUserId,
  });

  if (nameMatchScore < NAME_MATCH_MIN_SCORE) {
    await markImportFailure({
      userId: input.userId,
      provider: input.provider,
      externalUserId: snapshot.externalUserId,
      externalDisplayName: snapshot.displayName,
      status: 'name_mismatch',
      nameMatchScore,
      errorCode: 'name_mismatch',
      errorMessage: 'Carpoolear profile name does not match the verified KYC name',
    });
    throw new ExternalReputationImportError(
      409,
      'EXTERNAL_REPUTATION_NAME_MISMATCH',
      'Carpoolear profile name does not match your verified name',
    );
  }

  const now = new Date();
  const commentsCount = snapshot.ratings.filter((rating) => rating.comment).length;

  const summary = await db
    .transaction(async (tx) => {
      await tx
        .insert(externalReputationImports)
        .values({
          userId: input.userId,
          provider: input.provider,
          externalUserId: snapshot.externalUserId,
          externalDisplayName: snapshot.displayName,
          status: 'imported',
          nameMatchScore,
          tripsCount: snapshot.tripsCount,
          ratingsCount: snapshot.ratings.length,
          commentsCount,
          errorCode: null,
          errorMessage: null,
          importedAt: now,
          updatedAt: now,
          metadata: {
            positiveRatings: snapshot.positiveRatings,
            negativeRatings: snapshot.negativeRatings,
          },
        })
        .onConflictDoUpdate({
          target: [externalReputationImports.userId, externalReputationImports.provider],
          set: {
            externalUserId: snapshot.externalUserId,
            externalDisplayName: snapshot.displayName,
            status: 'imported',
            nameMatchScore,
            tripsCount: snapshot.tripsCount,
            ratingsCount: snapshot.ratings.length,
            commentsCount,
            errorCode: null,
            errorMessage: null,
            importedAt: now,
            updatedAt: now,
            metadata: {
              positiveRatings: snapshot.positiveRatings,
              negativeRatings: snapshot.negativeRatings,
            },
          },
        });

      await replaceExternalReviews({
        executor: tx,
        userId: input.userId,
        provider: input.provider,
        ratings: snapshot.ratings,
      });

      const rows = await tx
        .select({
          provider: externalReputationImports.provider,
          externalUserId: externalReputationImports.externalUserId,
          externalDisplayName: externalReputationImports.externalDisplayName,
          status: externalReputationImports.status,
          nameMatchScore: externalReputationImports.nameMatchScore,
          tripsCount: externalReputationImports.tripsCount,
          ratingsCount: externalReputationImports.ratingsCount,
          commentsCount: externalReputationImports.commentsCount,
          importedAt: externalReputationImports.importedAt,
        })
        .from(externalReputationImports)
        .where(
          and(
            eq(externalReputationImports.userId, input.userId),
            eq(externalReputationImports.provider, input.provider),
          ),
        )
        .limit(1);

      const row = rows[0] as ExistingImportRow | undefined;
      return row ? toSummary(row) : null;
    })
    .catch((error) => {
      if (isExternalProfileUniqueConflict(error)) {
        throw createAlreadyLinkedError();
      }

      throw error;
    });

  if (!summary) {
    throw new ExternalReputationImportError(
      500,
      'EXTERNAL_REPUTATION_PROVIDER_ERROR',
      'Import completed but summary could not be loaded',
    );
  }

  return summary;
}

export async function getExternalDriverTripCount(userId: string): Promise<number> {
  const rows = await db
    .select({
      tripsCount: sql<number>`COALESCE(SUM(${externalReputationImports.tripsCount}), 0)::int`,
    })
    .from(externalReputationImports)
    .where(
      and(
        eq(externalReputationImports.userId, userId),
        eq(externalReputationImports.status, 'imported'),
      ),
    );

  return Number(rows[0]?.tripsCount ?? 0);
}
