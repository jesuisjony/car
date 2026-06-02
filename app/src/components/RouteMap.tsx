import type { LatLng } from '@car/shared';
import type { DesignTokenSet } from '@car/ui';
import Constants from 'expo-constants';
import { useEffect, useMemo, useRef } from 'react';
import { NativeModules, Platform, StyleSheet, Text, UIManager, View } from 'react-native';

import { useTranslation } from '../i18n';
import { useAppThemeColors } from '../lib/themeColors';

type MapHandle = {
  fitToCoordinates?: (
    coordinates: LatLng[],
    options: {
      edgePadding: {
        top: number;
        right: number;
        bottom: number;
        left: number;
      };
      animated: boolean;
    },
  ) => void;
};

type LoadedMapComponents = {
  MapView: React.ComponentType<{
    ref?: React.Ref<MapHandle>;
    provider?: string;
    style?: object;
    initialRegion: {
      latitude: number;
      longitude: number;
      latitudeDelta: number;
      longitudeDelta: number;
    };
    scrollEnabled: boolean;
    zoomEnabled: boolean;
    rotateEnabled: boolean;
    pitchEnabled: boolean;
    toolbarEnabled: boolean;
    onMapReady?: () => void;
    children?: React.ReactNode;
  }>;
  Marker: React.ComponentType<{
    coordinate: LatLng;
    pinColor?: string;
  }>;
  Polyline: React.ComponentType<{
    coordinates: LatLng[];
    strokeColor: string;
    strokeWidth: number;
    lineCap?: 'round' | 'butt' | 'square';
    lineJoin?: 'round' | 'bevel' | 'miter';
  }>;
  PROVIDER_GOOGLE?: string;
};

function hasNativeMapSupport(): boolean {
  if (Platform.OS === 'web') {
    return false;
  }

  if (
    Platform.OS === 'android' &&
    Constants.expoConfig?.extra?.googleMapsAndroidApiKeyConfigured !== true
  ) {
    return false;
  }

  const nativeModules = NativeModules as Record<string, unknown>;

  return Boolean(
    nativeModules.RNMapsAirModule ||
    UIManager.getViewManagerConfig?.('AIRMap') ||
    UIManager.getViewManagerConfig?.('AIRGoogleMap'),
  );
}

function loadMapComponents(): LoadedMapComponents | null {
  if (!hasNativeMapSupport()) {
    return null;
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mapsModule = require('react-native-maps') as {
      default?: LoadedMapComponents['MapView'];
      Marker?: LoadedMapComponents['Marker'];
      Polyline?: LoadedMapComponents['Polyline'];
      PROVIDER_GOOGLE?: string;
    };

    if (!mapsModule.default || !mapsModule.Marker || !mapsModule.Polyline) {
      return null;
    }

    return {
      MapView: mapsModule.default,
      Marker: mapsModule.Marker,
      Polyline: mapsModule.Polyline,
      PROVIDER_GOOGLE: mapsModule.PROVIDER_GOOGLE,
    };
  } catch {
    return null;
  }
}

type RouteMapProps = {
  origin?: LatLng | null;
  destination?: LatLng | null;
  routeCoordinates?: LatLng[];
};

function hasCoordinates(point: LatLng | null | undefined): point is LatLng {
  return Boolean(point && Number.isFinite(point.latitude) && Number.isFinite(point.longitude));
}

function getRouteCoordinates(
  origin?: LatLng | null,
  destination?: LatLng | null,
  routeCoordinates?: LatLng[],
): LatLng[] {
  if (routeCoordinates && routeCoordinates.length >= 2) {
    return routeCoordinates;
  }

  if (hasCoordinates(origin) && hasCoordinates(destination)) {
    return [origin, destination];
  }

  return [];
}

