import { z } from 'zod';

export const carpoolearUserSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  name: z.string().min(1),
  email: z.string().email().optional(),
  positive_ratings: z.coerce.number().int().nonnegative().default(0),
  negative_ratings: z.coerce.number().int().nonnegative().default(0),
});

export const carpoolearRatingSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  from: z
    .object({
      id: z.union([z.string(), z.number()]).transform(String).optional(),
      name: z.string().optional(),
    })
    .optional(),
  trip: z
    .object({
      id: z.union([z.string(), z.number()]).transform(String).optional(),
    })
    .optional(),
  comment: z.string().nullable().optional(),
  rating: z.union([z.boolean(), z.number(), z.string(), z.null()]),
  rate_at: z.string().nullable().optional(),
});

const carpoolearPaginationSchema = z.object({
  data: z.array(carpoolearRatingSchema),
});

export const carpoolearUserResponseSchema = z.object({
  data: carpoolearUserSchema,
});

export const carpoolearUserSearchResponseSchema = z.union([
  z.object({
    data: z.array(carpoolearUserSchema),
  }),
  z.array(carpoolearUserSchema),
]);

export const carpoolearRatingsResponseSchema = z.union([
  carpoolearPaginationSchema,
  z.array(carpoolearRatingSchema),
]);

export type CarpoolearUser = z.infer<typeof carpoolearUserSchema>;
export type CarpoolearRating = z.infer<typeof carpoolearRatingSchema>;

export type NormalizedExternalRating = {
  externalReviewId: string;
  externalAuthorId: string | null;
  externalAuthorName: string;
  externalTripId: string | null;
  score: number;
  comment: string | null;
  externalCreatedAt: string | null;
};

export type CarpoolearReputationSnapshot = {
  externalUserId: string;
  displayName: string;
  positiveRatings: number;
  negativeRatings: number;
  tripsCount: number;
  ratings: NormalizedExternalRating[];
};
