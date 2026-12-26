export const GAME_NAME = "PROJECT NCR";
export const GAME_TAGLINE = "Explore. Drive. Work. Earn. Build Your Empire.";
export const GAME_REGION = "Noida & National Capital Region";
export const GAME_VERSION = "0.6.0";

/** World origin anchored at Noida Sector 18 (real WGS84 coordinates). */
export const WORLD_ORIGIN_LAT = 28.5708;
export const WORLD_ORIGIN_LON = 77.326;

/** Chunk streaming configuration (meters). */
export const CHUNK_SIZE = 250;
export const DEFAULT_LOAD_RADIUS_CHUNKS = 2;
export const PLAYABLE_HALF_EXTENT = 750; // 1.5km x 1.5km detailed core corridor

/** Player physics & movement constants (meters / seconds). */
export const PLAYER_CAPSULE_HALF_HEIGHT = 0.55;
export const PLAYER_CAPSULE_RADIUS = 0.34;
export const PLAYER_WALK_SPEED = 5.4;
export const PLAYER_SPRINT_SPEED = 9.6;
export const PLAYER_CROUCH_SPEED = 2.8;
export const PLAYER_JUMP_SPEED = 6.4;
export const PLAYER_MAX_STAMINA = 100;
export const PLAYER_MAX_HEALTH = 100;

/** Default control bindings (remappable in Settings). */
export const DEFAULT_KEY_BINDINGS = {
  forward: "KeyW",
  backward: "KeyS",
  left: "KeyA",
  right: "KeyD",
  jump: "Space",
  sprint: "ShiftLeft",
  crouch: "ControlLeft",
  interact: "KeyF",
  enterExit: "KeyE",
  camera: "KeyC",
  resetVehicle: "KeyR",
  horn: "KeyH",
  lights: "KeyL",
  map: "KeyM",
  pause: "Escape",
} as const;

export type KeyBindingAction = keyof typeof DEFAULT_KEY_BINDINGS;

/** Character roster (original characters for PROJECT NCR). */
export const CHARACTER_ROSTER = [
  {
    id: "arjun",
    name: "Arjun Verma",
    role: "Street Courier",
    origin: "Sector 18, Noida",
    jacketColor: "#f59e0b",
    pantsColor: "#1e293b",
    skinColor: "#c88a5b",
    hairColor: "#18181b",
    accentColor: "#0f172a",
    bio: "Fast on his feet and knows every lane behind Atta Market.",
  },
  {
    id: "meera",
    name: "Meera Nair",
    role: "Tech Freelancer",
    origin: "Sector 62, Noida",
    jacketColor: "#0ea5e9",
    pantsColor: "#334155",
    skinColor: "#d3976c",
    hairColor: "#231709",
    accentColor: "#e2e8f0",
    bio: "Night driver building a logistics network across the Expressway.",
  },
  {
    id: "kabir",
    name: "Kabir Singh",
    role: "Fleet Driver",
    origin: "Sector 50, Noida",
    jacketColor: "#dc2626",
    pantsColor: "#1f2937",
    skinColor: "#be7d4d",
    hairColor: "#141414",
    accentColor: "#f8fafc",
    bio: "Calm under traffic pressure from DND Flyway to Botanical Garden.",
  },
] as const;

export type CharacterId = (typeof CHARACTER_ROSTER)[number]["id"];