function createInitialRegion(coordinates: LatLng[]) {
  const latitudes = coordinates.map((point) => point.latitude);
  const longitudes = coordinates.map((point) => point.longitude);
  const minLatitude = Math.min(...latitudes);
  const maxLatitude = Math.max(...latitudes);
  const minLongitude = Math.min(...longitudes);
  const maxLongitude = Math.max(...longitudes);
  const latitudeDelta = Math.max((maxLatitude - minLatitude) * 1.8, 0.08);
  const longitudeDelta = Math.max((maxLongitude - minLongitude) * 1.8, 0.08);

  return {
    latitude: (minLatitude + maxLatitude) / 2,
    longitude: (minLongitude + maxLongitude) / 2,
    latitudeDelta,
    longitudeDelta,
  };
}

function getCoordinateBounds(coordinates: LatLng[]) {
  const latitudes = coordinates.map((point) => point.latitude);
  const longitudes = coordinates.map((point) => point.longitude);

  return {
    minLatitude: Math.min(...latitudes),
    maxLatitude: Math.max(...latitudes),
    minLongitude: Math.min(...longitudes),
    maxLongitude: Math.max(...longitudes),
  };
}

/**
 * Reduce high-resolution OSRM coordinates to a density that renders
 * visibly in StaticRoutePreview. Keeps first/last and points that
 * are at least `threshold` degrees away from the last kept point.
 */
function decimateCoordinates(coordinates: LatLng[], threshold = 0.002): LatLng[] {
  if (coordinates.length <= 2) return coordinates;

  const first = coordinates[0]!;
  const result: LatLng[] = [first];
  let last = first;

  for (let i = 1; i < coordinates.length - 1; i++) {
    const point = coordinates[i]!;
    const dist = Math.sqrt(
      (point.latitude - last.latitude) ** 2 + (point.longitude - last.longitude) ** 2,
    );
    if (dist >= threshold) {
      result.push(point);
      last = point;
    }
  }

  result.push(coordinates[coordinates.length - 1]!);
  return result;
}

function StaticRoutePreview({ coordinates }: { coordinates: LatLng[] }): JSX.Element {
  const colors = useAppThemeColors();
  const styles = useMemo(() => createRouteMapStyles(colors), [colors]);
  const visibleCoordinates = useMemo(() => decimateCoordinates(coordinates), [coordinates]);
  const bounds = getCoordinateBounds(visibleCoordinates);
  const latitudeSpan = Math.max(bounds.maxLatitude - bounds.minLatitude, 0.01);
  const longitudeSpan = Math.max(bounds.maxLongitude - bounds.minLongitude, 0.01);
  const points = visibleCoordinates.map((point) => ({
    left: 16 + ((point.longitude - bounds.minLongitude) / longitudeSpan) * 68,
    top: 16 + (1 - (point.latitude - bounds.minLatitude) / latitudeSpan) * 68,
  }));

  return (
    <View style={styles.staticMap}>
      <View style={styles.staticMapGrid} />
      {points.slice(0, -1).map((point, index) => {
        const nextPoint = points[index + 1];

        if (!nextPoint) {
          return null;
        }

        const deltaX = nextPoint.left - point.left;
        const deltaY = nextPoint.top - point.top;
        const width = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
        const angle = `${Math.atan2(deltaY, deltaX)}rad`;

        return (
          <View
            key={`segment-${index}`}
            style={[
              styles.staticRouteSegment,
              {
                left: `${point.left}%`,
                top: `${point.top}%`,
                width: `${width}%`,
                transform: [{ rotate: angle }],
              },
            ]}
          />
        );
      })}
      {points.map((point, index) => (
        <View
          key={`point-${index}`}
          style={[
            index === 0 ? styles.staticOriginPoint : styles.staticWaypointPoint,
            index === points.length - 1 ? styles.staticDestinationPoint : null,
            {
              left: `${point.left}%`,
              top: `${point.top}%`,
            },
          ]}
        />
      ))}
    </View>
  );
}

