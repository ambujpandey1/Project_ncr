"use client";

import { create } from "zustand";
import {
  DEFAULT_KEY_BINDINGS,
  PLAYER_MAX_HEALTH,
  PLAYER_MAX_STAMINA,
  VEHICLE_CATALOG,
  type CharacterId,
} from "./constants";
import type {
  AuthUserInfo,
  CameraMode,
  GameScreen,
  GameSettings,
  GraphicsPreset,
  InventoryItem,
  NotificationToast,
  OwnedVehicleRecord,
  PauseTab,
  PlayerHudSnapshot,
  SaveGamePayload,
} from "./types";
import { loadLocalSettings, saveGameToIndexedDb, saveLocalSettings } from "./storage";
import {
  DEFAULT_CUSTOM_AVATAR,
  loadCustomAvatarMeta,
  loadSavedOutfits,
  saveCustomAvatarMeta,
  saveOutfits,
  type CustomAvatarConfig,
  type SavedOutfit,
} from "@/lib/avatar/storageAdapter";
import { resetRuntimeForNewGame, runtime } from "./runtime";
import { gameAudio } from "./audio";
import { getMissionById } from "./missions/missionDefinitions";

function detectDefaultGraphics(): GraphicsPreset {
  if (typeof window === "undefined") return "medium";
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || window.innerWidth < 800;
  if (isMobile) return "low";
  const cores = navigator.hardwareConcurrency || 4;
  return cores >= 8 ? "high" : "medium";
}

const defaultSettings: GameSettings = {
  graphics: "high",
  weather: "clear",
  timeOfDay: 17.2, // Golden late-afternoon NCR skyline
  autoCycleTime: false,
  trafficDensity: 0.65,
  pedestrianDensity: 0.6,
  masterVolume: 0.65,
  sfxEnabled: true,
  showFps: false,
  showRealOsmOverlay: true,
  invertCameraY: false,
  mobileControls: "auto",
  keyBindings: { ...DEFAULT_KEY_BINDINGS },
};

const starterVehicles: OwnedVehicleRecord[] = [
  {
    id: "veh-starter-hatch",
    modelId: "ncr-swiftline",
    name: VEHICLE_CATALOG[0].name,
    color: VEHICLE_CATALOG[0].defaultColor,
    purchasedAt: new Date().toISOString(),
  },
];

interface GameStoreState {
  screen: GameScreen;
  pauseTab: PauseTab;
  mapOpen: boolean;
  authOpen: boolean;
  avatarStudioOpen: boolean;
  customAvatar: CustomAvatarConfig;
  savedOutfits: SavedOutfit[];
  activeDistrict: "s18" | "s62";
  customSkyUrl: string | null;
  weaponId: "none" | "pistol" | "carbine";
  ammo: number;
  wantedStars: number;
  loadingProgress: number;
  loadingStatus: string;
  hasExistingSave: boolean;
  cameraMode: CameraMode;
  characterId: CharacterId;

  // Player progression
  money: number;
  xp: number;
  level: number;
  health: number;
  stamina: number;
  completedMissionIds: string[];
  activeMissionId: string | null;
  missionStage: "to_start" | "to_destination";
  missionTimeRemaining: number | null;
  collectiblesFoundIds: string[];
  ownedVehicles: OwnedVehicleRecord[];
  inventory: InventoryItem[];
  properties: string[];

  // System state
  settings: GameSettings;
  user: AuthUserInfo | null;
  toasts: NotificationToast[];
  hud: PlayerHudSnapshot;

