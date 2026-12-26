import type { LandmarkData } from "../types";
import { latLonToLocal } from "./geo";

interface RawLandmark {
  id: string;
  name: string;
  sector: string;
  category: LandmarkData["category"];
  lat: number;
  lon: number;
  /** Offset used ONLY inside the compressed 1.5km core arena so players can drive between iconic spots quickly. */
  coreOffset?: { x: number; z: number };
  accuracy: "mapped" | "procedural";
  description: string;
  playableCore: boolean;
  footprint?: { w: number; d: number; h: number };
  color?: string;
}

/**
 * Real-world Noida landmark coordinates (WGS84, OpenStreetMap compatible attribution).
 * The playable 1.5km x 1.5km Sector 18 hub uses scaled positions for iconic core sites
 * while preserving exact real lat/lon metadata for the city map and OSM import pipeline.
 */
const RAW_LANDMARKS: RawLandmark[] = [
  {
    id: "sector-18",
    name: "Sector 18 Commercial Hub",
    sector: "Sector 18",
    category: "market",
    lat: 28.5708,
    lon: 77.326,
    coreOffset: { x: 0, z: 0 },
    accuracy: "mapped",
    description: "Central plaza, commercial towers, and metro interchange.",
    playableCore: true,
  },
  {
    id: "atta-market",
    name: "Atta Market",
    sector: "Sector 18",
    category: "market",
    lat: 28.5718,
    lon: 77.3265,
    coreOffset: { x: 58, z: -76 },
    accuracy: "mapped",
    description: "Bustling street bazaar with vibrant storefronts and foot traffic.",
    playableCore: true,
    footprint: { w: 46, d: 28, h: 11 },
    color: "#d97706",
  },
  {
    id: "dlf-mall",
    name: "DLF Mall of India",
    sector: "Sector 18",
    category: "mall",
    lat: 28.5672,
    lon: 77.321,
    coreOffset: { x: -160, z: 125 },
    accuracy: "mapped",
    description: "Iconic glass-fronted mega mall landmark with neon facade.",
    playableCore: true,
    footprint: { w: 92, d: 52, h: 28 },
    color: "#0ea5e9",
  },
  {
    id: "gip-mall",
    name: "The Great India Place",
    sector: "Sector 38A",
    category: "mall",
    lat: 28.5676,
    lon: 77.326,
    coreOffset: { x: 145, z: 135 },
    accuracy: "mapped",
    description: "Sprawling entertainment and shopping complex in Sector 38A.",
    playableCore: true,
    footprint: { w: 76, d: 44, h: 22 },
    color: "#e11d48",
  },
  {
    id: "metro-s18",
    name: "Noida Sector 18 Metro",
    sector: "Sector 18",
    category: "metro",
    lat: 28.5707,
    lon: 77.3261,
    coreOffset: { x: 0, z: -135 },
    accuracy: "mapped",
    description: "Elevated Blue Line metro station and concrete viaduct.",
    playableCore: true,
    footprint: { w: 72, d: 18, h: 16 },
    color: "#2563eb",
  },
  {
    id: "botanical-garden",
    name: "Botanical Garden",
    sector: "Sector 38",
    category: "park",
    lat: 28.5641,
    lon: 77.334,
    coreOffset: { x: 255, z: 180 },
    accuracy: "mapped",
    description: "Lush urban green zone and major metro transit interchange.",
    playableCore: true,
    footprint: { w: 80, d: 80, h: 2 },
    color: "#16a34a",
  },
  {
    id: "film-city",
    name: "Noida Film City",
    sector: "Sector 16A",
    category: "film",
    lat: 28.5688,
    lon: 77.314,
    coreOffset: { x: -245, z: -12 },
    accuracy: "mapped",
    description: "Media studios and broadcast campus near the DND approach.",
    playableCore: true,
    footprint: { w: 58, d: 38, h: 20 },
    color: "#7c3aed",
  },
  {
    id: "fuel-s18",
    name: "NCR Fuel & EV Station",
    sector: "Sector 18",
    category: "fuel",
    lat: 28.5698,
    lon: 77.3238,
    coreOffset: { x: -82, z: 54 },
    accuracy: "procedural",
    description: "Drive up here to refuel or repair your vehicle.",
    playableCore: true,
    footprint: { w: 22, d: 16, h: 6 },
    color: "#10b981",
  },
  {
    id: "hospital-kailash",
    name: "Sector 27 Medical Center",
    sector: "Sector 27",
    category: "hospital",
    lat: 28.5738,
    lon: 77.3324,
    coreOffset: { x: 175, z: -165 },
    accuracy: "mapped",
    description: "Emergency healthcare center serving central Noida.",
    playableCore: true,
    footprint: { w: 42, d: 30, h: 22 },
    color: "#f8fafc",
  },
  {
    id: "police-s20",
    name: "Sector 20 Traffic Post",
    sector: "Sector 20",
    category: "police",
    lat: 28.5761,
    lon: 77.3233,
    coreOffset: { x: -165, z: -185 },
    accuracy: "mapped",
    description: "Traffic police command post keeping Noida roads safe.",
    playableCore: true,
    footprint: { w: 30, d: 22, h: 12 },
    color: "#1d4ed8",
  },
  {
    id: "noida-expressway",
    name: "Noida–Greater Noida Expressway",
    sector: "Expressway",
    category: "highway",
    lat: 28.545,
    lon: 77.345,
    coreOffset: { x: 0, z: 295 },
    accuracy: "mapped",
    description: "High-speed multi-lane arterial corridor linking Noida South.",
    playableCore: true,
  },
  {
    id: "dnd-flyway",
    name: "DND Flyway Approach",
    sector: "Sector 16A",
    category: "highway",
    lat: 28.5685,
    lon: 77.295,
    coreOffset: { x: -340, z: 0 },
    accuracy: "mapped",
    description: "Riverfront toll corridor connecting Noida to Delhi.",
    playableCore: true,
  },
  // Extended city map sectors (real coordinates, procedural distant representation)
  { id: "sector-15", name: "Sector 15 Metro", sector: "Sector 15", category: "metro", lat: 28.5847, lon: 77.3118, accuracy: "mapped", description: "Blue Line gateway near the Delhi border.", playableCore: false },
  { id: "sector-16", name: "Sector 16 Corporate", sector: "Sector 16", category: "office", lat: 28.5784, lon: 77.3175, accuracy: "mapped", description: "Office district beside the metro viaduct.", playableCore: false },
  { id: "sector-37", name: "Sector 37 Stand", sector: "Sector 37", category: "metro", lat: 28.5625, lon: 77.3433, accuracy: "mapped", description: "Major transit junction connecting Sector 18 and Expressway.", playableCore: false },
  { id: "sector-50", name: "Sector 50 Market", sector: "Sector 50", category: "residential", lat: 28.5718, lon: 77.3618, accuracy: "mapped", description: "Upscale residential towers and neighborhood market.", playableCore: false },
  { id: "sector-51", name: "Sector 51 Metro", sector: "Sector 51", category: "metro", lat: 28.5798, lon: 77.3665, accuracy: "mapped", description: "Aqua Line interchange corridor.", playableCore: false },
  { id: "sector-52", name: "Sector 52 Hub", sector: "Sector 52", category: "metro", lat: 28.5818, lon: 77.3631, accuracy: "mapped", description: "Interchange between Blue and Aqua metro lines.", playableCore: false },
  { id: "city-centre", name: "Noida City Centre", sector: "Sector 32", category: "metro", lat: 28.5747, lon: 77.356, accuracy: "mapped", description: "Commercial hub and transit terminal.", playableCore: false },
  { id: "sector-62", name: "Sector 62 IT Park", sector: "Sector 62", category: "office", lat: 28.6279, lon: 77.3649, coreOffset: { x: -72, z: -490 }, accuracy: "mapped", description: "Major technology and corporate campus district backed by real OSM chunks.", playableCore: true },
  { id: "sector-63", name: "Sector 63 Road (Brandconn Spot)", sector: "Sector 63", category: "office", lat: 28.6211526, lon: 77.3796892, coreOffset: { x: 74, z: -460 }, accuracy: "mapped", description: "Real Sector 63 Road corridor (heading 257.7° W) backed by OpenStreetMap chunks.", playableCore: true },
  { id: "sector-75", name: "Sector 75 Societies", sector: "Sector 75", category: "residential", lat: 28.571, lon: 77.384, accuracy: "mapped", description: "High-rise residential skyline of central Noida.", playableCore: false },
  { id: "sector-76", name: "Sector 76 Metro", sector: "Sector 76", category: "metro", lat: 28.5675, lon: 77.387, accuracy: "mapped", description: "Aqua Line station serving central high-rises.", playableCore: false },
  { id: "sector-78", name: "Sector 78 Residences", sector: "Sector 78", category: "residential", lat: 28.564, lon: 77.392, accuracy: "mapped", description: "Modern gated societies and sports parks.", playableCore: false },
  { id: "sector-104", name: "Sector 104 Boulevard", sector: "Sector 104", category: "market", lat: 28.5405, lon: 77.3672, accuracy: "mapped", description: "Dining and boutique street along Hazipur.", playableCore: false },
  { id: "sector-125", name: "Sector 125 Campus", sector: "Sector 125", category: "office", lat: 28.5446, lon: 77.333, accuracy: "mapped", description: "University and media buildings along the Expressway.", playableCore: false },
  { id: "sector-126", name: "Sector 126 Tech Hub", sector: "Sector 126", category: "office", lat: 28.5356, lon: 77.3446, accuracy: "mapped", description: "Corporate glass towers beside Noida Expressway.", playableCore: false },
  { id: "sector-137", name: "Sector 137 Metro", sector: "Sector 137", category: "residential", lat: 28.5048, lon: 77.4106, accuracy: "mapped", description: "Expressway IT and residential cluster.", playableCore: false },
  { id: "sector-142", name: "Sector 142 IT Zone", sector: "Sector 142", category: "office", lat: 28.499, lon: 77.412, accuracy: "mapped", description: "SEZ office parks and Aqua Line stop.", playableCore: false },
  { id: "sector-150", name: "Sector 150 Green Belt", sector: "Sector 150", category: "park", lat: 28.4312, lon: 77.486, accuracy: "mapped", description: "Low-density green sector with sports complexes.", playableCore: false },
];

