import { z } from 'zod';

export const externalReputationProviderSchema = z.enum(['carpoolear', 'blablacar']);

export const externalReputationImportStatusSchema = z.enum([
  'not_started',
  'imported',
  'name_mismatch',
  'provider_error',
  'disabled',
]);

export const externalReputationImportRequestSchema = z.object({
  provider: externalReputationProviderSchema.default('carpoolear'),
  externalEmail: z.string().trim().email().max(320),
});

export const externalReputationImportSummarySchema = z.object({
  provider: externalReputationProviderSchema,
  providerLabel: z.string().min(1),
  status: externalReputationImportStatusSchema,
  externalUserId: z.string().nullable(),
  externalDisplayName: z.string().nullable(),
  tripsCount: z.number().int().nonnegative(),
  ratingsCount: z.number().int().nonnegative(),
  commentsCount: z.number().int().nonnegative(),
  importedAt: z.string().datetime().nullable(),
  nameMatchScore: z.number().min(0).max(1).nullable(),
});

export const externalReputationBannerSchema = z.object({
  provider: externalReputationProviderSchema,
  providerLabel: z.string().min(1),
  logoKey: z.string().min(1),
  status: externalReputationImportStatusSchema,
  summary: externalReputationImportSummarySchema.nullable(),
});

export type ExternalReputationProvider = z.infer<typeof externalReputationProviderSchema>;
export type ExternalReputationImportStatus = z.infer<typeof externalReputationImportStatusSchema>;
export type ExternalReputationImportRequest = z.infer<typeof externalReputationImportRequestSchema>;
export type ExternalReputationImportSummary = z.infer<typeof externalReputationImportSummarySchema>;
export type ExternalReputationBanner = z.infer<typeof externalReputationBannerSchema>;