  // Actions
  setLoading: (progress: number, status: string) => void;
  setScreen: (screen: GameScreen) => void;
  setPauseTab: (tab: PauseTab) => void;
  setMapOpen: (open: boolean) => void;
  setAuthOpen: (open: boolean) => void;
  setAvatarStudioOpen: (open: boolean) => void;
  setActiveDistrict: (district: "s18" | "s62") => void;
  setCustomSkyUrl: (url: string | null) => void;
  setWeapon: (weapon: "none" | "pistol" | "carbine") => void;
  setAmmo: (ammo: number) => void;
  setWantedStars: (stars: number) => void;
  updateCustomAvatar: (partial: Partial<CustomAvatarConfig>) => void;
  addSavedOutfit: (outfit: SavedOutfit) => void;
  applySavedOutfit: (outfitId: string) => void;
  deleteSavedOutfit: (outfitId: string) => void;
  setHasExistingSave: (has: boolean) => void;
  setCharacter: (id: CharacterId) => void;
  cycleCameraMode: () => void;
  updateSettings: (partial: Partial<GameSettings>) => void;
  hydrateSettingsFromLocal: () => void;
  setUser: (user: AuthUserInfo | null) => void;
  pushToast: (message: string, tone?: NotificationToast["tone"]) => void;
  dismissToast: (id: string) => void;
  updateHud: (snapshot: Partial<PlayerHudSnapshot>) => void;
  setHealth: (val: number) => void;
  setStamina: (val: number) => void;

  // Gameplay actions
  startNewGame: () => void;
  continueGame: (save?: SaveGamePayload | null) => void;
  startMission: (missionId: string) => void;
  abandonMission: () => void;
  advanceMissionStage: () => void;
  tickMissionTimer: (dt: number) => void;
  completeMission: (missionId: string) => void;
  failMission: (reason: string) => void;
  markCollectibleFound: (id: string, label: string) => void;
  addMoney: (amount: number, xpGain?: number) => void;
  spendMoney: (amount: number) => boolean;
  buyVehicle: (modelId: OwnedVehicleRecord["modelId"], color?: string) => boolean;
  buyShopItem: (itemId: string, price: number, itemType: "consumable" | "clothing" | "property") => boolean;
  useConsumable: (itemId: string) => void;
  setVehicleColor: (vehicleId: string, color: string) => void;
  buildSavePayload: () => SaveGamePayload;
  persistLocalSave: () => Promise<void>;
  applySavePayload: (save: SaveGamePayload) => void;
}