export function RouteMap({ origin, destination, routeCoordinates }: RouteMapProps): JSX.Element {
  const { t } = useTranslation();
  const colors = useAppThemeColors();
  const styles = useMemo(() => createRouteMapStyles(colors), [colors]);
  const mapRef = useRef<MapHandle | null>(null);
  const mapComponents = useMemo(() => loadMapComponents(), []);
  const coordinates = useMemo(
    () => getRouteCoordinates(origin, destination, routeCoordinates),
    [origin, destination, routeCoordinates],
  );
  const initialRegion = useMemo(() => {
    if (coordinates.length < 2) {
      return {
        latitude: -34.6037,
        longitude: -58.3816,
        latitudeDelta: 0.12,
        longitudeDelta: 0.12,
      };
    }

    return createInitialRegion(coordinates);
  }, [coordinates]);

  useEffect(() => {
    if (coordinates.length < 2) {
      return;
    }

    mapRef.current?.fitToCoordinates?.(coordinates, {
      edgePadding: {
        top: 32,
        right: 32,
        bottom: 32,
        left: 32,
      },
      animated: false,
    });
  }, [coordinates]);

  if (coordinates.length < 2 || !hasCoordinates(origin) || !hasCoordinates(destination)) {
    return (
      <View style={styles.fallback}>
        <Text style={styles.fallbackText}>{t('map.routeMapError')}</Text>
      </View>
    );
  }

  if (!mapComponents) {
    return <StaticRoutePreview coordinates={coordinates} />;
  }

  const { MapView, Marker, Polyline, PROVIDER_GOOGLE } = mapComponents;
  const provider = Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined;

  return (
    <MapView
      ref={(value) => {
        mapRef.current = value;
      }}
      provider={provider}
      style={StyleSheet.absoluteFill}
      initialRegion={initialRegion}
      scrollEnabled={false}
      zoomEnabled={false}
      rotateEnabled={false}
      pitchEnabled={false}
      toolbarEnabled={false}
      onMapReady={() => {
        mapRef.current?.fitToCoordinates?.(coordinates, {
          edgePadding: {
            top: 32,
            right: 32,
            bottom: 32,
            left: 32,
          },
          animated: false,
        });
      }}
    >
      <Polyline
        coordinates={coordinates}
        strokeColor={colors.action}
        strokeWidth={4}
        lineCap="round"
        lineJoin="round"
      />
      <Marker coordinate={origin} pinColor={colors.action} />
      <Marker coordinate={destination} pinColor={colors.accentBorder} />
    </MapView>
  );
}

function createRouteMapStyles(colors: DesignTokenSet) {
  return StyleSheet.create({
    fallback: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.muted,
      paddingHorizontal: 20,
    },
    fallbackText: {
      color: colors.secondary,
      textAlign: 'center',
      fontSize: 13,
      lineHeight: 18,
      fontWeight: '700',
    },
    staticMap: {
      flex: 1,
      backgroundColor: colors.muted,
      overflow: 'hidden',
    },
    staticMapGrid: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: colors.muted,
      borderRadius: 16,
      opacity: 0.9,
    },
    staticRouteSegment: {
      position: 'absolute',
      height: 4,
      marginTop: -2,
      borderRadius: 999,
      backgroundColor: colors.action,
      transformOrigin: 'left center',
    },
    staticOriginPoint: {
      position: 'absolute',
      width: 12,
      height: 12,
      marginLeft: -6,
      marginTop: -6,
      borderRadius: 999,
      backgroundColor: colors.action,
      borderWidth: 2,
      borderColor: colors.app,
    },
    staticWaypointPoint: {
      position: 'absolute',
      width: 10,
      height: 10,
      marginLeft: -5,
      marginTop: -5,
      borderRadius: 999,
      backgroundColor: colors.action,
      opacity: 0.85,
    },
    staticDestinationPoint: {
      width: 14,
      height: 14,
      marginLeft: -7,
      marginTop: -7,
      backgroundColor: colors.accentBorder,
      borderWidth: 2,
      borderColor: colors.action,
    },
  });
}
