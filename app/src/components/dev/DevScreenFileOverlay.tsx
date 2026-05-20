import { usePathname, useSegments, useSitemap } from 'expo-router';
import { useEffect } from 'react';
import { DevSettings, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type DevScreenFileOverlayProps = {
  visible: boolean;
  onClose: () => void;
  onToggle: () => void;
};

type SitemapNode = NonNullable<ReturnType<typeof useSitemap>>;

type ResolvedScreenFile = {
  filePath: string;
  source: 'sitemap' | 'segments';
};

type FlattenedRoute = {
  filePath: string;
  href: string;
  score: number;
};

const overlayToggleListeners = new Set<() => void>();

let hasRegisteredDevMenuItem = false;

function splitPath(value: string): string[] {
  if (value === '/') {
    return [];
  }

  return value.split('/').filter(Boolean);
}

function getHref(node: SitemapNode): string | null {
  if (typeof node.href === 'string') {
    return node.href;
  }

  if (
    node.href &&
    typeof node.href === 'object' &&
    'pathname' in node.href &&
    typeof node.href.pathname === 'string'
  ) {
    return node.href.pathname;
  }

  return null;
}

function normalizeFilePath(filename: string): string {
  const normalizedFilename = filename.replace(/\\/g, '/').replace(/^\.\/?/, '');

  return normalizedFilename.startsWith('app/') ? normalizedFilename : `app/${normalizedFilename}`;
}

function getPatternScore(href: string): number {
  return splitPath(href).reduce((score, segment) => {
    if (/^\[\[?\.\.\./.test(segment)) {
      return score + 1;
    }

    if (/^\[.+\]$/.test(segment)) {
      return score + 5;
    }

    return score + 10;
  }, 0);
}

function matchesHref(pattern: string, pathname: string): boolean {
  const patternSegments = splitPath(pattern);
  const pathSegments = splitPath(pathname);

  if (patternSegments.length === 0) {
    return pathSegments.length === 0;
  }

  let pathIndex = 0;

  for (let patternIndex = 0; patternIndex < patternSegments.length; patternIndex += 1) {
    const patternSegment = patternSegments[patternIndex];
    const pathSegment = pathSegments[pathIndex];

    if (!patternSegment) {
      return false;
    }

    if (/^\[\[\.\.\..+\]\]$/.test(patternSegment)) {
      return true;
    }

    if (/^\[\.\.\..+\]$/.test(patternSegment)) {
      return pathIndex < pathSegments.length;
    }

    if (/^\[.+\]$/.test(patternSegment)) {
      if (!pathSegment) {
        return false;
      }

      pathIndex += 1;
      continue;
    }

    if (patternSegment !== pathSegment) {
      return false;
    }

    pathIndex += 1;
  }

  return pathIndex === pathSegments.length;
}

function flattenSitemap(node: SitemapNode | null): FlattenedRoute[] {
  if (!node) {
    return [];
  }

  const routes: FlattenedRoute[] = [];
  const href = getHref(node);

  if (href && typeof node.filename === 'string' && !node.isGenerated && !node.isInternal) {
    routes.push({
      filePath: normalizeFilePath(node.filename),
      href,
      score: getPatternScore(href),
    });
  }

  for (const child of node.children) {
    routes.push(...flattenSitemap(child));
  }

  return routes;
}

function getFallbackScreenFile(segments: string[]): string {
  if (segments.length === 0) {
    return 'app/index.tsx';
  }

  return `app/${segments.join('/')}.tsx`;
}

function resolveScreenFile(
  pathname: string,
  segments: string[],
  sitemap: SitemapNode | null,
): ResolvedScreenFile {
  const matchedRoute = flattenSitemap(sitemap)
    .filter((route) => matchesHref(route.href, pathname))
    .sort((left, right) => right.score - left.score)[0];

  if (matchedRoute) {
    return {
      filePath: matchedRoute.filePath,
      source: 'sitemap',
    };
  }

  return {
    filePath: getFallbackScreenFile(segments),
    source: 'segments',
  };
}

function registerDevMenuItem(): void {
  if (hasRegisteredDevMenuItem || !__DEV__ || Platform.OS === 'web') {
    return;
  }

  hasRegisteredDevMenuItem = true;

  DevSettings.addMenuItem('Toggle screen file overlay', () => {
    for (const listener of overlayToggleListeners) {
      listener();
    }
  });
}

export function DevScreenFileOverlay({
  visible,
  onClose,
  onToggle,
}: DevScreenFileOverlayProps): JSX.Element | null {
  useEffect(() => {
    if (!__DEV__) {
      return undefined;
    }

    overlayToggleListeners.add(onToggle);
    registerDevMenuItem();

    return () => {
      overlayToggleListeners.delete(onToggle);
    };
  }, [onToggle]);

  if (!__DEV__ || !visible) {
    return null;
  }

  return <VisibleDevScreenFileOverlay onClose={onClose} />;
}

function VisibleDevScreenFileOverlay({
  onClose,
}: Pick<DevScreenFileOverlayProps, 'onClose'>): JSX.Element {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const segments = useSegments();
  const sitemap = useSitemap();
  const screenFile = resolveScreenFile(pathname, [...segments], sitemap);

  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      <View
        style={[
          styles.overlay,
          {
            top: Math.max(insets.top + 12, 24),
          },
        ]}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Screen inspector</Text>
          <Pressable hitSlop={8} onPress={onClose} style={styles.closeButton}>
            <Text style={styles.closeLabel}>Hide</Text>
          </Pressable>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Route</Text>
          <Text selectable style={styles.value}>
            {pathname || '/'}
          </Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Screen file</Text>
          <Text selectable style={styles.value}>
            {screenFile.filePath}
          </Text>
        </View>
        {screenFile.source === 'segments' ? (
          <Text style={styles.note}>Estimated from Expo Router segments.</Text>
        ) : null}
        <Text style={styles.note}>
          Open the dev menu with Cmd+Ctrl+Z in the iOS simulator, then tap Toggle screen file
          overlay.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  closeButton: {
    paddingVertical: 4,
  },
  closeLabel: {
    color: '#F4F4F5',
    fontSize: 13,
    fontWeight: '600',
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  label: {
    color: '#A1A1AA',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  note: {
    color: '#D4D4D8',
    fontSize: 12,
    lineHeight: 18,
  },
  overlay: {
    alignSelf: 'center',
    backgroundColor: 'rgba(9, 9, 11, 0.94)',
    borderColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
    left: 12,
    maxWidth: 560,
    paddingHorizontal: 14,
    paddingVertical: 12,
    position: 'absolute',
    right: 12,
  },
  row: {
    gap: 4,
  },
  title: {
    color: '#FAFAFA',
    fontSize: 15,
    fontWeight: '700',
  },
  value: {
    color: '#FAFAFA',
    fontSize: 13,
    lineHeight: 19,
  },
});
