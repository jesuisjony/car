import { Platform, type ViewStyle } from 'react-native';

export const WEB_APP_CONTENT_MAX_WIDTH = 760;

export const webAppContentFrameStyle: ViewStyle | undefined =
  Platform.OS === 'web'
    ? {
        alignSelf: 'center',
        maxWidth: WEB_APP_CONTENT_MAX_WIDTH,
        width: '100%',
      }
    : undefined;
