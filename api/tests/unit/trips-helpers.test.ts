import { describe, expect, it } from 'vitest';

import {
  decodePolyline,
  routeGeometryFromPolyline,
  toLineStringWkt,
} from '../../src/modules/trips/route-geometry';
import { normalizeSearchText } from '../../src/modules/trips/search-text';

type TestPoint = {
  latitude: number;
  longitude: number;
};

function encodePolyline(points: TestPoint[], precision = 6): string {
  const factor = 10 ** precision;
  let previousLatitude = 0;
  let previousLongitude = 0;

  function encodeValue(value: number): string {
    let current = value < 0 ? ~(value << 1) : value << 1;
    let output = '';

    while (current >= 0x20) {
      output += String.fromCharCode((0x20 | (current & 0x1f)) + 63);
      current >>= 5;
    }

    output += String.fromCharCode(current + 63);
    return output;
  }

  return points
    .map((point) => {
      const latitude = Math.round(point.latitude * factor);
      const longitude = Math.round(point.longitude * factor);
      const encodedLatitude = encodeValue(latitude - previousLatitude);
      const encodedLongitude = encodeValue(longitude - previousLongitude);

      previousLatitude = latitude;
      previousLongitude = longitude;

      return `${encodedLatitude}${encodedLongitude}`;
    })
    .join('');
}

describe('trip helper utilities', () => {
  it('normalizes Spanish search text for autocomplete matching', () => {
    expect(normalizeSearchText('  Córdoba, Ñuñez  ')).toBe('cordoba nunez');
    expect(normalizeSearchText('Río   Cuarto!!!')).toBe('rio cuarto');
  });

  it('decodes polylines and turns them into a PostGIS LINESTRING', () => {
    const points = [
      { latitude: -31.420083, longitude: -64.188776 },
      { latitude: -31.423999, longitude: -64.182137 },
      { latitude: -31.42748, longitude: -64.175222 },
    ];

    const encoded = encodePolyline(points);
    const decoded = decodePolyline(encoded);

    expect(decoded).toEqual(points);
    expect(toLineStringWkt(decoded)).toBe(
      'LINESTRING(-64.188776 -31.420083, -64.182137 -31.423999, -64.175222 -31.42748)',
    );
    expect(routeGeometryFromPolyline(encoded)).toBe(
      'LINESTRING(-64.188776 -31.420083, -64.182137 -31.423999, -64.175222 -31.42748)',
    );
  });
});
