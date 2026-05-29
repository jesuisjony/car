import { and, desc, eq, inArray, ne, sql } from 'drizzle-orm';

import type {
  SubmitTripReviewInput,
  TripParticipantRole,
  TripReview,
  TripReviewEligibility,
  UserRatingSummary,
} from '@car/shared';

import { db } from '../../lib/db';
import {
  externalReputationImports,
  externalUserReviews,
  tripParticipants,
  tripReviews,
  userRatingStats,
  users,
} from '../../db/schema';

const TRIP_REVIEW_EDIT_WINDOW_HOURS = 72;

type ParticipantRow = {
  userId: string;
  role: TripParticipantRole;
  status: string;
};

type TripReviewRow = {
  id: string;
  tripId: string;
  authorUserId: string;
  subjectUserId: string;
  authorRole: TripParticipantRole;
  subjectRole: TripParticipantRole;
  score: number;
  comment: string | null;
  isEdited: boolean;
  editableUntil: Date;
  visibilityStatus: 'public' | 'hidden';
  moderationStatus: 'clean' | 'reported' | 'under_review' | 'removed';
  excludedFromAggregates: boolean;
  createdAt: Date;
  updatedAt: Date;
};

type EligibilityRow = {
  subjectUserId: string;
  subjectRole: TripParticipantRole;
  reviewId: string | null;
  editableUntil: Date | null;
};

type RatingStatsRow = {
  role: TripParticipantRole;
  averageScore: number;
  ratingsCount: number;
  commentsCount: number;
};

export type UserReviewPreview = {
  id: string;
  authorUserId: string;
  authorName: string;
  authorInitials: string;
  authorRole: TripParticipantRole;
  subjectRole: TripParticipantRole;
  score: number;
  comment: string | null;
  createdAt: string;
  source: 'internal' | 'external';
  sourceLabel: string | null;
};

export class TripReviewsServiceError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code:
      | 'TRIP_REVIEW_UNAUTHORIZED'
      | 'TRIP_REVIEW_FORBIDDEN'
      | 'TRIP_REVIEW_INVALID_STATE'
      | 'TRIP_REVIEW_EDIT_WINDOW_CLOSED',
    message: string,
  ) {
    super(message);
    this.name = 'TripReviewsServiceError';
  }
}

export function normalizeReviewComment(comment: string | undefined): string | null {
  if (!comment) {
    return null;
  }

  const trimmed = comment.trim();
  return trimmed.length === 0 ? null : trimmed;
}

export function getReviewEditableUntil(now: Date): Date {
  const editableUntil = new Date(now);
  editableUntil.setHours(editableUntil.getHours() + TRIP_REVIEW_EDIT_WINDOW_HOURS);
  return editableUntil;
}

export function canEditReview(editableUntil: Date, now: Date): boolean {
  return now.getTime() <= editableUntil.getTime();
}

