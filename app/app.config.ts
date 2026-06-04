import type { ExpoConfig } from 'expo/config';

/** User-facing store version; also drives OTA compatibility via runtimeVersion policy. */
const appVersion = '0.1.0';
const otaRevisionRaw = process.env.OTA_REVISION?.trim();
const otaRevision =
  otaRevisionRaw && /^\d+$/.test(otaRevisionRaw) ? Number(otaRevisionRaw) : undefined;
const appScheme = process.env.EXPO_PUBLIC_APP_SCHEME?.trim() || 'car';
const iosBundleIdentifier = process.env.IOS_BUNDLE_IDENTIFIER?.trim() || 'com.edyhvh.car';
const androidPackage = process.env.ANDROID_PACKAGE?.trim() || 'com.edyhvh.car';
const easProjectId = process.env.EAS_PROJECT_ID?.trim();
const easUpdatesEnabled = Boolean(easProjectId);
const googleMapsAndroidApiKey = process.env.GOOGLE_MAPS_ANDROID_API_KEY?.trim();
const enableAppleSignIn = process.env.IOS_ENABLE_APPLE_SIGN_IN?.trim().toLowerCase() === 'true';
const iosEntitlements = enableAppleSignIn
  ? {
      'aps-environment': 'development',
      'com.apple.developer.applesignin': ['Default'],
    }
  : {
      'aps-environment': 'development',
    };

const config: ExpoConfig = {
  name: 'car-mobile-web',
  slug: 'car-mobile-web',
  version: appVersion,
  scheme: appScheme,
  runtimeVersion: {
    policy: 'appVersion',
  },
  updates: {
    enabled: easUpdatesEnabled,
    ...(easProjectId ? { url: `https://u.expo.dev/${easProjectId}` } : {}),
    checkAutomatically: 'ON_LOAD',
    fallbackToCacheTimeout: 0,
  },
  orientation: 'portrait',
  userInterfaceStyle: 'automatic',
  ios: {
    bundleIdentifier: iosBundleIdentifier,
    entitlements: iosEntitlements,
    infoPlist: {
      NSCameraUsageDescription:
        'We use the camera to scan identity documents and complete face verification.',
      NFCReaderUsageDescription:
        'We use NFC to read supported identity document chips for enhanced verification.',
      NSLocationWhenInUseUsageDescription:
        'We use location signals during verification for fraud prevention checks.',
    },
  },
  android: {
    package: androidPackage,
    ...(googleMapsAndroidApiKey
      ? {
          config: {
            googleMaps: {
              apiKey: googleMapsAndroidApiKey,
            },
          },
        }
      : {}),
  },
  experiments: {
    typedRoutes: false,
  },
  plugins: [
    'expo-router',
    // Listed before the Didit RN plugin so the mod chain runs Didit first, then this pin
    // (Expo composes withPodfile mods outermost-last; see withMod.js nextMod).
    './plugins/withDiditIosPodspecPin.cjs',
    [
      '@didit-protocol/sdk-react-native',
      {
        androidNfcEnabled: true,
        iosNfcEnabled: true,
      },
    ],
    './plugins/withScopedAndroidMavenRepositories.cjs',
    [
      'expo-notifications',
      {
        color: '#111111',
      },
    ],
    'expo-localization',
    'expo-updates',
  ],
  extra: {
    apiUrl: process.env.EXPO_PUBLIC_API_URL,
    osmStyleUrl: process.env.EXPO_PUBLIC_OSM_STYLE_URL,
    googleMapsAndroidApiKeyConfigured: Boolean(googleMapsAndroidApiKey),
    ...(otaRevision !== undefined && otaRevision > 0 ? { otaRevision } : {}),
    ...(easProjectId ? { eas: { projectId: easProjectId } } : {}),
  },
};

export default config;
