/**
 * Hardware capability & renderer telemetry probe for PROJECT NCR.
 * Guides automatic graphics preset selection without forcing expensive effects on Android.
 */
import type { GraphicsPreset } from "../types";

export interface HardwareCapabilities {
  webgl2: boolean;
  webgpu: boolean;
  isMobile: boolean;
  rendererName: string;
  maxTextureSize: number;
  maxAnisotropy: number;
  cpuCores: number;
  deviceMemoryGb: number | null;
  recommendedPreset: GraphicsPreset;
}

let cachedCaps: HardwareCapabilities | null = null;

export function detectHardwareCapabilities(): HardwareCapabilities {
  if (typeof window === "undefined") {
    return {
      webgl2: true,
      webgpu: false,
      isMobile: false,
      rendererName: "SSR",
      maxTextureSize: 4096,
      maxAnisotropy: 4,
      cpuCores: 4,
      deviceMemoryGb: null,
      recommendedPreset: "medium",
    };
  }
  if (cachedCaps) return cachedCaps;

  const isMobile =
    /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || window.innerWidth < 820;
  const webgpu = "gpu" in navigator;
  const cpuCores = navigator.hardwareConcurrency || 4;
  const deviceMemoryGb =
    "deviceMemory" in navigator
      ? Number((navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 0) || null
      : null;

  let webgl2 = false;
  let rendererName = "Unknown GPU";
  let maxTextureSize = 2048;
  let maxAnisotropy = 1;

  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2");
    if (gl) {
      webgl2 = true;
      maxTextureSize = Number(gl.getParameter(gl.MAX_TEXTURE_SIZE)) || 4096;
      const debugInfo = gl.getExtension("WEBGL_debug_renderer_info");
      if (debugInfo) {
        rendererName = String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL));
      }
      const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
      if (aniso) {
        maxAnisotropy = Number(gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)) || 4;
      }
    }
  } catch {
    webgl2 = false;
  }

  let recommendedPreset: GraphicsPreset = "medium";
  if (isMobile) {
    recommendedPreset = deviceMemoryGb && deviceMemoryGb >= 6 && cpuCores >= 8 ? "medium" : "low";
  } else if (cpuCores >= 12 && (!deviceMemoryGb || deviceMemoryGb >= 8) && maxTextureSize >= 8192) {
    recommendedPreset = "high";
  } else if (cpuCores <= 2) {
    recommendedPreset = "low";
  }

  cachedCaps = {
    webgl2,
    webgpu,
    isMobile,
    rendererName,
    maxTextureSize,
    maxAnisotropy,
    cpuCores,
    deviceMemoryGb,
    recommendedPreset,
  };
  return cachedCaps;
}

export function getJsHeapUsedMb(): number | null {
  if (typeof performance === "undefined") return null;
  const mem = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
  if (!mem) return null;
  return Math.round(mem.usedJSHeapSize / (1024 * 1024));
}
