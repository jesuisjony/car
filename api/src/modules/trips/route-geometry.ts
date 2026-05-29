export type RouteCoordinate = {
  latitude: number;
  longitude: number;
};

function encodeSignedNumber(value: number): string {
  let encodedValue = value < 0 ? ~(value << 1) : value << 1;
  let output = '';

  while (encodedValue >= 0x20) {
    output += String.fromCharCode((0x20 | (encodedValue & 0x1f)) + 63);
    encodedValue >>= 5;
  }

  return output + String.fromCharCode(encodedValue + 63);
}

export function encodePolyline(points: RouteCoordinate[], precision = 6): string {
  const factor = 10 ** precision;
  let previousLatitude = 0;
  let previousLongitude = 0;
  let output = '';

  for (const point of points) {
    const latitude = Math.round(point.latitude * factor);
    const longitude = Math.round(point.longitude * factor);

    output += encodeSignedNumber(latitude - previousLatitude);
    output += encodeSignedNumber(longitude - previousLongitude);

    previousLatitude = latitude;
    previousLongitude = longitude;
  }

  return output;
}

export function decodePolyline(encoded: string, precision = 6): RouteCoordinate[] {
  const coordinates: RouteCoordinate[] = [];
  const factor = 10 ** precision;
  let index = 0;
  let latitude = 0;
  let longitude = 0;

  while (index < encoded.length) {
    let result = 0;
    let shift = 0;
    let byte = 0;

    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);

    latitude += result & 1 ? ~(result >> 1) : result >> 1;

    result = 0;
    shift = 0;

    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);

    longitude += result & 1 ? ~(result >> 1) : result >> 1;

    coordinates.push({
      latitude: latitude / factor,
      longitude: longitude / factor,
    });
  }

  return coordinates;
}

export function toLineStringWkt(points: RouteCoordinate[]): string {
  if (points.length < 2) {
    throw new Error('A route LINESTRING requires at least two coordinates');
  }

  const segments = points.map((point) => `${point.longitude} ${point.latitude}`);
  return `LINESTRING(${segments.join(', ')})`;
}

export function routeGeometryFromPolyline(encoded: string): string {
  return toLineStringWkt(decodePolyline(encoded));
}
