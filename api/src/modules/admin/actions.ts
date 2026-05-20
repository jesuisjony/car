import {
  ValidationError,
  type Action,
  type CurrentAdmin,
  type RecordActionResponse,
} from 'adminjs';
import { and, eq, inArray, ne, sql } from 'drizzle-orm';

import {
  adminNotes,
  driverDocuments,
  sessions,
  tripReviews,
  userRatingStats,
  users,
  userVerifications,
  waitlistContacts,
} from '../../db/schema';
import { db } from '../../lib/db';
import { decryptMessageForAdmin, exportBookingChatForLegal } from '../chat/service';
import { releaseDriverPayout } from '../payments/payment.service';

type AdminRole = 'superadmin' | 'admin' | 'moderator';

const managerRoles: AdminRole[] = ['superadmin', 'admin'];
const allAdminRoles: AdminRole[] = ['superadmin', 'admin', 'moderator'];

function hasAnyRole(currentAdmin: CurrentAdmin | undefined, roles: AdminRole[]): boolean {
  const currentRoles = Array.isArray(currentAdmin?.roles) ? currentAdmin.roles : [];
  return roles.some((role) => currentRoles.includes(role));
}

function ensureRecord(context: { record?: { id(): string } }) {
  if (!context.record) {
    throw new ValidationError({ baseError: { message: 'Record not found' } });
  }

  return context.record;
}

function successNotice(message: string) {
  return { message, type: 'success' as const };
}

function infoNotice(message: string) {
  return { message, type: 'info' as const };
}

async function reloadRecord(
  context: {
    resource: {
      findOne: (
        id: string,
      ) => Promise<{ toJSON: (admin?: CurrentAdmin) => Record<string, unknown> } | null>;
    };
    currentAdmin?: CurrentAdmin;
  },
  recordId: string,
) {
  const record = await context.resource.findOne(recordId);

  if (!record) {
    throw new ValidationError({ baseError: { message: 'Record not found after update' } });
  }

  return record.toJSON(context.currentAdmin);
}

