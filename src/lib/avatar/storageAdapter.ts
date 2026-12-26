/**
 * Storage-free Avatar & Outfit Types + IndexedDB Binary GLB Storage Adapter
 * (Does NOT require paid Firebase Storage; stores metadata in Firestore/IndexedDB
 * and large GLB meshes locally in IndexedDB or an optional external free URL.)
 */
export type HairStyleId = "short" | "spiky" | "long" | "bun" | "buzz";

export interface CustomAvatarConfig {
  useCustomAvatar: boolean;
  name: string;
  hairStyle: HairStyleId;
  hairColor: string;
  skinColor: string;
  shirtColor: string;
  pantsColor: string;
  shoeColor: string;
  hasCap: boolean;
  hasSunglasses: boolean;
  hasBackpack: boolean;
  hasWatch: boolean;
  customGlbUrl: string | null;
  customGlbName: string | null;
  consentGranted: boolean;
  updatedAt: string;
}

export interface SavedOutfit {
  id: string;
  label: string;
  shirtColor: string;
  pantsColor: string;
  shoeColor: string;
  hairStyle: HairStyleId;
  hasCap: boolean;
  hasSunglasses: boolean;
  hasBackpack: boolean;
  hasWatch: boolean;
}

export const DEFAULT_CUSTOM_AVATAR: CustomAvatarConfig = {
  useCustomAvatar: false,
  name: "My NCR Avatar",
  hairStyle: "short",
  hairColor: "#1a1a1a",
  skinColor: "#c88a5b",
  shirtColor: "#f59e0b",
  pantsColor: "#1e293b",
  shoeColor: "#f8fafc",
  hasCap: false,
  hasSunglasses: false,
  hasBackpack: true,
  hasWatch: true,
  customGlbUrl: null,
  customGlbName: null,
  consentGranted: false,
  updatedAt: new Date().toISOString(),
};

const AVATAR_META_KEY = "project-ncr:avatar:v1";
const OUTFITS_KEY = "project-ncr:outfits:v1";
const GLB_DB = "project-ncr-assets";
const GLB_STORE = "avatars";

export function loadCustomAvatarMeta(): CustomAvatarConfig {
  if (typeof window === "undefined") return DEFAULT_CUSTOM_AVATAR;
  try {
    const raw = window.localStorage.getItem(AVATAR_META_KEY);
    return raw ? { ...DEFAULT_CUSTOM_AVATAR, ...(JSON.parse(raw) as Partial<CustomAvatarConfig>) } : DEFAULT_CUSTOM_AVATAR;
  } catch {
    return DEFAULT_CUSTOM_AVATAR;
  }
}

export function saveCustomAvatarMeta(cfg: CustomAvatarConfig): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(AVATAR_META_KEY, JSON.stringify(cfg));
  } catch {
    // ignore quota error
  }
}

export function loadSavedOutfits(): SavedOutfit[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(OUTFITS_KEY);
    return raw ? (JSON.parse(raw) as SavedOutfit[]) : [];
  } catch {
    return [];
  }
}

export function saveOutfits(outfits: SavedOutfit[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(OUTFITS_KEY, JSON.stringify(outfits));
  } catch {
    // ignore
  }
}

export async function storeLocalGlbBlob(blob: Blob): Promise<string | null> {
  if (typeof window === "undefined" || !("indexedDB" in window)) return null;
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(GLB_DB, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(GLB_STORE)) {
          req.result.createObjectStore(GLB_STORE);
        }
      };
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction(GLB_STORE, "readwrite");
        tx.objectStore(GLB_STORE).put(blob, "custom-avatar");
        tx.oncomplete = () => resolve(URL.createObjectURL(blob));
        tx.onerror = () => resolve(null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadLocalGlbObjectUrl(): Promise<string | null> {
  if (typeof window === "undefined" || !("indexedDB" in window)) return null;
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(GLB_DB, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(GLB_STORE)) {
          req.result.createObjectStore(GLB_STORE);
        }
      };
      req.onsuccess = () => {
        const tx = req.result.transaction(GLB_STORE, "readonly");
        const getReq = tx.objectStore(GLB_STORE).get("custom-avatar");
        getReq.onsuccess = () => {
          const blob = getReq.result as Blob | undefined;
          resolve(blob ? URL.createObjectURL(blob) : null);
        };
        getReq.onerror = () => resolve(null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export interface PhotoAnalysisResult {
  valid: boolean;
  width: number;
  height: number;
  brightness: number;
  sampledSkinHex: string;
  sampledHairHex: string;
  sampledShirtHex: string;
  message: string;
}

/**
 * Validates uploaded photograph dimensions/brightness and samples approximate
 * skin, hair & shirt color tones on-device (HTML5 Canvas — zero cloud upload).
 */
export async function analyzeAvatarPhoto(file: File): Promise<PhotoAnalysisResult> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not decode image."));
      el.src = url;
    });

    const w = img.naturalWidth;
    const h = img.naturalHeight;
    if (w < 160 || h < 160) {
      return {
        valid: false,
        width: w,
        height: h,
        brightness: 0,
        sampledSkinHex: "#c88a5b",
        sampledHairHex: "#1a1a1a",
        sampledShirtHex: "#f59e0b",
        message: "Photo resolution too low (minimum 160×160px).",
      };
    }

    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(img, 0, 0, 64, 64);

    const avgHex = (x0: number, y0: number, rw: number, rh: number): [string, number] => {
      const data = ctx.getImageData(x0, y0, rw, rh).data;
      let r = 0, g = 0, b = 0, n = 0;
      for (let i = 0; i < data.length; i += 4) {
        r += data[i];
        g += data[i + 1];
        b += data[i + 2];
        n++;
      }
      r = Math.round(r / n);
      g = Math.round(g / n);
      b = Math.round(b / n);
      const lum = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
      return [`#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`, lum];
    };

    const [skinHex, skinLum] = avgHex(22, 20, 20, 18);
    const [hairHex] = avgHex(20, 4, 24, 12);
    const [shirtHex] = avgHex(18, 48, 28, 14);

    if (skinLum < 22) {
      return {
        valid: false,
        width: w,
        height: h,
        brightness: skinLum,
        sampledSkinHex: skinHex,
        sampledHairHex: hairHex,
        sampledShirtHex: shirtHex,
        message: "Selfie looks too dark. Try brighter front lighting.",
      };
    }

    return {
      valid: true,
      width: w,
      height: h,
      brightness: skinLum,
      sampledSkinHex: skinHex,
      sampledHairHex: hairHex,
      sampledShirtHex: shirtHex,
      message: `Avatar updated from your selfie (${w}×${h}px)!`,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}