export const NOIDA_LANDMARKS: LandmarkData[] = RAW_LANDMARKS.map((lm) => {
  const realLocal = latLonToLocal(lm.lat, lm.lon);
  return {
    id: lm.id,
    name: lm.name,
    sector: lm.sector,
    category: lm.category,
    lat: lm.lat,
    lon: lm.lon,
    x: lm.coreOffset ? lm.coreOffset.x : realLocal.x,
    z: lm.coreOffset ? lm.coreOffset.z : realLocal.z,
    accuracy: lm.accuracy,
    description: lm.description,
    playableCore: lm.playableCore,
    footprint: lm.footprint,
    color: lm.color,
  };
});

export const CORE_LANDMARKS = NOIDA_LANDMARKS.filter((l) => l.playableCore);

/** Main road grid lines inside the core playable 1.5km x 1.5km Noida corridor (in meters). */
export const ROAD_GRID_LINES = [-500, -250, -125, 0, 125, 250, 500];
export const MAIN_ROAD_WIDTH = 14;
export const EXPRESSWAY_Z = 295;
export const EXPRESSWAY_WIDTH = 26;
export const METRO_VIADUCT_Z = -135;

/** Hidden collectibles placed across the playable Sector 18 corridor. */
export const HIDDEN_COLLECTIBLES = [
  { id: "orb-1", x: 58, z: -56, label: "Atta Market Token" },
  { id: "orb-2", x: -160, z: 90, label: "Mall Plaza Token" },
  { id: "orb-3", x: 145, z: 98, label: "GIP Courtyard Token" },
  { id: "orb-4", x: 255, z: 180, label: "Botanical Token" },
  { id: "orb-5", x: -245, z: 18, label: "Film City Token" },
];

