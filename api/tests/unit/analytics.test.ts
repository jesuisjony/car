import { describe, expect, it } from 'vitest';

import {
  captureApiEvent,
  captureApiException,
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
    expect(flags.enableMercadoPagoCheckout).toBe(true);
    expect(flags.enableRidePublishFlow).toBe(true);
    expect(flags.enableRidesNearbyInsights).toBe(false);
    expect(flags.marketingHeroExperiment).toBe('control');
  });

  it('shuts down safely without throwing when provider is disabled', async () => {
    await expect(shutdownAnalytics()).resolves.toBeUndefined();
  });
});
