import type { CharacterId, KeyBindingAction, VehicleModelId } from "./constants";

export type GameScreen = "loading" | "menu" | "playing" | "paused";
export type GraphicsPreset = "low" | "medium" | "high" | "ultra";
export type WeatherMode = "clear" | "cloudy" | "rain";
export type CameraMode = "chase" | "wide" | "hood";
export type PauseTab = "resume" | "missions" | "inventory" | "vehicles" | "settings";

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface KeyBindings {
  forward: string;
  backward: string;
  left: string;
  right: string;
  jump: string;
  sprint: string;
  crouch: string;
  interact: string;
  enterExit: string;
  camera: string;
  resetVehicle: string;
  horn: string;
  lights: string;
  map: string;
  pause: string;
}

export interface GameSettings {
  graphics: GraphicsPreset;
  weather: WeatherMode;
  timeOfDay: number; // 0..24 hours
  autoCycleTime: boolean;
  trafficDensity: number; // 0..1
  pedestrianDensity: number; // 0..1
  masterVolume: number; // 0..1
  sfxEnabled: boolean;
  showFps: boolean;
  showRealOsmOverlay: boolean;
  invertCameraY: boolean;
  mobileControls: "auto" | "on" | "off";
  keyBindings: KeyBindings;
}

export interface LandmarkData {
  id: string;
  name: string;
  sector: string;
  category:
    | "mall"
    | "market"
    | "metro"
    | "park"
    | "highway"
    | "film"
    | "hospital"
    | "police"
    | "fuel"
    | "office"
    | "residential";
  lat: number;
  lon: number;
  x: number;
  z: number;
  accuracy: "mapped" | "procedural";
  description: string;
  playableCore: boolean;
  footprint?: { w: number; d: number; h: number };
  color?: string;
}

export interface VehicleInstanceState {
  id: string;
  modelId: VehicleModelId;
  color: string;
  position: Vec3;
  rotationY: number;
  fuel: number;
  damage: number; // 0..100
  headlightsOn: boolean;
  owned: boolean;
}

export interface MissionCheckpoint {
  x: number;
  z: number;
  radius: number;
  label: string;
}

export type MissionStatus = "locked" | "available" | "active" | "completed" | "failed";

export interface MissionDefinition {
  id: string;
  title: string;
  description: string;
  category: "story" | "driving" | "delivery" | "taxi" | "exploration" | "challenge";
  start: MissionCheckpoint;
  destination: MissionCheckpoint;
  waypoints?: MissionCheckpoint[];
  requireVehicle?: boolean;
  timeLimitSec?: number;
  rewardMoney: number;
  rewardXp: number;
  requiresMissionId?: string;
  collectibleCount?: number;
}

export interface InventoryItem {
  itemId: string;
  quantity: number;
}

export interface PlayerHudSnapshot {
  x: number;
  y: number;
  z: number;
  heading: number;
  speedKmh: number;
  inVehicleId: string | null;
  inVehicleName: string | null;
  inVehicleFuel: number;
  inVehicleDamage: number;
  headlightsOn: boolean;
  interactionPrompt: string | null;
  nearestLandmark: string;
  fps: number;
  activeChunks: number;
  distanceToTarget: number | null;
}

export interface OwnedVehicleRecord {
  id: string;
  modelId: VehicleModelId;
  name: string;
  color: string;
  purchasedAt: string;
}

export interface AuthUserInfo {
  uid: string;
  displayName: string;
  email: string;
  isCloud: boolean;
}

export interface SaveGamePayload {
  version: number;
  characterId: CharacterId;
  money: number;
  xp: number;
  level: number;
  health: number;
  stamina: number;
  position: Vec3;
  rotationY: number;
  completedMissionIds: string[];
  activeMissionId: string | null;
  ownedVehicles: OwnedVehicleRecord[];
  inventory: InventoryItem[];
  properties: string[];
  lastSavedAt: string;
}

export type RemappableAction = KeyBindingAction;

export interface NotificationToast {
  id: string;
  message: string;
  tone: "info" | "success" | "warning" | "error";
}