export const useGameStore = create<GameStoreState>((set, get) => ({
  screen: "loading",
  pauseTab: "resume",
  mapOpen: false,
  authOpen: false,
  avatarStudioOpen: false,
  customAvatar: DEFAULT_CUSTOM_AVATAR,
  savedOutfits: [],
  activeDistrict: "s18",
  customSkyUrl: null,
  weaponId: "none",
  ammo: 12,
  wantedStars: 0,
  loadingProgress: 0,
  loadingStatus: "Initializing PROJECT NCR engine...",
  hasExistingSave: false,
  cameraMode: "chase",
  characterId: "arjun",

  money: 5000,
  xp: 0,
  level: 1,
  health: PLAYER_MAX_HEALTH,
  stamina: PLAYER_MAX_STAMINA,
  completedMissionIds: [],
  activeMissionId: "m1-first-steps",
  missionStage: "to_destination",
  missionTimeRemaining: null,
  collectiblesFoundIds: [],
  ownedVehicles: starterVehicles,
  inventory: [{ itemId: "chai", quantity: 2 }],
  properties: [],

  settings: defaultSettings,
  user: null,
  toasts: [],
  hud: {
    x: 0,
    y: 1.2,
    z: 18,
    heading: Math.PI,
    speedKmh: 0,
    inVehicleId: null,
    inVehicleName: null,
    inVehicleFuel: 100,
    inVehicleDamage: 0,
    headlightsOn: false,
    interactionPrompt: null,
    nearestLandmark: "Sector 18 Commercial Hub",
    fps: 60,
    activeChunks: 9,
    distanceToTarget: null,
  },

  setLoading: (progress, status) => set({ loadingProgress: progress, loadingStatus: status }),
  setScreen: (screen) => set({ screen }),
  setPauseTab: (pauseTab) => set({ pauseTab }),
  setMapOpen: (mapOpen) => set({ mapOpen }),
  setAuthOpen: (authOpen) => set({ authOpen }),
  setAvatarStudioOpen: (avatarStudioOpen) => set({ avatarStudioOpen }),
  setActiveDistrict: (district) => {
    runtime.activeDistrict = district;
    runtime.inVehicleId = null;
    if (district === "s62") {
      runtime.teleportTarget = { x: 0, y: 1.4, z: -460 };
      runtime.playerPos = { x: 0, y: 1.4, z: -460 };
      get().pushToast("Entered Noida Sector 62 & 63 IT Corridor!", "info");
    } else {
      runtime.teleportTarget = { x: 0, y: 1.4, z: 18 };
      runtime.playerPos = { x: 0, y: 1.4, z: 18 };
      get().pushToast("Returned to Noida Sector 18 Hub!", "info");
    }
    set({ activeDistrict: district });
  },
  setCustomSkyUrl: (customSkyUrl) => set({ customSkyUrl }),
  setWeapon: (weaponId) =>
    set({
      weaponId,
      ammo: weaponId === "carbine" ? 30 : weaponId === "pistol" ? 12 : 0,
    }),
  setAmmo: (ammo) => set({ ammo: Math.max(0, ammo) }),
  setWantedStars: (stars) => set({ wantedStars: Math.max(0, Math.min(5, stars)) }),
  updateCustomAvatar: (partial) =>
    set((s) => {
      const next: CustomAvatarConfig = {
        ...s.customAvatar,
        ...partial,
        updatedAt: new Date().toISOString(),
      };
      saveCustomAvatarMeta(next);
      return { customAvatar: next };
    }),
  addSavedOutfit: (outfit) =>
    set((s) => {
      const next = [...s.savedOutfits.filter((o) => o.id !== outfit.id), outfit];
      saveOutfits(next);
      return { savedOutfits: next };
    }),
  applySavedOutfit: (outfitId) => {
    const o = get().savedOutfits.find((item) => item.id === outfitId);
    if (!o) return;
    get().updateCustomAvatar({
      useCustomAvatar: true,
      shirtColor: o.shirtColor,
      pantsColor: o.pantsColor,
      shoeColor: o.shoeColor,
      hairStyle: o.hairStyle,
      hasCap: o.hasCap,
      hasSunglasses: o.hasSunglasses,
      hasBackpack: o.hasBackpack,
      hasWatch: o.hasWatch,
    });
    get().pushToast(`Equipped outfit: ${o.label}`, "success");
  },
  deleteSavedOutfit: (outfitId) =>
    set((s) => {
      const next = s.savedOutfits.filter((o) => o.id !== outfitId);
      saveOutfits(next);
      return { savedOutfits: next };
    }),
  setHasExistingSave: (hasExistingSave) => set({ hasExistingSave }),
  setCharacter: (characterId) => set({ characterId }),

  cycleCameraMode: () =>
    set((s) => ({
      cameraMode: s.cameraMode === "chase" ? "wide" : s.cameraMode === "wide" ? "hood" : "chase",
    })),

  updateSettings: (partial) =>
    set((s) => {
      const next: GameSettings = {
        ...s.settings,
        ...partial,
        keyBindings: {
          ...s.settings.keyBindings,
          ...(partial.keyBindings ?? {}),
        },
      };
      saveLocalSettings(next);
      gameAudio.setConfig(next.masterVolume, next.sfxEnabled);
      return { settings: next };
    }),

  hydrateSettingsFromLocal: () => {
    const saved = loadLocalSettings();
    const detected = detectDefaultGraphics();
    const merged: GameSettings = {
      ...defaultSettings,
      graphics: detected,
      ...(saved ?? {}),
      keyBindings: {
        ...DEFAULT_KEY_BINDINGS,
        ...(saved?.keyBindings ?? {}),
      },
    };
    gameAudio.setConfig(merged.masterVolume, merged.sfxEnabled);
    set({
      settings: merged,
      customAvatar: loadCustomAvatarMeta(),
      savedOutfits: loadSavedOutfits(),
    });
  },

  setUser: (user) => set({ user }),

  pushToast: (message, tone = "info") => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((s) => ({ toasts: [...s.toasts.slice(-3), { id, message, tone }] }));
    setTimeout(() => {
      get().dismissToast(id);
    }, 3600);
  },

  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  updateHud: (snapshot) => set((s) => ({ hud: { ...s.hud, ...snapshot } })),
  setHealth: (val) => set({ health: Math.max(0, Math.min(PLAYER_MAX_HEALTH, val)) }),
  setStamina: (val) => set({ stamina: Math.max(0, Math.min(PLAYER_MAX_STAMINA, val)) }),

  startNewGame: () => {
    resetRuntimeForNewGame();
    const m1 = getMissionById("m1-first-steps");
    if (m1) {
      runtime.gpsTarget = { x: m1.destination.x, z: m1.destination.z, label: m1.destination.label };
    }
    set({
      screen: "playing",
      pauseTab: "resume",
      mapOpen: false,
      money: 5000,
      xp: 0,
      level: 1,
      health: PLAYER_MAX_HEALTH,
      stamina: PLAYER_MAX_STAMINA,
      completedMissionIds: [],
      activeMissionId: "m1-first-steps",
      missionStage: "to_destination",
      missionTimeRemaining: null,
      collectiblesFoundIds: [],
      ownedVehicles: starterVehicles,
      inventory: [{ itemId: "chai", quantity: 2 }],
      properties: [],
    });
    gameAudio.unlock();
    gameAudio.playUiChime("mission");
    get().pushToast("Welcome to PROJECT NCR — Follow the golden beacon to Atta Market!", "info");
  },

  continueGame: (save) => {
    if (save) {
      get().applySavePayload(save);
    }
    set({ screen: "playing", pauseTab: "resume", mapOpen: false });
    gameAudio.unlock();
    gameAudio.playUiChime("click");
  },

  startMission: (missionId) => {
    const m = getMissionById(missionId);
    if (!m) return;
    const isDirect = m.id === "m1-first-steps" || Boolean(m.collectibleCount);
    const stage: "to_start" | "to_destination" = isDirect ? "to_destination" : "to_start";
    const target = stage === "to_start" ? m.start : m.destination;
    runtime.gpsTarget = { x: target.x, z: target.z, label: target.label };
    set({
      activeMissionId: m.id,
      missionStage: stage,
      missionTimeRemaining: m.timeLimitSec ?? null,
    });
    gameAudio.playUiChime("mission");
    get().pushToast(`Mission started: ${m.title}`, "info");
  },

  abandonMission: () => {
    runtime.gpsTarget = null;
    set({ activeMissionId: null, missionTimeRemaining: null, missionStage: "to_start" });
    get().pushToast("Mission abandoned.", "warning");
  },

  advanceMissionStage: () => {
    const m = getMissionById(get().activeMissionId);
    if (!m) return;
    runtime.gpsTarget = { x: m.destination.x, z: m.destination.z, label: m.destination.label };
    set({ missionStage: "to_destination" });
    gameAudio.playUiChime("coin");
    get().pushToast(`Objective updated: Head to ${m.destination.label}`, "info");
  },

  tickMissionTimer: (dt) => {
    const t = get().missionTimeRemaining;
    if (t === null || t <= 0) return;
    set({ missionTimeRemaining: Math.max(0, t - dt) });
  },

  completeMission: (missionId) => {
    const m = getMissionById(missionId);
    if (!m) return;
    const state = get();
    const alreadyDone = state.completedMissionIds.includes(missionId);
    const nextCompleted = alreadyDone
      ? state.completedMissionIds
      : [...state.completedMissionIds, missionId];
    const nextXp = state.xp + (alreadyDone ? Math.round(m.rewardXp * 0.25) : m.rewardXp);
    const nextLevel = 1 + Math.floor(nextXp / 500);
    const nextMoney = state.money + (alreadyDone ? Math.round(m.rewardMoney * 0.3) : m.rewardMoney);

    runtime.gpsTarget = null;
    set({
      completedMissionIds: nextCompleted,
      activeMissionId: null,
      missionTimeRemaining: null,
      money: nextMoney,
      xp: nextXp,
      level: nextLevel,
    });
    gameAudio.playUiChime("mission");
    get().pushToast(
      `Mission Complete: ${m.title} (+₹${(alreadyDone ? Math.round(m.rewardMoney * 0.3) : m.rewardMoney).toLocaleString("en-IN")})`,
      "success"
    );
    void get().persistLocalSave();

    // Also notify server ledger route (gracefully falls back when offline)
    fetch("/api/economy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "complete_mission", missionId }),
    }).catch(() => {});
  },

  failMission: (reason) => {
    runtime.gpsTarget = null;
    set({ activeMissionId: null, missionTimeRemaining: null });
    gameAudio.playUiChime("error");
    get().pushToast(reason, "error");
  },

  markCollectibleFound: (id, label) => {
    if (get().collectiblesFoundIds.includes(id)) return;
    runtime.collectiblesFound.add(id);
    const next = [...get().collectiblesFoundIds, id];
    set({
      collectiblesFoundIds: next,
      money: get().money + 750,
      xp: get().xp + 75,
    });
    gameAudio.playUiChime("coin");
    get().pushToast(`Collected ${label}! (+₹750)`, "success");
    void get().persistLocalSave();
  },

  addMoney: (amount, xpGain = 0) =>
    set((s) => {
      const nextXp = s.xp + xpGain;
      return {
        money: s.money + amount,
        xp: nextXp,
        level: 1 + Math.floor(nextXp / 500),
      };
    }),

  spendMoney: (amount) => {
    if (get().money < amount) {
      get().pushToast("Insufficient funds in your NCR wallet.", "error");
      gameAudio.playUiChime("error");
      return false;
    }
    set((s) => ({ money: s.money - amount }));
    return true;
  },

  buyVehicle: (modelId, color) => {
    const spec = VEHICLE_CATALOG.find((v) => v.id === modelId);
    if (!spec) return false;
    if (get().ownedVehicles.some((v) => v.modelId === modelId)) {
      get().pushToast(`You already own the ${spec.name}.`, "info");
      return false;
    }
    if (!get().spendMoney(spec.price)) return false;
    const record: OwnedVehicleRecord = {
      id: `owned-${modelId}`,
      modelId,
      name: spec.name,
      color: color ?? spec.defaultColor,
      purchasedAt: new Date().toISOString(),
    };
    set((s) => ({ ownedVehicles: [...s.ownedVehicles, record] }));
    gameAudio.playUiChime("mission");
    get().pushToast(`Purchased ${spec.name}! Added to your Garage.`, "success");
    void get().persistLocalSave();
    return true;
  },

  buyShopItem: (itemId, price, itemType) => {
    if (itemType === "property" && get().properties.includes(itemId)) {
      get().pushToast("You already own this Noida property.", "info");
      return false;
    }
    if (!get().spendMoney(price)) return false;
    if (itemType === "property") {
      set((s) => ({ properties: [...s.properties, itemId] }));
      get().pushToast("Property deed registered to your NCR profile!", "success");
    } else {
      set((s) => {
        const existing = s.inventory.find((i) => i.itemId === itemId);
        const inventory = existing
          ? s.inventory.map((i) => (i.itemId === itemId ? { ...i, quantity: i.quantity + 1 } : i))
          : [...s.inventory, { itemId, quantity: 1 }];
        return { inventory };
      });
      get().pushToast("Item added to inventory!", "success");
    }
    gameAudio.playUiChime("coin");
    void get().persistLocalSave();
    return true;
  },

  useConsumable: (itemId) => {
    const inv = get().inventory.find((i) => i.itemId === itemId);
    if (!inv || inv.quantity <= 0) return;
    if (itemId === "chai") {
      get().setStamina(get().stamina + 25);
      get().pushToast("Cutting Chai boosted stamina (+25).", "success");
    } else if (itemId === "medkit") {
      get().setHealth(get().health + 60);
      get().pushToast("First-Aid Kit restored health (+60).", "success");
    } else if (itemId === "fuel-can" && runtime.inVehicleId) {
      const v = runtime.vehicles.get(runtime.inVehicleId);
      if (v) v.fuel = Math.min(100, v.fuel + 40);
      get().pushToast("Added +40% reserve fuel.", "success");
    } else if (itemId === "fuel-can") {
      get().pushToast("Enter a vehicle to pour the reserve fuel can.", "warning");
      return;
    }
    set((s) => ({
      inventory: s.inventory
        .map((i) => (i.itemId === itemId ? { ...i, quantity: i.quantity - 1 } : i))
        .filter((i) => i.quantity > 0),
    }));
    gameAudio.playUiChime("coin");
  },

  setVehicleColor: (vehicleId, color) => {
    set((s) => ({
      ownedVehicles: s.ownedVehicles.map((v) => (v.id === vehicleId ? { ...v, color } : v)),
    }));
    const live = runtime.vehicles.get(vehicleId);
    if (live) live.color = color;
    // Also tint matching model in world
    for (const [, v] of runtime.vehicles) {
      if (v.id === vehicleId || vehicleId.endsWith(v.modelId)) {
        v.color = color;
      }
    }
    void get().persistLocalSave();
  },

  buildSavePayload: () => {
    const s = get();
    return {
      version: 1,
      characterId: s.characterId,
      money: s.money,
      xp: s.xp,
      level: s.level,
      health: s.health,
      stamina: s.stamina,
      position: { ...runtime.playerPos },
      rotationY: runtime.playerHeading,
      completedMissionIds: s.completedMissionIds,
      activeMissionId: s.activeMissionId,
      ownedVehicles: s.ownedVehicles,
      inventory: s.inventory,
      properties: s.properties,
      lastSavedAt: new Date().toISOString(),
    };
  },

  persistLocalSave: async () => {
    const payload = get().buildSavePayload();
    const ok = await saveGameToIndexedDb(payload);
    if (ok) set({ hasExistingSave: true });

    // Automatically mirror position/state checkpoint to Cloud Firestore when signed in
    const activeUser = get().user;
    if (activeUser?.isCloud) {
      runtime.cloudSyncStatus = "syncing";
      import("@/lib/firebase/service")
        .then(({ saveGameToCloud }) => saveGameToCloud(activeUser.uid, payload))
        .then(() => {
          runtime.cloudSyncStatus = "synced";
        })
        .catch(() => {
          runtime.cloudSyncStatus = "error";
        });
    } else {
      runtime.cloudSyncStatus = "local";
    }
  },

  applySavePayload: (save) => {
    runtime.playerPos = { ...save.position };
    runtime.playerHeading = save.rotationY;
    runtime.cameraYaw = save.rotationY;
    runtime.teleportTarget = { ...save.position };
    const m = getMissionById(save.activeMissionId);
    if (m) {
      runtime.gpsTarget = { x: m.destination.x, z: m.destination.z, label: m.destination.label };
    }
    set({
      characterId: save.characterId,
      money: save.money,
      xp: save.xp,
      level: save.level,
      health: save.health,
      stamina: save.stamina,
      completedMissionIds: save.completedMissionIds,
      activeMissionId: save.activeMissionId,
      ownedVehicles: save.ownedVehicles.length ? save.ownedVehicles : starterVehicles,
      inventory: save.inventory,
      properties: save.properties ?? [],
      hasExistingSave: true,
    });
  },
}));
