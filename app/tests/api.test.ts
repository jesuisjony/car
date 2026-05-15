import { afterEach, describe, expect, it, vi } from 'vitest';

import { apiRequest } from '../src/lib/api';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('api request helper', () => {
  it('returns parsed json payload for successful requests', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: {
          'content-type': 'application/json',
        },
      }),
    );

    const payload = await apiRequest<{ ok: boolean }>('/health/');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(payload.ok).toBe(true);
  });

  it('throws for failed requests', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ message: 'error' }), {
        status: 500,
        headers: {
          'content-type': 'application/json',
        },
      }),
    );

    await expect(apiRequest('/boom')).rejects.toThrow('Request failed with status 500');
  });
});
