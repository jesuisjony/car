import { afterEach, describe, expect, it, vi } from 'vitest';

import { clearRateLimitStateForTests, consumeRateLimit } from '../../src/lib/rate-limit';

describe('rate limit helper', () => {
  afterEach(() => {
    clearRateLimitStateForTests();
    vi.useRealTimers();
  });

  it('allows requests up to the limit and then blocks', async () => {
    const scope = `unit:${Date.now()}`;
    const identifier = 'user:abc';

    const first = await consumeRateLimit({
      scope,
      identifier,
      limit: 3,
      windowMs: 1_000,
    });
    const second = await consumeRateLimit({
      scope,
      identifier,
      limit: 3,
      windowMs: 1_000,
    });
    const third = await consumeRateLimit({
      scope,
      identifier,
      limit: 3,
      windowMs: 1_000,
    });
    const fourth = await consumeRateLimit({
      scope,
      identifier,
      limit: 3,
      windowMs: 1_000,
    });

    expect(first.allowed).toBe(true);
    expect(second.allowed).toBe(true);
    expect(third.allowed).toBe(true);
    expect(fourth.allowed).toBe(false);
    expect(fourth.retryAfterSeconds).toBeGreaterThan(0);
  });

  it('resets the window after expiration', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-05-18T10:00:00.000Z'));

    const scope = 'unit:window-reset';
    const identifier = 'user:def';

    const first = await consumeRateLimit({
      scope,
      identifier,
      limit: 1,
      windowMs: 1_000,
    });
    const blocked = await consumeRateLimit({
      scope,
      identifier,
      limit: 1,
      windowMs: 1_000,
    });

    vi.setSystemTime(new Date('2026-05-18T10:00:01.001Z'));

    const afterWindow = await consumeRateLimit({
      scope,
      identifier,
      limit: 1,
      windowMs: 1_000,
    });

    expect(first.allowed).toBe(true);
    expect(blocked.allowed).toBe(false);
    expect(afterWindow.allowed).toBe(true);
  });
});
