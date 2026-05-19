import type { BrandIconName } from '@car/ui';
import * as ExpoLinking from 'expo-linking';
import { Platform } from 'react-native';

export type MapProvider = 'google_maps' | 'waze' | 'apple_maps';

export type MapNavigationInput = {
  destinationLatitude: number;
  destinationLongitude: number;
  address?: string;
  tripTitle: string;
  originLatitude?: number;
  originLongitude?: number;
};

export type MapProviderOption = {
  provider: MapProvider;
  label: string;
  brandIconName: BrandIconName;
  mapLinkId: 'google-maps' | 'waze' | 'apple-maps';
};

const PROVIDER_OPTIONS: Record<MapProvider, MapProviderOption> = {
  google_maps: {
    provider: 'google_maps',
    label: 'Google Maps',
    brandIconName: 'google-maps',
    mapLinkId: 'google-maps',
  },
  waze: {
    provider: 'waze',
    label: 'Waze',
    brandIconName: 'waze',
    mapLinkId: 'waze',
  },
  apple_maps: {
    provider: 'apple_maps',
    label: 'Apple Maps',
    brandIconName: 'apple-maps',
    mapLinkId: 'apple-maps',
  },
};

const MOBILE_PLATFORM = Platform.OS === 'ios' || Platform.OS === 'android';

export function isNativeMobilePlatform(): boolean {
  return MOBILE_PLATFORM;
}

function hasOrigin(input: MapNavigationInput): boolean {
  return Number.isFinite(input.originLatitude) && Number.isFinite(input.originLongitude);
}

function destinationPair(input: MapNavigationInput): string {
  return `${input.destinationLatitude},${input.destinationLongitude}`;
}

function originPair(input: MapNavigationInput): string | null {
  if (!hasOrigin(input)) {
    return null;
  }

  return `${input.originLatitude},${input.originLongitude}`;
}

function createGoogleWebUrl(input: MapNavigationInput): string {
  const params = new URLSearchParams({
    api: '1',
    destination: destinationPair(input),
    travelmode: 'driving',
  });

  const origin = originPair(input);
  if (origin) {
    params.set('origin', origin);
  }

  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

function createGoogleAppUrl(input: MapNavigationInput): string {
  const destination = destinationPair(input);

  if (Platform.OS === 'android') {
    return `google.navigation:q=${encodeURIComponent(destination)}&mode=d`;
  }

  const params = new URLSearchParams({
    daddr: destination,
    directionsmode: 'driving',
  });

  const origin = originPair(input);
  if (origin) {
    params.set('saddr', origin);
  }

  return `comgooglemaps://?${params.toString()}`;
}

function createWazeWebUrl(input: MapNavigationInput): string {
  const params = new URLSearchParams({
    ll: destinationPair(input),
    navigate: 'yes',
  });

  const origin = originPair(input);
  if (origin) {
    params.set('from', origin);
  }

  return `https://www.waze.com/ul?${params.toString()}`;
}

function createWazeAppUrl(input: MapNavigationInput): string {
  const params = new URLSearchParams({
    ll: destinationPair(input),
    navigate: 'yes',
  });

  return `waze://?${params.toString()}`;
}

function createAppleWebUrl(input: MapNavigationInput): string {
  const params = new URLSearchParams({
    daddr: destinationPair(input),
    dirflg: 'd',
  });

  const origin = originPair(input);
  if (origin) {
    params.set('saddr', origin);
  }

  return `https://maps.apple.com/?${params.toString()}`;
}

function createAppleAppUrl(input: MapNavigationInput): string {
  const params = new URLSearchParams({
    daddr: destinationPair(input),
    dirflg: 'd',
  });

  const origin = originPair(input);
  if (origin) {
    params.set('saddr', origin);
  }

  return `maps://?${params.toString()}`;
}

export function getDefaultMapProviders(): MapProvider[] {
  if (Platform.OS === 'ios' || Platform.OS === 'web') {
    return ['google_maps', 'waze', 'apple_maps'];
  }

  return ['google_maps', 'waze'];
}

export function getMapProviderOption(provider: MapProvider): MapProviderOption {
  return PROVIDER_OPTIONS[provider];
}

export function normalizeAppIdentifier(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function buildMapUrls(
  input: MapNavigationInput,
  provider: MapProvider,
): {
  appUrl?: string;
  webUrl: string;
} {
  if (provider === 'google_maps') {
    return {
      appUrl: createGoogleAppUrl(input),
      webUrl: createGoogleWebUrl(input),
    };
  }

  if (provider === 'waze') {
    return {
      appUrl: createWazeAppUrl(input),
      webUrl: createWazeWebUrl(input),
    };
  }

  return {
    appUrl: createAppleAppUrl(input),
    webUrl: createAppleWebUrl(input),
  };
}

export async function openWithExpoLinking(
  input: MapNavigationInput,
  provider: MapProvider,
): Promise<void> {
  const urls = buildMapUrls(input, provider);

  if (isNativeMobilePlatform() && urls.appUrl) {
    const canOpenAppUrl = await ExpoLinking.canOpenURL(urls.appUrl);
    if (canOpenAppUrl) {
      await ExpoLinking.openURL(urls.appUrl);
      return;
    }
  }

  await ExpoLinking.openURL(urls.webUrl);
}
