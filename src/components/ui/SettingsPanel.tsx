"use client";

import { useState } from "react";
import { useGameStore } from "@/game/store";
import type { KeyBindingAction } from "@/game/constants";
import type { GraphicsPreset, WeatherMode } from "@/game/types";

const GRAPHICS_OPTS: { id: GraphicsPreset; label: string; desc: string }[] = [
  { id: "low", label: "Low", desc: "Best for Android & older laptops" },
  { id: "medium", label: "Medium", desc: "Balanced shadows & chunks" },
  { id: "high", label: "High", desc: "Crisp lighting & full chunks" },
  { id: "ultra", label: "Ultra", desc: "2048px shadows & max DPR" },
];

const WEATHER_OPTS: { id: WeatherMode; label: string }[] = [
  { id: "clear", label: "Clear Sky" },
  { id: "cloudy", label: "Cloudy" },
  { id: "rain", label: "Monsoon Rain" },
];

const BIND_LABELS: Record<KeyBindingAction, string> = {
  forward: "Move Forward / Gas",
  backward: "Backward / Brake",
  left: "Left",
  right: "Right",
  jump: "Jump",
  sprint: "Sprint",
  crouch: "Crouch",
  interact: "Interact / Refuel",
  enterExit: "Enter / Exit Car",
  camera: "Cycle Camera",
  resetVehicle: "Reset Car",
  horn: "Horn",
  lights: "Headlights",
  map: "Open Map",
  pause: "Pause",
};

