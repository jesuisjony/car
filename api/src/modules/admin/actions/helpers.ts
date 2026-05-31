import { ValidationError, type CurrentAdmin, type RecordJSON } from 'adminjs';
import { and, eq, ne, sql } from 'drizzle-orm';

import { tripReviews, userRatingStats, users } from '../../../db/schema';
import { db } from '../../../lib/db';

export function ensureRecord(context: { record?: { id(): string } }) {
  if (!context.record) {
    throw new ValidationError({ baseError: { message: 'Record not found' } });
  }

  return context.record;
}

export function successNotice(message: string) {
  return { message, type: 'success' as const };
}

export function infoNotice(message: string) {
  return { message, type: 'info' as const };
}

export async function reloadRecord(
  context: {
    resource: {
      findOne: (id: string) => Promise<{ toJSON: (admin?: CurrentAdmin) => RecordJSON } | null>;
    };
    currentAdmin?: CurrentAdmin;
  },
  recordId: string,
): Promise<RecordJSON> {
  const record = await context.resource.findOne(recordId);

  if (!record) {
    throw new ValidationError({ baseError: { message: 'Record not found after update' } });
  }

  return record.toJSON(context.currentAdmin);
}

export function getStringParam(params: Record<string, unknown>, key: string): string | undefined {
  const value = params[key];
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

export async function refreshUserRatingStats(
  userId: string,
  role: 'driver' | 'passenger',
): Promise<void> {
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

export async function syncUserVerificationState(
  userId: string,
  level: 'identity_verified' | 'driver_license_verified',
) {
  await db
    .update(users)
    .set({
      verificationLevel: level,
      verificationStatus: 'dni_verified',
      driverLicenseVerifiedAt: level === 'driver_license_verified' ? new Date() : undefined,
      updatedAt: new Date(),
    })
    .where(eq(users.id, userId));
}
