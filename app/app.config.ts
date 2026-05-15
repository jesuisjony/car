import type { ExpoConfig } from 'expo/config';

const appScheme = process.env.EXPO_PUBLIC_APP_SCHEME?.trim() || 'car';
const iosBundleIdentifier = process.env.IOS_BUNDLE_IDENTIFIER?.trim() || 'com.edyhvh.car';
const androidPackage = process.env.ANDROID_PACKAGE?.trim() || 'com.edyhvh.car';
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
  version: '0.1.0',
  scheme: appScheme,
  orientation: 'portrait',
  userInterfaceStyle: 'light',
  ios: {
    bundleIdentifier: iosBundleIdentifier,
    entitlements: iosEntitlements,
    simulator: true,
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
  },
  experiments: {
    typedRoutes: false,
    newArchEnabled: false,
  },
  plugins: [
    'expo-router',
    // TEMP: disabled for clean builds — Didit SDK download fails from GitHub
    // '@didit-protocol/sdk-react-native',
    [
      'expo-notifications',
      {
        color: '#0f172a',
      },
    ],
  ],
  extra: {
    apiUrl: process.env.EXPO_PUBLIC_API_URL,
    osmStyleUrl: process.env.EXPO_PUBLIC_OSM_STYLE_URL,
    stripePublishableKey: process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY,
    mercadoPagoPublicKey: process.env.EXPO_PUBLIC_MERCADO_PAGO_PUBLIC_KEY,
  },
};

export default config;
