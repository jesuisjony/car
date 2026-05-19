import { describe, expect, it } from 'vitest';

import { hasInsecureChatKeyPlaceholder } from '../../src/config/env';

describe('chat key env guard', () => {
  it('detects the insecure all-zero placeholder key', () => {
    expect(
      hasInsecureChatKeyPlaceholder('{"1":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="}'),
    ).toBe(true);
  });

  it('ignores valid non-placeholder key payloads', () => {
    expect(
      hasInsecureChatKeyPlaceholder('{"1":"AQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQE="}'),
    ).toBe(false);
  });

  it('returns false for non-json values', () => {
    expect(hasInsecureChatKeyPlaceholder('not-json')).toBe(false);
  });
});
