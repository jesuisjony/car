import { z } from 'zod';

export const tripParticipantRoleSchema = z.enum(['driver', 'passenger']);

export const tripParticipantStatusSchema = z.enum([
  'requested',
  'confirmed',
  'completed',
  'cancelled',
  'no_show',
]);

export const tripReviewVisibilityStatusSchema = z.enum(['public', 'hidden']);

export const tripReviewModerationStatusSchema = z.enum([
  'clean',
  'reported',
  'under_review',
  'removed',
]);

export const submitTripReviewSchema = z.object({
  subjectUserId: z.string().uuid(),
  score: z.number().int().min(1).max(5),
  comment: z.string().trim().min(3).max(1000).optional(),
});

export const tripReviewSchema = z.object({
  id: z.string().uuid(),
  tripId: z.string().uuid(),
  authorUserId: z.string().uuid(),
  subjectUserId: z.string().uuid(),
  authorRole: tripParticipantRoleSchema,
  subjectRole: tripParticipantRoleSchema,
  score: z.number().int().min(1).max(5),
  comment: z.string().nullable(),
  isEdited: z.boolean(),
  editableUntil: z.string().datetime(),
  visibilityStatus: tripReviewVisibilityStatusSchema,
  moderationStatus: tripReviewModerationStatusSchema,
  excludedFromAggregates: z.boolean(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const tripReviewEligibilityTargetSchema = z.object({
  subjectUserId: z.string().uuid(),
  subjectRole: tripParticipantRoleSchema,
  alreadyReviewed: z.boolean(),
  reviewId: z.string().uuid().nullable(),
  editableUntil: z.string().datetime().nullable(),
});

export const tripReviewEligibilitySchema = z.object({
  canSubmitReview: z.boolean(),
  targets: z.array(tripReviewEligibilityTargetSchema),
});

export const userRatingRoleSummarySchema = z.object({
  role: tripParticipantRoleSchema,
  averageScore: z.number().nonnegative(),
  ratingsCount: z.number().int().nonnegative(),
  commentsCount: z.number().int().nonnegative(),
});

export const userRatingSummarySchema = z.object({
  userId: z.string().uuid(),
  overall: z.object({
    averageScore: z.number().nonnegative(),
    ratingsCount: z.number().int().nonnegative(),
    commentsCount: z.number().int().nonnegative(),
  }),
  byRole: z.array(userRatingRoleSummarySchema),
});

export type TripParticipantRole = z.infer<typeof tripParticipantRoleSchema>;
export type TripParticipantStatus = z.infer<typeof tripParticipantStatusSchema>;
export type TripReviewVisibilityStatus = z.infer<typeof tripReviewVisibilityStatusSchema>;
export type TripReviewModerationStatus = z.infer<typeof tripReviewModerationStatusSchema>;
export type SubmitTripReviewInput = z.infer<typeof submitTripReviewSchema>;
export type TripReview = z.infer<typeof tripReviewSchema>;
export type TripReviewEligibilityTarget = z.infer<typeof tripReviewEligibilityTargetSchema>;
export type TripReviewEligibility = z.infer<typeof tripReviewEligibilitySchema>;
export type UserRatingRoleSummary = z.infer<typeof userRatingRoleSummarySchema>;
export type UserRatingSummary = z.infer<typeof userRatingSummarySchema>;
