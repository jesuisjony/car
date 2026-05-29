import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { sql } from '../../src/lib/db';
import type { ExternalReputationImportError } from '../../src/modules/driver/external-reputation.service';
import {
  getNameMatchScore,
  importExternalReputation,
} from '../../src/modules/driver/external-reputation.service';

const shouldRunDbTests = process.env.RUN_DB_TESTS === '1';
const maybeDescribeDb = shouldRunDbTests ? describe : describe.skip;

describe('external reputation helpers', () => {
  it('matches Carpoolear names against verified KYC names accent-insensitively', () => {
    expect(getNameMatchScore('Lucía Herrera', 'Lucia Herrera')).toBe(1);
    expect(getNameMatchScore('Marcos Díaz Perez', 'Marcos Diaz')).toBe(1);
  });

  it('rejects unrelated names', () => {
    expect(getNameMatchScore('Lucía Herrera', 'Cecilia Greirson')).toBe(0);
  });
});

maybeDescribeDb('external reputation import', () => {
  const userEmail = 'external-reputation-import@example.com';
  let userId: string;
  let schemaReady = false;

  async function cleanupRows(): Promise<void> {
    if (!schemaReady) {
      return;
    }

    await sql`
      DELETE FROM external_user_reviews
      WHERE user_id IN (SELECT id FROM users WHERE email = ${userEmail})
    `;
    await sql`
      DELETE FROM external_reputation_imports
      WHERE user_id IN (SELECT id FROM users WHERE email = ${userEmail})
    `;
    await sql`DELETE FROM users WHERE email = ${userEmail}`;
  }

  beforeAll(async () => {
    const [schemaState] = await sql<
      Array<{ hasUsers: boolean; hasImports: boolean; hasReviews: boolean }>
    >`
      SELECT
        to_regclass('public.users') IS NOT NULL AS "hasUsers",
        to_regclass('public.external_reputation_imports') IS NOT NULL AS "hasImports",
        to_regclass('public.external_user_reviews') IS NOT NULL AS "hasReviews"
    `;

    schemaReady = Boolean(
      schemaState?.hasUsers && schemaState.hasImports && schemaState.hasReviews,
    );

    if (!schemaReady) {
      return;
    }

    await cleanupRows();

    const rows = await sql<Array<{ id: string }>>`
      INSERT INTO users (
        full_name,
        email,
        verification_status,
        verification_level
      ) VALUES (
        'Lucia Herrera',
        ${userEmail},
        'dni_verified',
        'identity_verified'
      )
      RETURNING id::text
    `;
    const insertedUser = rows[0];

    if (!insertedUser) {
      throw new Error('Could not create external reputation test user');
    }

    userId = insertedUser.id;
  });

  afterAll(async () => {
    vi.restoreAllMocks();
    await cleanupRows();
  });

  beforeEach(async () => {
    vi.restoreAllMocks();
    if (!schemaReady) {
      return;
    }

    await sql`DELETE FROM external_user_reviews WHERE user_id = ${userId}::uuid`;
    await sql`DELETE FROM external_reputation_imports WHERE user_id = ${userId}::uuid`;
  });

  it('imports Carpoolear summary and replaces reviews idempotently', async () => {
    if (!schemaReady) {
      return;
    }

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);

      if (url.includes('/users/search?')) {
        return new Response(
          JSON.stringify({
            data: [{ id: 'carpoolear-user-1', name: 'Lucia Herrera' }],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }

      if (url.endsWith('/users/carpoolear-user-1')) {
        return new Response(
          JSON.stringify({
            data: {
              id: 'carpoolear-user-1',
              name: 'Lucia Herrera',
              positive_ratings: 12,
              negative_ratings: 1,
            },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }

      if (url.endsWith('/users/carpoolear-user-1/ratings')) {
        const isSecondImport =
          fetchMock.mock.calls.filter(([callInput]) =>
            String(callInput).endsWith('/users/carpoolear-user-1/ratings'),
          ).length > 1;

        return new Response(
          JSON.stringify({
            data: isSecondImport
              ? [
                  {
                    id: 'external-review-2',
                    rating: true,
                    comment: 'Second import review',
                    from: { id: 'author-2', name: 'Passenger Two' },
                    trip: { id: 'trip-2' },
                    rate_at: '2025-02-01T12:00:00.000Z',
                  },
                ]
              : [
                  {
                    id: 'external-review-1',
                    rating: true,
                    comment: 'First import review',
                    from: { id: 'author-1', name: 'Passenger One' },
                    trip: { id: 'trip-1' },
                    rate_at: '2025-01-01T12:00:00.000Z',
                  },
                ],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }

      return new Response(JSON.stringify({ message: 'not found' }), { status: 404 });
    });
    vi.spyOn(globalThis, 'fetch').mockImplementation(fetchMock as typeof fetch);

    const firstSummary = await importExternalReputation({
      userId,
      provider: 'carpoolear',
      externalEmail: 'lucia@example.com',
      enabled: true,
    });
    expect(firstSummary).toMatchObject({
      status: 'imported',
      externalUserId: 'carpoolear-user-1',
      ratingsCount: 1,
      commentsCount: 1,
    });

    const secondSummary = await importExternalReputation({
      userId,
      provider: 'carpoolear',
      externalEmail: 'lucia@example.com',
      enabled: true,
    });
    expect(secondSummary).toMatchObject({
      status: 'imported',
      externalUserId: 'carpoolear-user-1',
      ratingsCount: 1,
      commentsCount: 1,
    });

    const reviews = await sql<Array<{ externalReviewId: string; comment: string }>>`
      SELECT external_review_id AS "externalReviewId", comment
      FROM external_user_reviews
      WHERE user_id = ${userId}::uuid
      ORDER BY external_review_id
    `;

    expect(reviews).toEqual([
      {
        externalReviewId: 'external-review-2',
        comment: 'Second import review',
      },
    ]);
  });

  it('records name mismatch without inserting external reviews', async () => {
    if (!schemaReady) {
      return;
    }

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input);

      if (url.includes('/users/search?')) {
        return new Response(
          JSON.stringify({ data: [{ id: 'mismatch-user', name: 'Ana Lopez' }] }),
          {
            status: 200,
            headers: { 'content-type': 'application/json' },
          },
        );
      }

      if (url.endsWith('/users/mismatch-user')) {
        return new Response(
          JSON.stringify({
            data: {
              id: 'mismatch-user',
              name: 'Ana Lopez',
              positive_ratings: 1,
              negative_ratings: 0,
            },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }

      return new Response(JSON.stringify({ data: [] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    });

    await expect(
      importExternalReputation({
        userId,
        provider: 'carpoolear',
        externalEmail: 'ana@example.com',
        enabled: true,
      }),
    ).rejects.toMatchObject<Partial<ExternalReputationImportError>>({
      statusCode: 409,
      code: 'EXTERNAL_REPUTATION_NAME_MISMATCH',
    });

    const [record] = await sql<Array<{ status: string; errorCode: string | null }>>`
      SELECT status::text, error_code AS "errorCode"
      FROM external_reputation_imports
      WHERE user_id = ${userId}::uuid
        AND provider = 'carpoolear'
      LIMIT 1
    `;
    const [{ reviewCount }] = await sql<Array<{ reviewCount: number }>>`
      SELECT COUNT(*)::int AS "reviewCount"
      FROM external_user_reviews
      WHERE user_id = ${userId}::uuid
    `;

    expect(record).toMatchObject({
      status: 'name_mismatch',
      errorCode: 'name_mismatch',
    });
    expect(reviewCount).toBe(0);
  });
});
