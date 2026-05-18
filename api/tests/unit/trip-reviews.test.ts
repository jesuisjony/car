import { describe, expect, it } from 'vitest';

import {
  canEditReview,
  getReviewEditableUntil,
  normalizeReviewComment,
} from '../../src/modules/trips/reviews.service';

describe('trip reviews service helpers', () => {
  it('normalizes comments and turns blank values into null', () => {
    expect(normalizeReviewComment(undefined)).toBeNull();
    expect(normalizeReviewComment('   ')).toBeNull();
    expect(normalizeReviewComment('  Very punctual driver.  ')).toBe('Very punctual driver.');
  });

  it('builds a 72 hour editable window by default', () => {
    const baseDate = new Date('2026-05-18T10:00:00.000Z');
    const editableUntil = getReviewEditableUntil(baseDate);

    expect(editableUntil.toISOString()).toBe('2026-05-21T10:00:00.000Z');
  });

  it('allows edits only while the window is still open', () => {
    const editableUntil = new Date('2026-05-21T10:00:00.000Z');

    expect(canEditReview(editableUntil, new Date('2026-05-21T09:59:59.000Z'))).toBe(true);
    expect(canEditReview(editableUntil, new Date('2026-05-21T10:00:00.000Z'))).toBe(true);
    expect(canEditReview(editableUntil, new Date('2026-05-21T10:00:01.000Z'))).toBe(false);
  });
});