/** Initial parked drivable vehicles in the Sector 18 core. */
export const INITIAL_WORLD_VEHICLES = [
  {
    id: "veh-starter-hatch",
    modelId: "ncr-swiftline" as const,
    color: "#f8fafc",
    position: { x: 14, y: 0.7, z: 8 },
    rotationY: -Math.PI / 2,
    owned: true,
  },
  {
    id: "veh-sector18-sedan",
    modelId: "noida-vectra" as const,
    color: "#0284c7",
    position: { x: -24, y: 0.7, z: -6 },
    rotationY: Math.PI / 2,
    owned: false,
  },
  {
    id: "veh-expressway-suv",
    modelId: "expressway-titan" as const,
    color: "#dc2626",
    position: { x: -120, y: 0.85, z: 96 },
    rotationY: 0,
    owned: false,
  },
  {
    id: "veh-auto-s18",
    modelId: "ncr-auto" as const,
    color: "#16a34a",
    position: { x: 22, y: 0.75, z: -26 },
    rotationY: Math.PI,
    owned: false,
  },
  {
    id: "veh-bike-atta",
    modelId: "metropulse-bike" as const,
    color: "#f97316",
    position: { x: 42, y: 0.65, z: -50 },
    rotationY: -Math.PI / 3,
    owned: false,
  },
  {
    id: "veh-bus-metro",
    modelId: "noida-bus" as const,
    color: "#2563eb",
    position: { x: -34, y: 1.35, z: -110 },
    rotationY: Math.PI / 2,
    owned: false,
  },
  {
    id: "veh-sports-mall",
    modelId: "ncr-sports" as const,
    color: "#eab308",
    position: { x: -162, y: 0.65, z: 74 },
    rotationY: Math.PI / 2,
    owned: false,
  },
  {
    id: "veh-truck-expressway",
    modelId: "ncr-truck" as const,
    color: "#ea580c",
    position: { x: 96, y: 1.3, z: 274 },
    rotationY: -Math.PI / 2,
    owned: false,
  },
  {
    id: "veh-s62-bike",
    modelId: "metropulse-bike" as const,
    color: "#f97316",
    position: { x: 12, y: 0.65, z: -458 },
    rotationY: 0,
    owned: false,
  },
  {
    id: "veh-s63-auto",
    modelId: "ncr-auto" as const,
    color: "#16a34a",
    position: { x: -16, y: 0.75, z: -472 },
    rotationY: Math.PI / 2,
    owned: false,
  },
  {
    id: "veh-s62-sports",
    modelId: "ncr-sports" as const,
    color: "#dc2626",
    position: { x: -46, y: 0.65, z: -492 },
    rotationY: 0,
    owned: false,
  },
];

/** Major signalized intersections in the playable core. */
export const SIGNAL_INTERSECTIONS = [
  { x: 0, z: 0 },
  { x: -125, z: 0 },
  { x: 125, z: 0 },
  { x: 0, z: -125 },
  { x: 0, z: 125 },
  { x: -125, z: 125 },
  { x: 125, z: 125 },
];

export function getNearestLandmark(x: number, z: number): LandmarkData {
  let best = CORE_LANDMARKS[0];
  let bestDist = Infinity;
  for (const lm of CORE_LANDMARKS) {
    const d = Math.hypot(lm.x - x, lm.z - z);
    if (d < bestDist) {
      bestDist = d;
      best = lm;
    }
  }
  return best;
}
