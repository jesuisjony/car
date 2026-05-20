import type { Href } from 'expo-router';

export type AuthEntryIntent = 'verification';

const DEFAULT_AUTH_REDIRECT = '/(root)/(tabs)' as Href<string>;

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function getAuthEntryIntent(value: string | string[] | undefined): AuthEntryIntent | null {
  return firstParam(value) === 'verification' ? 'verification' : null;
}

export function getAuthRedirectHref(value: string | string[] | undefined): Href<string> {
  const next = firstParam(value);

  if (!next || !next.startsWith('/') || next.startsWith('//')) {
    return DEFAULT_AUTH_REDIRECT;
  }

  return next as Href<string>;
}

export function getAuthRedirectParam(value: string | string[] | undefined): string | undefined {
  const href = getAuthRedirectHref(value);
  return href === DEFAULT_AUTH_REDIRECT ? undefined : String(href);
}
