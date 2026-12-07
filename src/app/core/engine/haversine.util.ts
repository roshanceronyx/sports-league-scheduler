
import type { GeoLocation } from '../models/league.models';

const EARTH_RADIUS_KM = 6371;

/**
 * Converts degrees to radians.
 */
function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180);
}

/**
 * Calculates the geographical distance between two coordinates.
 *
 * @returns Distance in kilometres.
 */
export function haversineDistance(
  pointA: GeoLocation,
  pointB: GeoLocation
): number {
  const coordinates = [
    pointA?.latitude,
    pointA?.longitude,
    pointB?.latitude,
    pointB?.longitude
  ];

  if (
    !coordinates.every(value => Number.isFinite(value)) ||
    Math.abs(pointA.latitude) > 90 ||
    Math.abs(pointB.latitude) > 90 ||
    Math.abs(pointA.longitude) > 180 ||
    Math.abs(pointB.longitude) > 180
  ) {
    return Number.NaN;
  }

  const lat1 = toRadians(pointA.latitude);
  const lat2 = toRadians(pointB.latitude);

  const latitudeDifference = toRadians(
    pointB.latitude - pointA.latitude
  );

  const longitudeDifference = toRadians(
    pointB.longitude - pointA.longitude
  );

  const a =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(lat1) *
      Math.cos(lat2) *
      Math.sin(longitudeDifference / 2) ** 2;

  const clampedA = Math.min(1, Math.max(0, a));

  const centralAngle =
    2 * Math.atan2(
      Math.sqrt(clampedA),
      Math.sqrt(1 - clampedA)
    );

  return EARTH_RADIUS_KM * centralAngle;
}
