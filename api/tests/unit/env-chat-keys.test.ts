import { describe, expect, it } from 'vitest';

import { hasInsecureChatKeyPlaceholder, hasInsecurePiiKeyPlaceholder } from '../../src/config/env';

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

  it('detects insecure PII key placeholders in JSON and direct key formats', () => {
    expect(
      hasInsecurePiiKeyPlaceholder('{"1":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="}'),
    ).toBe(true);
    expect(hasInsecurePiiKeyPlaceholder('AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=')).toBe(true);
  });
});
