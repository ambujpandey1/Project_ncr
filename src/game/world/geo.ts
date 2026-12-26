import { WORLD_ORIGIN_LAT, WORLD_ORIGIN_LON } from "../constants";

const METERS_PER_DEG_LAT = 110820;
const METERS_PER_DEG_LON =
  111320 * Math.cos((WORLD_ORIGIN_LAT * Math.PI) / 180);

/**
 * Converts real WGS84 lat/lon coordinates into local 3D meters anchored at
 * Noida Sector 18 (east = +X, north = -Z).
 */
export function latLonToLocal(lat: number, lon: number): { x: number; z: number } {
  const x = (lon - WORLD_ORIGIN_LON) * METERS_PER_DEG_LON;
  const z = -(lat - WORLD_ORIGIN_LAT) * METERS_PER_DEG_LAT;
  return { x, z };
}

/**
 * Converts local 3D world meters back to real WGS84 lat/lon coordinates.
 */
export function localToLatLon(x: number, z: number): { lat: number; lon: number } {
  const lon = WORLD_ORIGIN_LON + x / METERS_PER_DEG_LON;
  const lat = WORLD_ORIGIN_LAT - z / METERS_PER_DEG_LAT;
  return { lat, lon };
}

export function distance2D(ax: number, az: number, bx: number, bz: number): number {
  return Math.hypot(bx - ax, bz - az);
}

/** Deterministic PRNG for procedural chunk generation. */
export function seededRandom(seed: number): () => number {
  let s = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashChunk(cx: number, cz: number): number {
  return Math.imul(cx, 73856093) ^ Math.imul(cz, 19349663) ^ 0x1a2b3c4d;
}
