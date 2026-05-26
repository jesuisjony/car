const LOCALHOST_PATTERN = /^(localhost|127\.0\.0\.1|0\.0\.0\.0)$/i;

type ExpoConstantsHostSource = {
  expoConfig?: {
    hostUri?: string | null;
  } | null;
  platform?: {
    hostUri?: string | null;
  } | null;
  experienceUrl?: string | null;
};

function trimTrailingSlash(value: string): string {
  return value.endsWith('/') ? value.slice(0, -1) : value;
}

export function isWebRuntime(): boolean {
  return typeof document !== 'undefined';
}

function getDevServerHost(constants: ExpoConstantsHostSource): string | null {
  const candidates = [
    constants.expoConfig?.hostUri,
    constants.platform?.hostUri,
    constants.experienceUrl,
  ];

  for (const candidate of candidates) {
    if (!candidate) {
      continue;
    }

    const normalizedCandidate = candidate.includes('://') ? candidate : `http://${candidate}`;

    try {
      const hostname = new URL(normalizedCandidate).hostname;

      if (hostname && !LOCALHOST_PATTERN.test(hostname)) {
        return hostname;
      }
    } catch {
      continue;
    }
  }

  return null;
}

export function resolveNativeReachableUrl(
  configuredBaseUrl: string,
  constants: ExpoConstantsHostSource = {},
): string {
  const normalizedBaseUrl = trimTrailingSlash(configuredBaseUrl);

  if (isWebRuntime()) {
    return normalizedBaseUrl;
  }

  try {
    const url = new URL(normalizedBaseUrl);

    if (!LOCALHOST_PATTERN.test(url.hostname)) {
      return normalizedBaseUrl;
    }

    const devServerHost = getDevServerHost(constants);

    if (!devServerHost) {
      return normalizedBaseUrl;
    }

    url.hostname = devServerHost;
    return trimTrailingSlash(url.toString());
  } catch {
    return normalizedBaseUrl;
  }
}