export function SettingsPanel() {
  const settings = useGameStore((s) => s.settings);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const customSkyUrl = useGameStore((s) => s.customSkyUrl);
  const setCustomSkyUrl = useGameStore((s) => s.setCustomSkyUrl);
  const [rebinding, setRebinding] = useState<KeyBindingAction | null>(null);

  const startRebind = (action: KeyBindingAction) => {
    setRebinding(action);
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      updateSettings({
        keyBindings: {
          ...settings.keyBindings,
          [action]: e.code,
        },
      });
      setRebinding(null);
      window.removeEventListener("keydown", onKey);
    };
    window.addEventListener("keydown", onKey, { once: true });
  };

  return (
    <div className="space-y-5 text-xs">
      {/* Graphics Preset */}
      <div>
        <div className="mb-2 font-bold tracking-wider text-amber-400 uppercase">Graphics Quality</div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {GRAPHICS_OPTS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => updateSettings({ graphics: opt.id })}
              className={`rounded-xl border p-2.5 text-left transition ${
                settings.graphics === opt.id
                  ? "border-amber-400 bg-amber-500/20 text-white"
                  : "border-white/10 bg-white/5 text-slate-300 hover:border-white/25"
              }`}
            >
              <div className="font-bold">{opt.label}</div>
              <div className="text-[10px] text-slate-400">{opt.desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Weather & Time of Day */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <div className="mb-2 font-bold tracking-wider text-amber-400 uppercase">Weather</div>
          <div className="flex gap-2">
            {WEATHER_OPTS.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => updateSettings({ weather: w.id })}
                className={`flex-1 rounded-lg border py-2 font-semibold transition ${
                  settings.weather === w.id
                    ? "border-sky-400 bg-sky-500/20 text-sky-200"
                    : "border-white/10 bg-white/5 text-slate-300"
                }`}
              >
                {w.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between font-bold tracking-wider text-amber-400 uppercase">
            <span>Time of Day</span>
            <span className="font-mono text-slate-200">{settings.timeOfDay.toFixed(1)}h</span>
          </div>
          <input
            type="range"
            min={0}
            max={23.9}
            step={0.2}
            value={settings.timeOfDay}
            onChange={(e) => updateSettings({ timeOfDay: Number(e.target.value) })}
            className="w-full accent-amber-400"
          />
          <label className="mt-1.5 flex items-center gap-2 text-slate-300">
            <input
              type="checkbox"
              checked={settings.autoCycleTime}
              onChange={(e) => updateSettings({ autoCycleTime: e.target.checked })}
              className="accent-amber-400"
            />
            Auto Day / Night Cycle
          </label>
        </div>
      </div>

      {/* Sliders */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <div className="mb-1 flex justify-between text-slate-300">
            <span>Traffic Density</span>
            <span className="font-mono">{Math.round(settings.trafficDensity * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.1}
            value={settings.trafficDensity}
            onChange={(e) => updateSettings({ trafficDensity: Number(e.target.value) })}
            className="w-full accent-amber-400"
          />
        </div>
        <div>
          <div className="mb-1 flex justify-between text-slate-300">
            <span>Pedestrians</span>
            <span className="font-mono">{Math.round(settings.pedestrianDensity * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.1}
            value={settings.pedestrianDensity}
            onChange={(e) => updateSettings({ pedestrianDensity: Number(e.target.value) })}
            className="w-full accent-amber-400"
          />
        </div>
        <div>
          <div className="mb-1 flex justify-between text-slate-300">
            <span>Master Volume</span>
            <span className="font-mono">{Math.round(settings.masterVolume * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={settings.masterVolume}
            onChange={(e) => updateSettings({ masterVolume: Number(e.target.value) })}
            className="w-full accent-amber-400"
          />
        </div>
      </div>

      {/* Toggles */}
      <div className="flex flex-wrap gap-4 text-slate-300">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={settings.sfxEnabled}
            onChange={(e) => updateSettings({ sfxEnabled: e.target.checked })}
            className="accent-amber-400"
          />
          Sound Effects
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={settings.showFps}
            onChange={(e) => updateSettings({ showFps: e.target.checked })}
            className="accent-amber-400"
          />
          Show FPS &amp; Chunk Counter
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={settings.showRealOsmOverlay}
            onChange={(e) => updateSettings({ showRealOsmOverlay: e.target.checked })}
            className="accent-emerald-400"
          />
          Real OSM Noida Footprint Layer
        </label>
        <label className="flex items-center gap-2">
          <span>Mobile Controls:</span>
          <select
            value={settings.mobileControls}
            onChange={(e) =>
              updateSettings({ mobileControls: e.target.value as "auto" | "on" | "off" })
            }
            className="rounded border border-white/15 bg-slate-900 px-2 py-0.5 text-xs"
          >
            <option value="auto">Auto Detect</option>
            <option value="on">Always On</option>
            <option value="off">Off</option>
          </select>
        </label>
      </div>

      {/* Optional Custom 360° Panorama Skybox (use your own or CC0 Poly Haven image) */}
      <div className="rounded-xl border border-white/10 bg-white/5 p-3">
        <div className="mb-1 flex items-center justify-between">
          <span className="font-bold tracking-wider text-sky-300 uppercase">
            Custom 360° Sky / Background Panorama
          </span>
          {customSkyUrl && (
            <button
              type="button"
              onClick={() => setCustomSkyUrl(null)}
              className="text-[11px] font-semibold text-rose-300 hover:underline"
            >
              Reset Sky
            </button>
          )}
        </div>
        <p className="mb-2 text-[10px] text-slate-400">
          Upload your own equirectangular 360° photo or free CC0 skybox image (stays private in your browser).
        </p>
        <input
          type="file"
          accept="image/*"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) setCustomSkyUrl(URL.createObjectURL(f));
          }}
          className="text-[11px] text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-sky-500/20 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-sky-200"
        />
      </div>

      {/* Key Remapping */}
      <div>
        <div className="mb-2 font-bold tracking-wider text-amber-400 uppercase">
          Keyboard Remapping
        </div>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
          {(Object.keys(BIND_LABELS) as KeyBindingAction[]).map((action) => (
            <button
              key={action}
              type="button"
              onClick={() => startRebind(action)}
              className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] transition hover:border-amber-400/40"
            >
              <span className="truncate text-slate-300">{BIND_LABELS[action]}</span>
              <span className="ml-2 rounded bg-black/50 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                {rebinding === action ? "..." : settings.keyBindings[action].replace("Key", "")}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
