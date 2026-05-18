type BetterAuthEnvironment = 'development' | 'test' | 'production';

type BuildTrustedOriginsInput = {
  nodeEnv: BetterAuthEnvironment;
  trustedOrigins: string;
  appScheme: string;
  appleProviderEnabled: boolean;
};

type BuildAdvancedAuthOptionsInput = {
  nodeEnv: BetterAuthEnvironment;
  cookieDomain?: string;
  secureCookies?: boolean;
};

function splitCsv(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export function buildTrustedOrigins(input: BuildTrustedOriginsInput): string[] {
  const origins = new Set(splitCsv(input.trustedOrigins));
  const appScheme = input.appScheme.trim();

  if (appScheme) {
    origins.add(`${appScheme}://`);
    origins.add(`${appScheme}://*`);
  }

  if (input.nodeEnv === 'development') {
    origins.add('exp://');
    origins.add('exp://**');
    origins.add('exp://192.168.*.*:*/**');
    origins.add('exp://10.*.*.*:*/**');
  }

  if (input.appleProviderEnabled) {
    origins.add('https://appleid.apple.com');
  }

  return [...origins];
}

export function resolveSecureCookies(input: BuildAdvancedAuthOptionsInput): boolean {
  if (typeof input.secureCookies === 'boolean') {
    return input.secureCookies;
  }

  return input.nodeEnv === 'production';
}

export function buildAdvancedAuthOptions(input: BuildAdvancedAuthOptionsInput): {
  database: { generateId: false };
  cookiePrefix: 'better-auth';
  useSecureCookies: boolean;
  crossSubDomainCookies?: {
    enabled: true;
    domain: string;
  };
} {
  const advanced = {
    database: {
      generateId: false as const,
    },
    cookiePrefix: 'better-auth' as const,
    useSecureCookies: resolveSecureCookies(input),
  };

  const cookieDomain = input.cookieDomain?.trim();

  if (!cookieDomain) {
    return advanced;
  }

  return {
    ...advanced,
    crossSubDomainCookies: {
      enabled: true as const,
      domain: cookieDomain,
    },
  };
}
