export function createAuthClient(_options?: Record<string, unknown>): {
  getCookie: () => string;
} {
  void _options;

  return {
    getCookie: () => '',
  };
}
