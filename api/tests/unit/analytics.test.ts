import { describe, expect, it } from 'vitest';

import {
  captureApiEvent,
  captureApiException,
  getApiAnalyticsContext,
  getAllApiFeatureFlags,
  getApiBooleanFeatureFlag,
  getApiVariantFeatureFlag,
  shutdownAnalytics,
} from '../../src/lib/analytics';

describe('analytics adapter', () => {
  it('captures events without throwing when disabled', () => {
    expect(() => {
      captureApiEvent({
        distinctId: 'test-user',
        event: 'test event',
        properties: {
          source: 'unit-test',
        },
      });
    }).not.toThrow();
  });

  it('captures exceptions without throwing when disabled', () => {
    expect(() => {
      captureApiException(new Error('boom'), 'test-user', {
        scope: 'unit-test',
      });
    }).not.toThrow();
  });

  it('reads sanitized PostHog tracing headers from requests', () => {
    const request = new Request('http://localhost/test', {
      headers: {
        'X-POSTHOG-DISTINCT-ID': ' user-123 ',
        'X-POSTHOG-SESSION-ID': ' session-456 ',
      },
    });

    expect(getApiAnalyticsContext(request)).toEqual({
      distinctId: 'user-123',
      sessionId: 'session-456',
    });
  });

  it('falls back to an anonymous analytics context when tracing headers are absent', () => {
    const request = new Request('http://localhost/test');

    expect(getApiAnalyticsContext(request, 'fallback-id')).toEqual({
      distinctId: 'fallback-id',
      sessionId: undefined,
    });
  });

  it('returns boolean flag fallback values when provider is disabled', async () => {
    const enabled = await getApiBooleanFeatureFlag('enableRidesNearbyInsights', 'test-user');
    expect(enabled).toBe(false);
  });

  it('returns variant flag fallback values when provider is disabled', async () => {
    const variant = await getApiVariantFeatureFlag('marketingHeroExperiment', 'test-user');
    expect(variant).toBe('control');
  });

  it('returns all fallback flags when provider is disabled', async () => {
    const flags = await getAllApiFeatureFlags('test-user');

    expect(flags.enableDiditKycFlow).toBe(true);
    expect(flags.enableDlocalPayments).toBe(true);
    expect(flags.enableRidePublishFlow).toBe(true);
    expect(flags.enableRidesNearbyInsights).toBe(false);
    expect(flags.marketingHeroExperiment).toBe('control');
  });

  it('shuts down safely without throwing when provider is disabled', async () => {
    await expect(shutdownAnalytics()).resolves.toBeUndefined();
  });
});
