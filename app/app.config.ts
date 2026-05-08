import type { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'car-mobile-web',
  slug: 'car-mobile-web',
  version: '0.1.0',
  scheme: process.env.EXPO_PUBLIC_APP_SCHEME ?? 'car',
  orientation: 'portrait',
  userInterfaceStyle: 'light',
  ios: {
    infoPlist: {
      NSCameraUsageDescription:
        'We use the camera to scan identity documents and complete face verification.',
      NFCReaderUsageDescription:
        'We use NFC to read supported identity document chips for enhanced verification.',
      NSLocationWhenInUseUsageDescription:
        'We use location signals during verification for fraud prevention checks.',
    },
  },
  experiments: {
    typedRoutes: false,
  },
  plugins: [
    'expo-router',
    '@didit-protocol/sdk-react-native',
    'expo-apple-authentication',
    [
      'expo-notifications',
      {
        icon: './assets/notification-icon.png',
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
