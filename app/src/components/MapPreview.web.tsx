import { useEffect, useRef } from 'react';

import type { Map as MapLibreMap } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

export function MapPreview(): JSX.Element {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);

  useEffect(() => {
    let cancelled = false;

    const mount = async () => {
      if (!containerRef.current || mapRef.current) {
        return;
      }

      const { Map } = await import('maplibre-gl');
      if (cancelled) {
        return;
      }

      mapRef.current = new Map({
        container: containerRef.current,
        style: process.env.EXPO_PUBLIC_OSM_STYLE_URL ?? 'https://demotiles.maplibre.org/style.json',
        center: [-60.6505, -32.9442],
        zoom: 5,
      });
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

  return <div ref={containerRef} style={{ width: '100%', height: '100%' }} />;
}