/** Original vehicle catalog for PROJECT NCR. */
export const VEHICLE_CATALOG = [
  {
    id: "ncr-swiftline",
    name: "NCR SwiftLine",
    category: "hatchback",
    price: 0,
    topSpeedKmh: 128,
    maxSpeedMs: 35.5,
    accel: 16.5,
    brake: 26,
    steerSpeed: 2.35,
    defaultColor: "#f8fafc",
    accentColor: "#f59e0b",
    length: 4.1,
    width: 1.85,
    height: 1.48,
    wheelRadius: 0.34,
    seats: 4,
    fuelCapacity: 42,
    description: "Nimble city hatchback built for Atta Market turns.",
  },
  {
    id: "noida-vectra",
    name: "Noida Vectra S",
    category: "sedan",
    price: 45000,
    topSpeedKmh: 168,
    maxSpeedMs: 46.6,
    accel: 21,
    brake: 30,
    steerSpeed: 2.1,
    defaultColor: "#0284c7",
    accentColor: "#e2e8f0",
    length: 4.65,
    width: 1.92,
    height: 1.42,
    wheelRadius: 0.36,
    seats: 4,
    fuelCapacity: 52,
    description: "Balanced executive sedan tuned for DND & Sector 62 runs.",
  },
  {
    id: "expressway-titan",
    name: "Expressway Titan X",
    category: "suv",
    price: 95000,
    topSpeedKmh: 185,
    maxSpeedMs: 51.4,
    accel: 22.5,
    brake: 31,
    steerSpeed: 1.85,
    defaultColor: "#dc2626",
    accentColor: "#1e293b",
    length: 4.9,
    width: 2.12,
    height: 1.84,
    wheelRadius: 0.44,
    seats: 6,
    fuelCapacity: 68,
    description: "Commanding NCR SUV ready for Noida Expressway sprints.",
  },
  {
    id: "ncr-auto",
    name: "NCR Green Auto",
    category: "auto",
    price: 18000,
    topSpeedKmh: 76,
    maxSpeedMs: 21.1,
    accel: 13.5,
    brake: 24,
    steerSpeed: 3.1,
    defaultColor: "#16a34a",
    accentColor: "#facc15",
    length: 2.75,
    width: 1.38,
    height: 1.72,
    wheelRadius: 0.25,
    seats: 3,
    fuelCapacity: 24,
    description: "Iconic green-and-yellow 3-wheeler built for tight Atta Market lanes.",
  },
  {
    id: "metropulse-bike",
    name: "MetroPulse 250",
    category: "motorcycle",
    price: 32000,
    topSpeedKmh: 156,
    maxSpeedMs: 43.3,
    accel: 26,
    brake: 32,
    steerSpeed: 2.95,
    defaultColor: "#f97316",
    accentColor: "#0f172a",
    length: 2.1,
    width: 0.82,
    height: 1.18,
    wheelRadius: 0.31,
    seats: 2,
    fuelCapacity: 15,
    description: "Quick commuter street bike built for slicing through NCR traffic.",
  },
  {
    id: "noida-bus",
    name: "Noida Rapid Bus",
    category: "bus",
    price: 165000,
    topSpeedKmh: 102,
    maxSpeedMs: 28.3,
    accel: 9.5,
    brake: 20,
    steerSpeed: 1.25,
    defaultColor: "#2563eb",
    accentColor: "#f8fafc",
    length: 8.8,
    width: 2.48,
    height: 2.85,
    wheelRadius: 0.5,
    seats: 36,
    fuelCapacity: 180,
    description: "Low-floor NCR transit bus connecting Sector 18 Metro & Expressway.",
  },
  {
    id: "ncr-sports",
    name: "NCR Apex GT",
    category: "sports",
    price: 220000,
    topSpeedKmh: 245,
    maxSpeedMs: 68.0,
    accel: 30,
    brake: 38,
    steerSpeed: 2.5,
    defaultColor: "#eab308",
    accentColor: "#18181b",
    length: 4.55,
    width: 2.02,
    height: 1.18,
    wheelRadius: 0.35,
    seats: 2,
    fuelCapacity: 58,
    description: "Low-slung twin-turbo coupe built for midnight Noida Expressway runs.",
  },
  {
    id: "ncr-truck",
    name: "Yamuna Cargo 16T",
    category: "truck",
    price: 140000,
    topSpeedKmh: 88,
    maxSpeedMs: 24.4,
    accel: 8.5,
    brake: 19,
    steerSpeed: 1.18,
    defaultColor: "#ea580c",
    accentColor: "#0f766e",
    length: 7.4,
    width: 2.42,
    height: 2.75,
    wheelRadius: 0.48,
    seats: 2,
    fuelCapacity: 210,
    description: "Decorated highway freight carrier built for heavy NCR logistics.",
  },
] as const;

export type VehicleModelId = (typeof VEHICLE_CATALOG)[number]["id"];

export const SHOP_ITEMS = [
  { id: "chai", name: "Cutting Chai", price: 40, effect: "+25 Stamina", type: "consumable" as const },
  { id: "medkit", name: "First-Aid Kit", price: 250, effect: "+60 Health", type: "consumable" as const },
  { id: "fuel-can", name: "Reserve Fuel Can", price: 350, effect: "+40% Fuel", type: "consumable" as const },
  { id: "sunglasses", name: "NCR Aviators", price: 1200, effect: "Style Gear", type: "clothing" as const },
  { id: "jacket-gold", name: "Sector 18 Bomber", price: 3500, effect: "Style Gear", type: "clothing" as const },
  { id: "studio-s18", name: "Sector 18 Micro Studio", price: 150000, effect: "Property Deed", type: "property" as const },
  { id: "flat-s50", name: "Sector 50 Residence", price: 320000, effect: "Property Deed", type: "property" as const },
];