function getStringParam(params: Record<string, unknown>, key: string): string | undefined {
  const value = params[key];
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

async function refreshUserRatingStats(userId: string, role: 'driver' | 'passenger'): Promise<void> {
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

async function syncUserVerificationState(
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

export const revokeUserSessionsAction: Action<RecordActionResponse> = {
  actionType: 'record',
  component: false,
  guard: 'Revoke all active sessions for this user?',
  icon: 'Trash2',
  isAccessible: ({ currentAdmin }) => hasAnyRole(currentAdmin, managerRoles),
  handler: async (_request, _response, context) => {
    const record = ensureRecord(context);
    const userId = record.id();

    await db.delete(sessions).where(eq(sessions.userId, userId));

    return {
      notice: successNotice('All user sessions were revoked'),
      record: await reloadRecord(context, userId),
    };
  },
};

export const verifyIdentityAction: Action<RecordActionResponse> = {
  actionType: 'record',
  component: false,
  guard: 'Mark this user identity as verified?',
  icon: 'BadgeCheck',
  isAccessible: ({ currentAdmin }) => hasAnyRole(currentAdmin, managerRoles),
  handler: async (_request, _response, context) => {
    const record = ensureRecord(context);
    const userId = record.id();

    await syncUserVerificationState(userId, 'identity_verified');

    await db
      .update(userVerifications)
      .set({
        status: 'approved',
        achievedLevel: 'identity_verified',
        reviewedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(userVerifications.userId, userId),
          eq(userVerifications.purpose, 'onboarding_identity'),
          inArray(userVerifications.status, ['pending', 'requires_review']),
        ),
      );

    return {
      notice: successNotice('User identity marked as verified'),
      record: await reloadRecord(context, userId),
    };
  },
};

export const verifyDriverAction: Action<RecordActionResponse> = {
  actionType: 'record',
  component: false,
  guard: 'Mark this user driver verification as approved?',
  icon: 'Car',
  isAccessible: ({ currentAdmin }) => hasAnyRole(currentAdmin, managerRoles),
  handler: async (_request, _response, context) => {
    const record = ensureRecord(context);
    const userId = record.id();

    await syncUserVerificationState(userId, 'driver_license_verified');

    await db
      .update(userVerifications)
      .set({
        status: 'approved',
        achievedLevel: 'driver_license_verified',
        reviewedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(userVerifications.userId, userId),
          inArray(userVerifications.purpose, ['onboarding_driver_license', 'driver_upgrade']),
          inArray(userVerifications.status, ['pending', 'requires_review']),
        ),
      );

    return {
      notice: successNotice('User driver verification marked as approved'),
      record: await reloadRecord(context, userId),
    };
  },
};

export const markUserInReviewAction: Action<RecordActionResponse> = {
  actionType: 'record',
  component: false,
  guard: 'Mark this user as under review?',
  icon: 'AlertCircle',
  isAccessible: ({ currentAdmin }) => hasAnyRole(currentAdmin, managerRoles),
  handler: async (_request, _response, context) => {
    const record = ensureRecord(context);
    const userId = record.id();

    await db
      .update(users)
      .set({ verificationStatus: 'in_review', updatedAt: new Date() })
      .where(eq(users.id, userId));

    return {
      notice: infoNotice('User marked as in review'),
      record: await reloadRecord(context, userId),
    };
  },
};

export const markWaitlistMessagedAction: Action<RecordActionResponse> = {
  actionType: 'record',
  component: false,
  guard: 'Mark first waitlist message as sent?',
  icon: 'Send',
  isAccessible: ({ currentAdmin }) => hasAnyRole(currentAdmin, managerRoles),
  handler: async (_request, _response, context) => {
    const record = ensureRecord(context);
    const contactId = record.id();

    await db
      .update(waitlistContacts)
      .set({
        firstMessageSent: true,
        status: 'contacted',
        updatedAt: new Date(),
      })
      .where(eq(waitlistContacts.id, contactId));

    return {
      notice: successNotice('Waitlist contact marked as messaged'),
      record: await reloadRecord(context, contactId),
    };
  },
};

export const archiveWaitlistContactAction: Action<RecordActionResponse> = {
  actionType: 'record',
  component: false,
  guard: 'Archive this waitlist contact?',
  icon: 'Archive',
  isAccessible: ({ currentAdmin }) => hasAnyRole(currentAdmin, managerRoles),
  handler: async (_request, _response, context) => {
    const record = ensureRecord(context);
    const contactId = record.id();

    await db
      .update(waitlistContacts)
      .set({ status: 'archived', updatedAt: new Date() })
      .where(eq(waitlistContacts.id, contactId));

    return {
      notice: successNotice('Waitlist contact archived'),
      record: await reloadRecord(context, contactId),
    };
  },
};

export const approveUserVerificationAction: Action<RecordActionResponse> = {
  actionType: 'record',
  component: false,
  guard: 'Approve this verification record?',
  icon: 'BadgeCheck',
  isAccessible: ({ currentAdmin }) => hasAnyRole(currentAdmin, managerRoles),
  handler: async (_request, _response, context) => {
    const record = ensureRecord(context);
    const verificationId = record.id();
    const params = context.record?.params ?? {};
    const userId = getStringParam(params, 'user_id');
    const targetLevel =
      params.target_level === 'driver_license_verified'
        ? 'driver_license_verified'
        : 'identity_verified';

    await db
      .update(userVerifications)
      .set({
        status: 'approved',
        achievedLevel: targetLevel,
        reviewedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(userVerifications.id, verificationId));

    if (userId) {
      await syncUserVerificationState(userId, targetLevel);
    }

    return {
      notice: successNotice('Verification approved'),
      record: await reloadRecord(context, verificationId),
    };
  },
};

export const rejectUserVerificationAction: Action<RecordActionResponse> = {
  actionType: 'record',
  component: false,
  guard: 'Reject this verification record?',
  icon: 'XCircle',
  isAccessible: ({ currentAdmin }) => hasAnyRole(currentAdmin, managerRoles),
  handler: async (_request, _response, context) => {
    const record = ensureRecord(context);
    const verificationId = record.id();
    const params = context.record?.params ?? {};
    const userId = getStringParam(params, 'user_id');

    await db
      .update(userVerifications)
      .set({
        status: 'rejected',
        reviewedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(userVerifications.id, verificationId));

    if (userId) {
      await db
        .update(users)
        .set({ verificationStatus: 'rejected', updatedAt: new Date() })
        .where(eq(users.id, userId));
    }

    return {
      notice: successNotice('Verification rejected'),
      record: await reloadRecord(context, verificationId),
    };
  },
};

export const approveDriverDocumentAction: Action<RecordActionResponse> = {
  actionType: 'record',
  component: false,
  guard: 'Approve this driver document?',
  icon: 'BadgeCheck',
  isAccessible: ({ currentAdmin }) => hasAnyRole(currentAdmin, managerRoles),
  handler: async (_request, _response, context) => {
    const record = ensureRecord(context);
    const documentId = record.id();
    const params = context.record?.params ?? {};
    const userId = getStringParam(params, 'user_id');

    await db
      .update(driverDocuments)
      .set({ status: 'approved', reviewedAt: new Date(), updatedAt: new Date() })
      .where(eq(driverDocuments.id, documentId));

    if (userId) {
      await syncUserVerificationState(userId, 'driver_license_verified');
    }

    return {
      notice: successNotice('Driver document approved'),
      record: await reloadRecord(context, documentId),
    };
  },
};

export const rejectDriverDocumentAction: Action<RecordActionResponse> = {
  actionType: 'record',
  component: false,
  guard: 'Reject this driver document?',
  icon: 'XCircle',
  isAccessible: ({ currentAdmin }) => hasAnyRole(currentAdmin, managerRoles),
  handler: async (_request, _response, context) => {
    const record = ensureRecord(context);
    const documentId = record.id();

    await db
      .update(driverDocuments)
      .set({ status: 'rejected', reviewedAt: new Date(), updatedAt: new Date() })
      .where(eq(driverDocuments.id, documentId));

    return {
      notice: successNotice('Driver document rejected'),
      record: await reloadRecord(context, documentId),
    };
  },
};

export const releasePayoutAction: Action<RecordActionResponse> = {
  actionType: 'record',
  component: false,
  guard: 'Release this payout from hold?',
  icon: 'Wallet',
  isAccessible: ({ currentAdmin }) => hasAnyRole(currentAdmin, managerRoles),
  handler: async (_request, _response, context) => {
    const record = ensureRecord(context);
    const payoutId = record.id();
    const actorUserId = typeof context.currentAdmin?.id === 'string' ? context.currentAdmin.id : '';

    await releaseDriverPayout(actorUserId, payoutId);

    return {
      notice: successNotice('Payout released'),
      record: await reloadRecord(context, payoutId),
    };
  },
};

export const hideTripReviewAction: Action<RecordActionResponse> = {
  actionType: 'record',
  component: false,
  guard: 'Hide this review from public aggregates?',
  icon: 'EyeOff',
  isAccessible: ({ currentAdmin }) => hasAnyRole(currentAdmin, managerRoles),
  handler: async (_request, _response, context) => {
    const record = ensureRecord(context);
    const reviewId = record.id();
    const params = context.record?.params ?? {};
    const userId = getStringParam(params, 'subject_user_id');
    const subjectRole = params.subject_role === 'driver' ? 'driver' : 'passenger';

    await db
      .update(tripReviews)
      .set({
        visibilityStatus: 'hidden',
        moderationStatus: 'under_review',
        excludedFromAggregates: true,
        reportedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(tripReviews.id, reviewId));

    if (userId) {
      await refreshUserRatingStats(userId, subjectRole);
    }

    return {
      notice: successNotice('Review hidden from public aggregates'),
      record: await reloadRecord(context, reviewId),
    };
  },
};

export const restoreTripReviewAction: Action<RecordActionResponse> = {
  actionType: 'record',
  component: false,
  guard: 'Restore this review to public aggregates?',
  icon: 'Eye',
  isAccessible: ({ currentAdmin }) => hasAnyRole(currentAdmin, managerRoles),
  handler: async (_request, _response, context) => {
    const record = ensureRecord(context);
    const reviewId = record.id();
    const params = context.record?.params ?? {};
    const userId = getStringParam(params, 'subject_user_id');
    const subjectRole = params.subject_role === 'driver' ? 'driver' : 'passenger';

    await db
      .update(tripReviews)
      .set({
        visibilityStatus: 'public',
        moderationStatus: 'clean',
        excludedFromAggregates: false,
        updatedAt: new Date(),
      })
      .where(eq(tripReviews.id, reviewId));

    if (userId) {
      await refreshUserRatingStats(userId, subjectRole);
    }

    return {
      notice: successNotice('Review restored to public aggregates'),
      record: await reloadRecord(context, reviewId),
    };
  },
};

export const decryptChatMessageAction: Action<RecordActionResponse> = {
  actionType: 'record',
  component: false,
  guard: 'Decrypt this message for moderation review?',
  icon: 'Unlock',
  isAccessible: ({ currentAdmin }) => hasAnyRole(currentAdmin, managerRoles),
  handler: async (_request, _response, context) => {
    const record = ensureRecord(context);
    const messageId = record.id();
    const actorUserId = typeof context.currentAdmin?.id === 'string' ? context.currentAdmin.id : '';
    const message = await decryptMessageForAdmin({
      actorUserId,
      messageId,
      reason: 'AdminJS moderation review',
    });

    const preview = (message.text ?? '[attachment-only]').slice(0, 180);

    return {
      notice: infoNotice(`Decrypted preview: ${preview}`),
      record: await reloadRecord(context, messageId),
    };
  },
};

export const exportChatThreadAction: Action<RecordActionResponse> = {
  actionType: 'record',
  component: false,
  guard: 'Export this booking chat for legal review?',
  icon: 'Download',
  isAccessible: ({ currentAdmin }) => hasAnyRole(currentAdmin, managerRoles),
  handler: async (_request, _response, context) => {
    const record = ensureRecord(context);
    const bookingId = getStringParam(context.record?.params ?? {}, 'booking_id');
    const actorUserId = typeof context.currentAdmin?.id === 'string' ? context.currentAdmin.id : '';

    if (!bookingId) {
      throw new ValidationError({ baseError: { message: 'Booking id missing on chat thread' } });
    }

    const exported = await exportBookingChatForLegal({
      actorUserId,
      bookingId,
      reason: 'AdminJS legal export',
    });

    return {
      notice: successNotice(
        `Export generated with ${exported.messages.length} messages and ${exported.attachments.length} attachments`,
      ),
      record: await reloadRecord(context, record.id()),
    };
  },
};

export const createAdminNoteAction: Action<RecordActionResponse> = {
  actionType: 'record',
  component: false,
  guard: 'Create a default internal note for this user?',
  icon: 'Edit',
  isAccessible: ({ currentAdmin }) => hasAnyRole(currentAdmin, allAdminRoles),
  handler: async (_request, _response, context) => {
    const record = ensureRecord(context);
    const userId = record.id();
    const actorUserId =
      typeof context.currentAdmin?.id === 'string' ? context.currentAdmin.id : null;

    await db.insert(adminNotes).values({
      userId,
      authorUserId: actorUserId,
      resourceType: 'users',
      resourceId: userId,
      note: 'Admin note created from AdminJS quick action. Edit this entry with more context.',
      updatedAt: new Date(),
    });

    return {
      notice: successNotice('A default internal note was created for this user'),
      record: await reloadRecord(context, userId),
    };
  },
};
