import { designTokens } from '@car/ui';
import { useLayoutEffect } from 'react';
import type { PropsWithChildren } from 'react';
import { Platform, useWindowDimensions, View } from 'react-native';

import { isStaticDemoMode } from '../../lib/demoMode';
import { ensureDefaultStaticDemoSession } from '../../lib/staticDemoSession';
import { useAppThemeColors, useResolvedAppTheme } from '../../lib/themeColors';
import { DemoPersonaPanel } from './DemoPersonaPanel';
import { DemoStackPanel } from './DemoStackPanel';

const PHONE_WIDTH = 430;
const PHONE_HEIGHT = 860;
const SIDE_PANEL_WIDTH = 300;
const SHOWCASE_MIN_WIDTH = 1240;

export function DemoWebShell({ children }: PropsWithChildren): JSX.Element {
  const { width, height } = useWindowDimensions();
  const colors = useAppThemeColors();
  const isDark = useResolvedAppTheme() === 'dark';
  const shouldFrame = isStaticDemoMode() && Platform.OS === 'web' && width >= 820;
  const shouldShowcase = shouldFrame && width >= SHOWCASE_MIN_WIDTH;

  useLayoutEffect(() => {
    if (isStaticDemoMode() && Platform.OS === 'web') {
      ensureDefaultStaticDemoSession();
    }
  }, []);

  if (!shouldFrame) {
    return <>{children}</>;
  }

  const shellPadding = shouldShowcase ? 24 : 28;
  const phoneMaxHeight = Math.min(PHONE_HEIGHT, height - shellPadding * 2);

  return (
    <View
      style={{
        height: '100vh' as never,
        maxHeight: '100vh' as never,
        width: '100%',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: designTokens.dark.app,
        overflow: 'hidden',
        paddingVertical: shellPadding,
        paddingHorizontal: shouldShowcase ? 20 : 0,
      }}
    >
      <View
        style={{
          width: '100%',
          height: phoneMaxHeight,
          maxWidth: shouldShowcase ? PHONE_WIDTH + SIDE_PANEL_WIDTH * 2 + 72 : PHONE_WIDTH,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: shouldShowcase ? 36 : 0,
        }}
      >
        {shouldShowcase ? (
          <DemoPersonaPanel height={phoneMaxHeight} width={SIDE_PANEL_WIDTH} />
        ) : null}

        <View
          style={{
            width: PHONE_WIDTH,
            maxWidth: '100%',
            height: phoneMaxHeight,
            maxHeight: `calc(100vh - ${shellPadding * 2}px)` as never,
            borderRadius: 44,
            overflow: 'hidden',
            backgroundColor: isDark ? colors.app : designTokens.light.app,
            borderWidth: 10,
            borderColor: designTokens.dark.border,
            shadowColor: '#000',
            shadowOpacity: 0.35,
            shadowRadius: 32,
            shadowOffset: { width: 0, height: 18 },
            flexShrink: 0,
          }}
        >
          <View style={{ flex: 1 }}>{children}</View>
        </View>

        {shouldShowcase ? (
          <DemoStackPanel height={phoneMaxHeight} width={SIDE_PANEL_WIDTH} />
        ) : null}
      </View>
    </View>
  );
}
