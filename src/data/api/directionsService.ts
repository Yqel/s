import type { Coordinate } from '@/types';

const GOOGLE_DIRECTIONS_URL = 'https://maps.googleapis.com/maps/api/directions/json';

function decodePolyline(encoded: string): Coordinate[] {
  const coordinates: Coordinate[] = [];
  let index = 0;
  let latitude = 0;
  let longitude = 0;

  while (index < encoded.length) {
    let byte = 0;
    let shift = 0;
    let result = 0;

    do {
      byte = encoded.charCodeAt(index) - 63;
      index += 1;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);

    latitude += result & 1 ? ~(result >> 1) : result >> 1;
    shift = 0;
    result = 0;

    do {
      byte = encoded.charCodeAt(index) - 63;
      index += 1;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);

    longitude += result & 1 ? ~(result >> 1) : result >> 1;
    coordinates.push({ latitude: latitude / 100000, longitude: longitude / 100000 });
  }

  return coordinates;
}

function formatCoordinate(coordinate: Coordinate) {
  return `${coordinate.latitude},${coordinate.longitude}`;
}

export const directionsService = {
  async getDrivingRoute(origin: Coordinate, destination: Coordinate) {
    const apiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY;

    if (!apiKey) {
      return [];
    }

    const params = new URLSearchParams({
      origin: formatCoordinate(origin),
      destination: formatCoordinate(destination),
      mode: 'driving',
      language: 'es',
      region: 'mx',
      key: apiKey
    });

    const response = await fetch(`${GOOGLE_DIRECTIONS_URL}?${params.toString()}`);
    const payload = (await response.json()) as {
      status?: string;
      routes?: { overview_polyline?: { points?: string } }[];
      error_message?: string;
    };

    if (!response.ok || payload.status !== 'OK') {
      throw new Error(payload.error_message || 'No se pudo calcular la ruta de manejo.');
    }

    const points = payload.routes?.[0]?.overview_polyline?.points;
    return points ? decodePolyline(points) : [];
  }
};

