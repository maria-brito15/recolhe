// lib/geo.ts

const RAIO_TERRA_KM = 6371;

function paraRadianos(graus: number): number {
  return (graus * Math.PI) / 180;
}

export function calcularDistanciaKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const dLat = paraRadianos(lat2 - lat1);
  const dLon = paraRadianos(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(paraRadianos(lat1)) *
      Math.cos(paraRadianos(lat2)) *
      Math.sin(dLon / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return RAIO_TERRA_KM * c;
}

export interface BoundingBox {
  latMin: number;
  latMax: number;
  lonMin: number;
  lonMax: number;
}

export function calcularBoundingBox(
  latitude: number,
  longitude: number,
  raioKm: number,
): BoundingBox {
  const latDelta = raioKm / 111;
  const cosLat = Math.cos(paraRadianos(latitude));
  const lonDelta = raioKm / (111 * (Math.abs(cosLat) > 1e-6 ? cosLat : 1e-6));

  return {
    latMin: latitude - latDelta,
    latMax: latitude + latDelta,
    lonMin: longitude - lonDelta,
    lonMax: longitude + lonDelta,
  };
}