function toTripReview(row: TripReviewRow): TripReview {
  return {
    id: row.id,
    tripId: row.tripId,
    authorUserId: row.authorUserId,
    subjectUserId: row.subjectUserId,
    authorRole: row.authorRole,
    subjectRole: row.subjectRole,
    score: row.score,
    comment: row.comment,
    isEdited: row.isEdited,
    editableUntil: row.editableUntil.toISOString(),
    visibilityStatus: row.visibilityStatus,
    moderationStatus: row.moderationStatus,
    excludedFromAggregates: row.excludedFromAggregates,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

async function requireCompletedParticipant(
  tripId: string,
  userId: string,
): Promise<ParticipantRow> {
  const rows = await db
    .select({
      userId: tripParticipants.userId,
      role: tripParticipants.role,
      status: tripParticipants.status,
    })
    .from(tripParticipants)
    .where(
      and(
        eq(tripParticipants.tripId, tripId),
        eq(tripParticipants.userId, userId),
        eq(tripParticipants.status, 'completed'),
      ),
    )
    .limit(1);

  const participant = rows[0];

  if (!participant) {
    throw new TripReviewsServiceError(
      403,
      'TRIP_REVIEW_FORBIDDEN',
      'Only completed trip participants can submit reviews',
    );
  }

  return participant;
}

async function refreshUserRatingStats(userId: string, role: TripParticipantRole): Promise<void> {
  const aggregateRows = await db
    .select({
      averageScore: sql<number>`COALESCE(AVG(${tripReviews.score})::float8, 0)`,
      ratingsCount: sql<number>`COUNT(*)::int`,
      commentsCount: sql<number>`COUNT(*) FILTER (
        WHERE ${tripReviews.comment} IS NOT NULL AND length(trim(${tripReviews.comment})) > 0
      )::int`,
    })
    .from(tripReviews)
    .where(
      and(
        eq(tripReviews.subjectUserId, userId),
        eq(tripReviews.subjectRole, role),
        eq(tripReviews.visibilityStatus, 'public'),
        eq(tripReviews.excludedFromAggregates, false),
        ne(tripReviews.moderationStatus, 'removed'),
      ),
    );

  const aggregate = aggregateRows[0] ?? {
    averageScore: 0,
    ratingsCount: 0,
    commentsCount: 0,
  };

  await db
    .insert(userRatingStats)
    .values({
      userId,
      receivedRole: role,
      averageScore: Number(aggregate.averageScore),
      ratingsCount: Number(aggregate.ratingsCount),
      commentsCount: Number(aggregate.commentsCount),
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [userRatingStats.userId, userRatingStats.receivedRole],
      set: {
        averageScore: Number(aggregate.averageScore),
        ratingsCount: Number(aggregate.ratingsCount),
        commentsCount: Number(aggregate.commentsCount),
        updatedAt: new Date(),
      },
    });
}

export async function getTripReviewEligibility(
  tripId: string,
  actorUserId: string,
): Promise<TripReviewEligibility> {
  await requireCompletedParticipant(tripId, actorUserId);

  const rows = await db
    .select({
      subjectUserId: tripParticipants.userId,
      subjectRole: tripParticipants.role,
      reviewId: tripReviews.id,
      editableUntil: tripReviews.editableUntil,
    })
    .from(tripParticipants)
    .leftJoin(
      tripReviews,
      and(
        eq(tripReviews.tripId, tripId),
        eq(tripReviews.authorUserId, actorUserId),
        eq(tripReviews.subjectUserId, tripParticipants.userId),
      ),
    )
    .where(
      and(
        eq(tripParticipants.tripId, tripId),
        eq(tripParticipants.status, 'completed'),
        ne(tripParticipants.userId, actorUserId),
      ),
    );

  const targets = rows.map((row: EligibilityRow) => ({
    subjectUserId: row.subjectUserId,
    subjectRole: row.subjectRole,
    alreadyReviewed: Boolean(row.reviewId),
    reviewId: row.reviewId,
    editableUntil: row.editableUntil ? row.editableUntil.toISOString() : null,
  }));

  return {
    canSubmitReview: targets.length > 0,
    targets,
  };
}

export async function submitTripReview(
  tripId: string,
  actorUserId: string,
  input: SubmitTripReviewInput,
): Promise<TripReview> {
  if (actorUserId === input.subjectUserId) {
    throw new TripReviewsServiceError(
      400,
      'TRIP_REVIEW_INVALID_STATE',
      'Users cannot submit reviews about themselves',
    );
  }

  const [authorParticipant, subjectParticipant] = await Promise.all([
    requireCompletedParticipant(tripId, actorUserId),
    requireCompletedParticipant(tripId, input.subjectUserId),
  ]);

  const now = new Date();
  const comment = normalizeReviewComment(input.comment);

  const existingRows = await db
    .select({
      id: tripReviews.id,
      tripId: tripReviews.tripId,
      authorUserId: tripReviews.authorUserId,
      subjectUserId: tripReviews.subjectUserId,
      authorRole: tripReviews.authorRole,
      subjectRole: tripReviews.subjectRole,
      score: tripReviews.score,
      comment: tripReviews.comment,
      isEdited: tripReviews.isEdited,
      editableUntil: tripReviews.editableUntil,
      visibilityStatus: tripReviews.visibilityStatus,
      moderationStatus: tripReviews.moderationStatus,
      excludedFromAggregates: tripReviews.excludedFromAggregates,
      createdAt: tripReviews.createdAt,
      updatedAt: tripReviews.updatedAt,
    })
    .from(tripReviews)
    .where(
      and(
        eq(tripReviews.tripId, tripId),
        eq(tripReviews.authorUserId, actorUserId),
        eq(tripReviews.subjectUserId, input.subjectUserId),
      ),
    )
    .limit(1);

  const existing = existingRows[0] as TripReviewRow | undefined;

  let persisted: TripReviewRow;

  if (existing) {
    if (!canEditReview(existing.editableUntil, now)) {
      throw new TripReviewsServiceError(
        409,
        'TRIP_REVIEW_EDIT_WINDOW_CLOSED',
        'Review can no longer be edited',
      );
    }

    const updatedRows = await db
      .update(tripReviews)
      .set({
        score: input.score,
        comment,
        isEdited: true,
        updatedAt: now,
      })
      .where(eq(tripReviews.id, existing.id))
      .returning({
        id: tripReviews.id,
        tripId: tripReviews.tripId,
        authorUserId: tripReviews.authorUserId,
        subjectUserId: tripReviews.subjectUserId,
        authorRole: tripReviews.authorRole,
        subjectRole: tripReviews.subjectRole,
        score: tripReviews.score,
        comment: tripReviews.comment,
        isEdited: tripReviews.isEdited,
        editableUntil: tripReviews.editableUntil,
        visibilityStatus: tripReviews.visibilityStatus,
        moderationStatus: tripReviews.moderationStatus,
        excludedFromAggregates: tripReviews.excludedFromAggregates,
        createdAt: tripReviews.createdAt,
        updatedAt: tripReviews.updatedAt,
      });

    persisted = updatedRows[0] as TripReviewRow;
  } else {
    const createdRows = await db
      .insert(tripReviews)
      .values({
        tripId,
        authorUserId: actorUserId,
        subjectUserId: input.subjectUserId,
        authorRole: authorParticipant.role,
        subjectRole: subjectParticipant.role,
        score: input.score,
        comment,
        editableUntil: getReviewEditableUntil(now),
      })
      .returning({
        id: tripReviews.id,
        tripId: tripReviews.tripId,
        authorUserId: tripReviews.authorUserId,
        subjectUserId: tripReviews.subjectUserId,
        authorRole: tripReviews.authorRole,
        subjectRole: tripReviews.subjectRole,
        score: tripReviews.score,
        comment: tripReviews.comment,
        isEdited: tripReviews.isEdited,
        editableUntil: tripReviews.editableUntil,
        visibilityStatus: tripReviews.visibilityStatus,
        moderationStatus: tripReviews.moderationStatus,
        excludedFromAggregates: tripReviews.excludedFromAggregates,
        createdAt: tripReviews.createdAt,
        updatedAt: tripReviews.updatedAt,
      });

    persisted = createdRows[0] as TripReviewRow;
  }

  await refreshUserRatingStats(input.subjectUserId, subjectParticipant.role);

  return toTripReview(persisted);
}

export async function getUserRatingSummary(userId: string): Promise<UserRatingSummary> {
  const [stats, externalStats] = await Promise.all([
    db
      .select({
        role: userRatingStats.receivedRole,
        averageScore: userRatingStats.averageScore,
        ratingsCount: userRatingStats.ratingsCount,
        commentsCount: userRatingStats.commentsCount,
      })
      .from(userRatingStats)
      .where(eq(userRatingStats.userId, userId)),
    db
      .select({
        role: externalUserReviews.subjectRole,
        averageScore: sql<number>`COALESCE(AVG(${externalUserReviews.score})::float8, 0)`,
        ratingsCount: sql<number>`COUNT(*)::int`,
        commentsCount: sql<number>`COUNT(*) FILTER (
          WHERE ${externalUserReviews.comment} IS NOT NULL
          AND length(trim(${externalUserReviews.comment})) > 0
        )::int`,
      })
      .from(externalUserReviews)
      .innerJoin(
        externalReputationImports,
        and(
          eq(externalReputationImports.userId, externalUserReviews.userId),
          eq(externalReputationImports.provider, externalUserReviews.provider),
          eq(externalReputationImports.status, 'imported'),
        ),
      )
      .where(eq(externalUserReviews.userId, userId))
      .groupBy(externalUserReviews.subjectRole),
  ]);

  const mergedByRole = new Map<TripParticipantRole, RatingStatsRow>();

  for (const row of [...stats, ...externalStats] as RatingStatsRow[]) {
    const existing = mergedByRole.get(row.role);

    if (!existing) {
      mergedByRole.set(row.role, {
        role: row.role,
        averageScore: Number(row.averageScore),
        ratingsCount: Number(row.ratingsCount),
        commentsCount: Number(row.commentsCount),
      });
      continue;
    }

    const existingWeightedScore = existing.averageScore * existing.ratingsCount;
    const incomingRatingsCount = Number(row.ratingsCount);
    const ratingsCount = existing.ratingsCount + incomingRatingsCount;

    mergedByRole.set(row.role, {
      role: row.role,
      averageScore:
        ratingsCount > 0
          ? (existingWeightedScore + Number(row.averageScore) * incomingRatingsCount) / ratingsCount
          : 0,
      ratingsCount,
      commentsCount: existing.commentsCount + Number(row.commentsCount),
    });
  }

  const byRole = Array.from(mergedByRole.values());

  const totals = byRole.reduce(
    (accumulator, current) => {
      accumulator.ratingsCount += current.ratingsCount;
      accumulator.commentsCount += current.commentsCount;
      accumulator.weightedScore += current.averageScore * current.ratingsCount;
      return accumulator;
    },
    {
      ratingsCount: 0,
      commentsCount: 0,
      weightedScore: 0,
    },
  );

  return {
    userId,
    overall: {
      averageScore: totals.ratingsCount > 0 ? totals.weightedScore / totals.ratingsCount : 0,
      ratingsCount: totals.ratingsCount,
      commentsCount: totals.commentsCount,
    },
    byRole,
  };
}

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export async function getLatestUserReviews(
  userId: string,
  limit = 3,
): Promise<UserReviewPreview[]> {
  const [rows, externalRows] = await Promise.all([
    db
      .select({
        id: tripReviews.id,
        authorUserId: tripReviews.authorUserId,
        authorRole: tripReviews.authorRole,
        subjectRole: tripReviews.subjectRole,
        score: tripReviews.score,
        comment: tripReviews.comment,
        createdAt: tripReviews.createdAt,
      })
      .from(tripReviews)
      .where(
        and(
          eq(tripReviews.subjectUserId, userId),
          eq(tripReviews.visibilityStatus, 'public'),
          ne(tripReviews.moderationStatus, 'removed'),
        ),
      )
      .orderBy(desc(tripReviews.createdAt))
      .limit(limit),
    db
      .select({
        id: externalUserReviews.id,
        provider: externalUserReviews.provider,
        externalReviewId: externalUserReviews.externalReviewId,
        externalAuthorName: externalUserReviews.externalAuthorName,
        subjectRole: externalUserReviews.subjectRole,
        score: externalUserReviews.score,
        comment: externalUserReviews.comment,
        createdAt: externalUserReviews.externalCreatedAt,
        fallbackCreatedAt: externalUserReviews.createdAt,
      })
      .from(externalUserReviews)
      .innerJoin(
        externalReputationImports,
        and(
          eq(externalReputationImports.userId, externalUserReviews.userId),
          eq(externalReputationImports.provider, externalUserReviews.provider),
          eq(externalReputationImports.status, 'imported'),
        ),
      )
      .where(eq(externalUserReviews.userId, userId))
      .orderBy(desc(externalUserReviews.externalCreatedAt), desc(externalUserReviews.createdAt))
      .limit(limit),
  ]);

  const authorIds = Array.from(new Set(rows.map((row) => row.authorUserId)));
  const authorRows =
    authorIds.length > 0
      ? await db
          .select({
            id: users.id,
            fullName: users.fullName,
          })
          .from(users)
          .where(inArray(users.id, authorIds))
      : [];
  const authorsById = new Map(authorRows.map((author) => [author.id, author.fullName]));

  const internalReviews = rows.map((row) => {
    const authorName = authorsById.get(row.authorUserId) ?? 'Usuario';

    return {
      id: row.id,
      authorUserId: row.authorUserId,
      authorName,
      authorInitials: getInitials(authorName),
      authorRole: row.authorRole,
      subjectRole: row.subjectRole,
      score: row.score,
      comment: row.comment,
      createdAt: row.createdAt.toISOString(),
      source: 'internal' as const,
      sourceLabel: null,
    };
  });

  const externalReviews = externalRows.map((row) => {
    const createdAt = row.createdAt ?? row.fallbackCreatedAt;

    return {
      id: row.id,
      authorUserId: `external:${row.provider}:${row.externalReviewId}`,
      authorName: row.externalAuthorName,
      authorInitials: getInitials(row.externalAuthorName),
      authorRole: 'passenger' as const,
      subjectRole: row.subjectRole,
      score: row.score,
      comment: row.comment,
      createdAt: createdAt.toISOString(),
      source: 'external' as const,
      sourceLabel: row.provider === 'carpoolear' ? 'Carpoolear' : 'BlaBlaCar',
    };
  });

  return [...internalReviews, ...externalReviews]
    .sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt))
    .slice(0, limit);
}
