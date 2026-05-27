import type { LatLng } from '@car/shared';
import type { DesignTokenSet } from '@car/ui';
import { useEffect, useMemo, useRef } from 'react';

import type { GeoJSONSource, Map as MapLibreMap } from 'maplibre-gl';
import { useAppThemeColors } from '../lib/themeColors';
import 'maplibre-gl/dist/maplibre-gl.css';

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

export function RouteMap({ origin, destination, routeCoordinates }: RouteMapProps): JSX.Element {
  const colors = useAppThemeColors();
  const colorsRef = useRef(colors);
  colorsRef.current = colors;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const coordinates = useMemo(
    () => getRouteCoordinates(origin, destination, routeCoordinates),
    [origin, destination, routeCoordinates],
  );
  const coordinatesRef = useRef(coordinates);
  coordinatesRef.current = coordinates;
  const originRef = useRef(origin);
  originRef.current = origin;
  const destinationRef = useRef(destination);
  destinationRef.current = destination;

  useEffect(() => {
    let cancelled = false;

    const mount = async () => {
      if (!containerRef.current || mapRef.current) {
        return;
      }

      const maplibre = await import('maplibre-gl');
      if (cancelled || !containerRef.current) {
        return;
      }

      const map = new maplibre.Map({
        container: containerRef.current,
        style: process.env.EXPO_PUBLIC_OSM_STYLE_URL ?? 'https://demotiles.maplibre.org/style.json',
        center: [-58.3816, -34.6037],
        zoom: 9,
        interactive: false,
        attributionControl: false,
      });

      map.on('load', () => {
        if (cancelled) {
          return;
        }

        map.addSource('route-line', {
          type: 'geojson',
          data: {
            type: 'FeatureCollection',
            features: [],
          },
        });
        map.addSource('route-points', {
          type: 'geojson',
          data: {
            type: 'FeatureCollection',
            features: [],
          },
        });

        map.addLayer({
          id: 'route-line-layer',
          type: 'line',
          source: 'route-line',
          paint: {
            'line-color': colorsRef.current.action,
            'line-width': 4,
            'line-opacity': 0.9,
          },
          layout: {
            'line-cap': 'round',
            'line-join': 'round',
          },
        });
        map.addLayer({
          id: 'route-point-outer',
          type: 'circle',
          source: 'route-points',
          paint: {
            'circle-radius': 7,
            'circle-color': ['get', 'fill'],
            'circle-stroke-width': 2,
            'circle-stroke-color': colorsRef.current.surface,
          },
        });

        // Apply current coordinates immediately after map loads
        const currentCoords = coordinatesRef.current;
        const currentOrigin = originRef.current;
        const currentDest = destinationRef.current;
        if (
          currentCoords.length >= 2 &&
          hasCoordinates(currentOrigin) &&
          hasCoordinates(currentDest)
        ) {
          applyRouteData(map, currentCoords, currentOrigin, currentDest, colorsRef.current);
        }
      });

      mapRef.current = map;
    };

    void mount();

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (
      !map ||
      !map.isStyleLoaded() ||
      coordinates.length < 2 ||
      !hasCoordinates(origin) ||
      !hasCoordinates(destination)
    ) {
      return;
    }

    applyRouteData(map, coordinates, origin, destination, colors);
  }, [colors, coordinates, destination, origin]);

  return (
    <div ref={containerRef} style={{ width: '100%', height: '100%', background: colors.muted }} />
  );
}

function applyRouteData(
  map: MapLibreMap,
  coordinates: LatLng[],
  origin: LatLng,
  destination: LatLng,
  colors: DesignTokenSet,
): void {
  const routeSource = map.getSource('route-line') as GeoJSONSource | undefined;
  const pointSource = map.getSource('route-points') as GeoJSONSource | undefined;

  if (!routeSource || !pointSource) {
    return;
  }

  routeSource.setData({
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        geometry: {
          type: 'LineString',
          coordinates: coordinates.map((point) => [point.longitude, point.latitude]),
        },
        properties: {},
      },
    ],
  });

  pointSource.setData({
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [origin.longitude, origin.latitude],
        },
        properties: { fill: colors.action },
      },
      {
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [destination.longitude, destination.latitude],
        },
        properties: { fill: colors.accentBorder },
      },
    ],
  });

  const longitudes = coordinates.map((point) => point.longitude);
  const latitudes = coordinates.map((point) => point.latitude);
  map.fitBounds(
    [
      [Math.min(...longitudes), Math.min(...latitudes)],
      [Math.max(...longitudes), Math.max(...latitudes)],
    ],
    {
      padding: 32,
      duration: 0,
    },
  );
}
