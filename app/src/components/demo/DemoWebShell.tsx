import { Platform, useWindowDimensions, View } from 'react-native';
import type { PropsWithChildren } from 'react';
import { designTokens } from '@car/ui';

import { isStaticDemoMode } from '../../lib/demoMode';

export function DemoWebShell({ children }: PropsWithChildren): JSX.Element {
  const { width } = useWindowDimensions();
  const shouldFrame = isStaticDemoMode() && Platform.OS === 'web' && width >= 820;

  if (!shouldFrame) {
    return <>{children}</>;
  }

  return (
    <View
      style={{
        minHeight: '100vh' as never,
        width: '100%',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: designTokens.dark.app,
        paddingVertical: 28,
      }}
    >
      <View
        style={{
          width: 430,
          maxWidth: '100%',
          height: 860,
          maxHeight: 'calc(100vh - 56px)' as never,
          borderRadius: 44,
          overflow: 'hidden',
          backgroundColor: designTokens.light.app,
          borderWidth: 10,
          borderColor: designTokens.dark.border,
          shadowColor: '#000',
          shadowOpacity: 0.35,
          shadowRadius: 32,
          shadowOffset: { width: 0, height: 18 },
        }}
      >
        <View style={{ flex: 1 }}>{children}</View>
      </View>
    </View>
  );
}
