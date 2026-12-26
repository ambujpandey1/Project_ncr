import { CHUNK_SIZE, PLAYABLE_HALF_EXTENT } from "../constants";
import { hashChunk, seededRandom } from "./geo";
import { CORE_LANDMARKS, EXPRESSWAY_WIDTH, EXPRESSWAY_Z, MAIN_ROAD_WIDTH, ROAD_GRID_LINES } from "./noidaData";

export interface GeneratedBuilding {
  id: string;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  style: "glass" | "concrete" | "market";
  tint: string;
  hasRoofUnit: boolean;
  hasPodium: boolean;
  hasBalconies: boolean;
}

export interface GeneratedTree {
  x: number;
  z: number;
  scale: number;
}

export interface GeneratedLamp {
  x: number;
  z: number;
  rotY: number;
}

export interface ChunkData {
  key: string;
  cx: number;
  cz: number;
  centerX: number;
  centerZ: number;
  buildings: GeneratedBuilding[];
  trees: GeneratedTree[];
  lamps: GeneratedLamp[];
}

const BUILDING_TINTS = {
  glass: ["#e2e8f0", "#cbd5e1", "#bae6fd", "#dbeafe"],
  concrete: ["#f5ebe0", "#e9d8a6", "#e6ccb2", "#d8e2dc", "#f3e5d8"],
  market: ["#fde68a", "#fed7aa", "#fecaca", "#fef3c7", "#e9d5ff"],
};

function isNearRoad(x: number, z: number, pad: number): boolean {
  for (const r of ROAD_GRID_LINES) {
    if (Math.abs(x - r) < MAIN_ROAD_WIDTH / 2 + pad) return true;
    if (Math.abs(z - r) < MAIN_ROAD_WIDTH / 2 + pad) return true;
  }
  if (Math.abs(z - EXPRESSWAY_Z) < EXPRESSWAY_WIDTH / 2 + pad + 4) return true;
  return false;
}

function isNearLandmarkOrSpawn(x: number, z: number, pad: number): boolean {
  // Keep Sector 18 starter plaza open and navigable
  if (Math.hypot(x - 0, z - 12) < 34 + pad) return true;
  if (Math.hypot(x - 14, z - 8) < 16 + pad) return true;

  for (const lm of CORE_LANDMARKS) {
    const halfW = (lm.footprint?.w ?? 26) / 2;
    const halfD = (lm.footprint?.d ?? 26) / 2;
    if (Math.abs(x - lm.x) < halfW + pad + 8 && Math.abs(z - lm.z) < halfD + pad + 8) {
      return true;
    }
  }
  return false;
}

export function getChunkKey(cx: number, cz: number): string {
  return `${cx},${cz}`;
}

export function worldToChunkCoord(val: number): number {
  return Math.floor((val + CHUNK_SIZE / 2) / CHUNK_SIZE);
}

/**
 * Generates deterministic 250m x 250m urban blocks for Noida.
 * Respects roads, sidewalks, Sector 18 Plaza, and real-world landmarks.
 */
export function generateChunk(cx: number, cz: number): ChunkData {
  const key = getChunkKey(cx, cz);
  const centerX = cx * CHUNK_SIZE;
  const centerZ = cz * CHUNK_SIZE;
  const rng = seededRandom(hashChunk(cx, cz));

  const buildings: GeneratedBuilding[] = [];
  const trees: GeneratedTree[] = [];
  const lamps: GeneratedLamp[] = [];

  if (
    Math.abs(centerX) > PLAYABLE_HALF_EXTENT + CHUNK_SIZE ||
    Math.abs(centerZ) > PLAYABLE_HALF_EXTENT + CHUNK_SIZE
  ) {
    return { key, cx, cz, centerX, centerZ, buildings, trees, lamps };
  }

  // Place building plots inside the 250m chunk using a structured block grid
  const step = 38;
  const startX = centerX - CHUNK_SIZE / 2 + 20;
  const endX = centerX + CHUNK_SIZE / 2 - 16;
  const startZ = centerZ - CHUNK_SIZE / 2 + 20;
  const endZ = centerZ + CHUNK_SIZE / 2 - 16;

  let bIndex = 0;
  for (let x = startX; x <= endX; x += step) {
    for (let z = startZ; z <= endZ; z += step) {
      const jitterX = (rng() - 0.5) * 6;
      const jitterZ = (rng() - 0.5) * 6;
      const px = x + jitterX;
      const pz = z + jitterZ;

      const w = 15 + rng() * 14;
      const d = 15 + rng() * 14;
      const pad = Math.max(w, d) / 2 + 3.5;

      if (isNearRoad(px, pz, pad) || isNearLandmarkOrSpawn(px, pz, pad)) {
        // Place greenery in open pockets away from road asphalt
        if (!isNearRoad(px, pz, 4) && !isNearLandmarkOrSpawn(px, pz, 2) && rng() > 0.35) {
          trees.push({ x: px, z: pz, scale: 0.85 + rng() * 0.55 });
        }
        continue;
      }

      const distFromHub = Math.hypot(px, pz);
      const isSouthResidential = pz > 320;
      const style: GeneratedBuilding["style"] =
        isSouthResidential
          ? rng() > 0.45
            ? "concrete"
            : "glass"
          : distFromHub < 210
            ? rng() > 0.5
              ? "glass"
              : "market"
            : rng() > 0.6
              ? "glass"
              : "concrete";

      const baseH =
        style === "glass"
          ? 24 + rng() * 34
          : style === "market"
            ? 8 + rng() * 11
            : 14 + rng() * 24;

      const palette = BUILDING_TINTS[style];
      buildings.push({
        id: `${key}-b-${bIndex++}`,
        x: px,
        z: pz,
        w,
        d,
        h: baseH,
        style,
        tint: palette[Math.floor(rng() * palette.length)],
        hasRoofUnit: rng() > 0.45,
        hasPodium: style === "glass" || rng() > 0.58,
        hasBalconies: style === "concrete" && baseH >= 16,
      });

      // Sidewalk tree nearby
      if (rng() > 0.52) {
        const tx = px + (rng() > 0.5 ? w / 2 + 3 : -w / 2 - 3);
        const tz = pz + (rng() - 0.5) * 10;
        if (!isNearRoad(tx, tz, 2.5)) {
          trees.push({ x: tx, z: tz, scale: 0.8 + rng() * 0.45 });
        }
      }
    }
  }

  // Place streetlamps cleanly along main roads intersecting this chunk
  const half = CHUNK_SIZE / 2;
  for (const r of ROAD_GRID_LINES) {
    if (r >= centerX - half && r <= centerX + half) {
      for (let z = centerZ - half + 20; z < centerZ + half; z += 48) {
        if (Math.abs(z - EXPRESSWAY_Z) < EXPRESSWAY_WIDTH) continue;
        lamps.push({ x: r + MAIN_ROAD_WIDTH / 2 + 1.8, z, rotY: Math.PI });
      }
    }
    if (r >= centerZ - half && r <= centerZ + half) {
      for (let x = centerX - half + 20; x < centerX + half; x += 48) {
        lamps.push({ x, z: r - MAIN_ROAD_WIDTH / 2 - 1.8, rotY: -Math.PI / 2 });
      }
    }
  }

  return { key, cx, cz, centerX, centerZ, buildings, trees, lamps };
}
