import type { Vec3 } from "./types";

/**
 * High-frequency mutable simulation state shared between R3F systems
 * (Player, Vehicles, Traffic, Pedestrians, Camera, Minimap).
 * Keeping this outside Zustand prevents 60fps React re-renders.
 */
export interface MobileInputState {
  moveX: number; // -1..1
  moveY: number; // -1..1 (positive = forward)
  lookDeltaX: number;
  lookDeltaY: number;
  jump: boolean;
  sprint: boolean;
  crouch: boolean;
  accelerate: boolean;
  brake: boolean;
  steer: number; // -1..1
  handbrake: boolean;
}

export interface LiveVehicleState {
  id: string;
  modelId: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
  speedMs: number;
  fuel: number;
  damage: number;
  headlightsOn: boolean;
  braking: boolean;
  color: string;
  name: string;
  resetRequested: boolean;
}

export interface RuntimeSimulation {
  playerPos: Vec3;
  playerVel: Vec3;
  playerHeading: number; // radians, 0 faces +Z
  cameraYaw: number;
  cameraPitch: number;
  isGrounded: boolean;
  isMoving: boolean;
  isSprinting: boolean;
  isCrouching: boolean;
  inVehicleId: string | null;
  nearestVehicleId: string | null;
  nearestVehicleName: string | null;
  interactionPrompt: string | null;
  vehicles: Map<string, LiveVehicleState>;
  mobile: MobileInputState;
  pressedKeys: Set<string>;
  gpsTarget: { x: number; z: number; label: string } | null;
  collectiblesFound: Set<string>;
  activeChunks: number;
  fps: number;
  lastChunkKey: string;
  teleportTarget: Vec3 | null;
  hornPulse: number;
  hornTimestamp: number;
  hornPos: Vec3;
  trafficSignalNS: "green" | "yellow" | "red";
  trafficSignalEW: "green" | "yellow" | "red";
  cloudSyncStatus: "local" | "syncing" | "synced" | "error";
  fireRequested: boolean;
  reloadRequested: boolean;
  lastCrimeTime: number;
  activeDistrict: "s18" | "s62";
}

export const runtime: RuntimeSimulation = {
  playerPos: { x: 0, y: 1.2, z: 18 },
  playerVel: { x: 0, y: 0, z: 0 },
  playerHeading: Math.PI,
  cameraYaw: Math.PI,
  cameraPitch: 0.32,
  isGrounded: true,
  isMoving: false,
  isSprinting: false,
  isCrouching: false,
  inVehicleId: null,
  nearestVehicleId: null,
  nearestVehicleName: null,
  interactionPrompt: null,
  vehicles: new Map(),
  mobile: {
    moveX: 0,
    moveY: 0,
    lookDeltaX: 0,
    lookDeltaY: 0,
    jump: false,
    sprint: false,
    crouch: false,
    accelerate: false,
    brake: false,
    steer: 0,
    handbrake: false,
  },
  pressedKeys: new Set(),
  gpsTarget: null,
  collectiblesFound: new Set(),
  activeChunks: 0,
  fps: 60,
  lastChunkKey: "",
  teleportTarget: null,
  hornPulse: 0,
  hornTimestamp: 0,
  hornPos: { x: 0, y: 0, z: 0 },
  trafficSignalNS: "green",
  trafficSignalEW: "red",
  cloudSyncStatus: "local",
  fireRequested: false,
  reloadRequested: false,
  lastCrimeTime: 0,
  activeDistrict: "s18",
};

export function resetRuntimeForNewGame() {
  runtime.playerPos = { x: 0, y: 1.2, z: 18 };
  runtime.playerVel = { x: 0, y: 0, z: 0 };
  runtime.playerHeading = Math.PI;
  runtime.cameraYaw = Math.PI;
  runtime.cameraPitch = 0.32;
  runtime.inVehicleId = null;
  runtime.nearestVehicleId = null;
  runtime.nearestVehicleName = null;
  runtime.interactionPrompt = null;
  runtime.collectiblesFound.clear();
  runtime.teleportTarget = { x: 0, y: 1.2, z: 18 };
}
