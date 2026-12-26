"use client";

import { useState } from "react";
import {
  Map,
  Pause,
  Maximize2,
  Fuel,
  CloudRain,
  Sun,
  Moon,
  Navigation,
  Car,
  Heart,
  Zap,
  Camera,
  ShieldAlert,
  Star,
  Crosshair,
  MessageCircle,
  Send,
  X,
} from "lucide-react";
import { runtime } from "@/game/runtime";
import { GAME_NAME } from "@/game/constants";
import { useGameStore } from "@/game/store";
import { getMissionById } from "@/game/missions/missionDefinitions";
import { MiniMap } from "./MiniMap";

function formatClock(hours: number): string {
  const h = Math.floor(hours) % 24;
  const m = Math.floor((hours % 1) * 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function Hud() {
  const hud = useGameStore((s) => s.hud);
  const money = useGameStore((s) => s.money);
  const level = useGameStore((s) => s.level);
  const xp = useGameStore((s) => s.xp);
  const health = useGameStore((s) => s.health);
  const stamina = useGameStore((s) => s.stamina);
  const weather = useGameStore((s) => s.settings.weather);
  const timeOfDay = useGameStore((s) => s.settings.timeOfDay);
  const showFps = useGameStore((s) => s.settings.showFps);
  const user = useGameStore((s) => s.user);
  const activeDistrict = useGameStore((s) => s.activeDistrict);
  const setActiveDistrict = useGameStore((s) => s.setActiveDistrict);
  const weaponId = useGameStore((s) => s.weaponId);
  const ammo = useGameStore((s) => s.ammo);
  const wantedStars = useGameStore((s) => s.wantedStars);
  const setWeapon = useGameStore((s) => s.setWeapon);
  const activeMissionId = useGameStore((s) => s.activeMissionId);
  const missionStage = useGameStore((s) => s.missionStage);
  const missionTimeRemaining = useGameStore((s) => s.missionTimeRemaining);
  const collectiblesFoundIds = useGameStore((s) => s.collectiblesFoundIds);
  const toasts = useGameStore((s) => s.toasts);
  const setScreen = useGameStore((s) => s.setScreen);
  const setMapOpen = useGameStore((s) => s.setMapOpen);
  const addMoney = useGameStore((s) => s.addMoney);
  const pushToast = useGameStore((s) => s.pushToast);

  const [npcOpen, setNpcOpen] = useState(false);
  const [npcPersona, setNpcPersona] = useState<"chaiwala" | "auto" | "techie" | "police">("chaiwala");
  const [npcInput, setNpcInput] = useState("");
  const [npcReply, setNpcReply] = useState<string>("Bhaiya bolo — chai peeni hai ya Noida ghoomna hai?");
  const [npcBusy, setNpcBusy] = useState(false);

  const sendNpcChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!npcInput.trim() || npcBusy) return;
    setNpcBusy(true);
    try {
      const res = await fetch("/api/ai/npc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          persona: npcPersona,
          message: npcInput,
          landmark: hud.nearestLandmark,
        }),
      });
      const json = (await res.json()) as { reply?: string };
      if (json.reply) setNpcReply(json.reply);
      setNpcInput("");
    } catch {
      setNpcReply("Arre bhaiya network slow hai, ek cutting chai lo!");
    } finally {
      setNpcBusy(false);
    }
  };

  const handlePhotoSnap = () => {
    const canvas = document.querySelector("canvas");
    if (canvas) {
      try {
        const link = document.createElement("a");
        link.download = `project-ncr-${hud.nearestLandmark.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`;
        link.href = canvas.toDataURL("image/png");
        link.click();
      } catch {
        // Ignore if tainted/unavailable
      }
    }
    addMoney(500, 60);
    pushToast(`Snapshot saved: ${hud.nearestLandmark}! (+₹500, +60 XP)`, "success");
  };

  const mission = getMissionById(activeMissionId);
  const isNight = timeOfDay < 5.7 || timeOfDay > 19.3;

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-5">
      {/* Top Row */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left: Active Mission Card */}
        <div className="max-w-[270px] space-y-2">
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
            <div className="ncr-glass inline-flex items-center gap-2 rounded-lg px-2.5 py-1 text-[10px] font-bold tracking-[0.22em] text-amber-400 uppercase">
              {GAME_NAME}
              <span className="text-slate-400">•</span>
              <span className="flex items-center gap-1 text-slate-200">
                {weather === "rain" ? (
                  <CloudRain className="h-3 w-3 text-sky-400" />
                ) : isNight ? (
                  <Moon className="h-3 w-3 text-indigo-300" />
                ) : (
                  <Sun className="h-3 w-3 text-amber-300" />
                )}
                {formatClock(timeOfDay)}
              </span>
            </div>
            <button
              type="button"
              data-ui-control
              onClick={() => setActiveDistrict(activeDistrict === "s18" ? "s62" : "s18")}
              className="rounded-lg border border-sky-400/50 bg-sky-500/20 px-2 py-1 text-[10px] font-bold tracking-wider text-sky-200 uppercase backdrop-blur-md transition hover:bg-sky-500/35"
              title="Switch playable Noida district"
            >
              {activeDistrict === "s18" ? "→ Sec 62/63" : "→ Sec 18"}
            </button>
          </div>

          {mission && (
            <div className="ncr-glass-gold rounded-xl p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold tracking-wider text-amber-400 uppercase">
                  Active Mission
                </span>
                {missionTimeRemaining !== null && (
                  <span className="rounded bg-rose-500/20 px-1.5 py-0.5 font-mono text-[11px] font-bold text-rose-300">
                    {Math.ceil(missionTimeRemaining)}s
                  </span>
                )}
              </div>
              <div className="font-display text-base font-bold text-white">{mission.title}</div>
              <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-300">
                <Navigation className="h-3 w-3 shrink-0 text-amber-400" />
                {mission.collectibleCount
                  ? `Tokens found: ${collectiblesFoundIds.length} / ${mission.collectibleCount}`
                  : missionStage === "to_start"
                    ? `Reach ${mission.start.label}`
                    : `Go to ${mission.destination.label}`}
                {hud.distanceToTarget !== null && !mission.collectibleCount && (
                  <span className="ml-auto font-mono text-amber-300">{hud.distanceToTarget}m</span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Top-Right: Money, Level, Quick Buttons */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div className="flex items-center gap-2">
            <div className="ncr-glass rounded-xl px-3.5 py-1.5 text-right">
              <div className="font-display text-lg font-bold leading-none text-emerald-400">
                ₹{money.toLocaleString("en-IN")}
              </div>
              <div className="mt-0.5 text-[10px] font-semibold text-slate-400">
                LVL {level} • {xp} XP •{" "}
                <span className={user?.isCloud ? "text-sky-400" : "text-slate-500"}>
                  {user?.isCloud ? "Cloud" : "Local"}
                </span>
              </div>
            </div>

            <button
              type="button"
              data-ui-control
              onClick={() => setNpcOpen((o) => !o)}
              className="ncr-glass rounded-xl p-2.5 text-slate-100 transition hover:border-amber-400/50 hover:text-amber-300"
              title="Talk to Noida NPC (Gemini AI)"
            >
              <MessageCircle className="h-4 w-4 text-amber-300" />
            </button>
            <button
              type="button"
              data-ui-control
              onClick={handlePhotoSnap}
              className="ncr-glass rounded-xl p-2.5 text-slate-100 transition hover:border-amber-400/50 hover:text-amber-300"
              title="Landmark Photo Mode (+₹500)"
            >
              <Camera className="h-4 w-4" />
            </button>
            <button
              type="button"
              data-ui-control
              onClick={() => setMapOpen(true)}
              className="ncr-glass rounded-xl p-2.5 text-slate-100 transition hover:border-amber-400/50 hover:text-amber-300"
              title="Open Map (M)"
            >
              <Map className="h-4 w-4" />
            </button>
            <button
              type="button"
              data-ui-control
              onClick={toggleFullscreen}
              className="ncr-glass hidden rounded-xl p-2.5 text-slate-100 transition hover:border-amber-400/50 sm:block"
              title="Toggle Fullscreen"
            >
              <Maximize2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              data-ui-control
              onClick={() => setScreen("paused")}
              className="ncr-glass rounded-xl p-2.5 text-slate-100 transition hover:border-amber-400/50 hover:text-amber-300"
              title="Pause (Esc)"
            >
              <Pause className="h-4 w-4" />
            </button>
          </div>

          {wantedStars > 0 && (
            <div className="flex items-center gap-1 rounded-lg border border-rose-500/60 bg-rose-950/80 px-2.5 py-1 shadow-lg backdrop-blur-md">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  className={`h-3.5 w-3.5 ${
                    i < wantedStars ? "fill-amber-400 text-amber-400" : "text-slate-600"
                  }`}
                />
              ))}
            </div>
          )}

          {/* Compact Weapon / Action Gear Selector (1 / 2 / 3) */}
          <div className="flex items-center gap-1">
            {(
              [
                { id: "none", label: "1" },
                { id: "pistol", label: "2 Pistol" },
                { id: "carbine", label: "3 Rifle" },
              ] as const
            ).map((w) => (
              <button
                key={w.id}
                type="button"
                data-ui-control
                onClick={() => setWeapon(w.id)}
                className={`rounded-md border px-2 py-0.5 text-[10px] font-bold transition ${
                  weaponId === w.id
                    ? "border-amber-400 bg-amber-500/30 text-amber-200"
                    : "border-white/15 bg-black/50 text-slate-300"
                }`}
              >
                {w.label}
              </button>
            ))}
            {weaponId !== "none" && (
              <button
                type="button"
                data-ui-control
                onClick={() => {
                  runtime.fireRequested = true;
                }}
                className="flex items-center gap-1 rounded-md border border-rose-400/60 bg-rose-600/80 px-2 py-0.5 text-[10px] font-bold text-white"
                title="Fire (G)"
              >
                <Crosshair className="h-3 w-3" />
                {ammo}
              </button>
            )}
          </div>

          {showFps && (
            <div className="rounded bg-black/60 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
              {hud.fps} FPS • {hud.activeChunks} chunks
            </div>
          )}
        </div>
      </div>

      {/* Crosshair Aim Reticle when Weapon Equipped */}
      {weaponId !== "none" && !hud.inVehicleId && (
        <div className="fixed top-1/2 left-1/2 z-10 -translate-x-1/2 -translate-y-1/2 opacity-80">
          <Crosshair className="h-7 w-7 text-amber-300 drop-shadow" />
        </div>
      )}

      {/* Toast Notifications */}
      <div className="fixed top-20 left-1/2 z-30 flex -translate-x-1/2 flex-col items-center gap-1.5">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`rounded-full border px-4 py-1.5 text-xs font-semibold shadow-lg backdrop-blur-md ${
              t.tone === "success"
                ? "border-emerald-400/50 bg-emerald-950/85 text-emerald-200"
                : t.tone === "error"
                  ? "border-rose-400/50 bg-rose-950/85 text-rose-200"
                  : t.tone === "warning"
                    ? "border-amber-400/50 bg-amber-950/85 text-amber-200"
                    : "border-white/20 bg-slate-900/85 text-slate-100"
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>

      {/* Live Hinglish Noida NPC Chat Popup (powered by server-side Gemini API) */}
      {npcOpen && (
        <div
          data-ui-control
          className="pointer-events-auto fixed bottom-24 left-4 z-30 w-80 max-w-[90vw] rounded-2xl border border-amber-400/40 bg-slate-950/90 p-3.5 text-xs shadow-2xl backdrop-blur-md"
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="font-display text-sm font-bold tracking-wider text-amber-400 uppercase">
              Talk to Local Noida NPC
            </span>
            <button type="button" onClick={() => setNpcOpen(false)} className="text-slate-400 hover:text-white">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mb-2 flex flex-wrap gap-1">
            {(
              [
                { id: "chaiwala", label: "Chai-Wala" },
                { id: "auto", label: "Auto" },
                { id: "techie", label: "Sec 62 IT" },
                { id: "police", label: "Police" },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setNpcPersona(p.id)}
                className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                  npcPersona === p.id ? "bg-amber-500 text-slate-950" : "bg-white/10 text-slate-300"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="mb-2 rounded-lg bg-white/5 p-2.5 text-[11px] text-slate-100">
            {npcBusy ? "Soch raha hai..." : npcReply}
          </div>
          <form onSubmit={sendNpcChat} className="flex gap-1.5">
            <input
              type="text"
              value={npcInput}
              onChange={(e) => setNpcInput(e.target.value)}
              placeholder="Ask in Hindi/English..."
              className="flex-1 rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-amber-400"
            />
            <button
              type="submit"
              disabled={npcBusy}
              className="rounded-lg bg-amber-500 px-2.5 text-slate-950 hover:bg-amber-400 disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* Center-Bottom Interaction Prompt */}
      {hud.interactionPrompt && (
        <div className="mx-auto mb-2 rounded-full border border-amber-400/50 bg-black/75 px-4 py-1.5 text-xs font-semibold text-amber-300 shadow-lg backdrop-blur-md">
          {hud.interactionPrompt}
        </div>
      )}

      {/* Bottom Row */}
      <div className="flex items-end justify-between gap-3">
        {/* Bottom-Left: Minimap + Health / Stamina */}
        <div className="pointer-events-auto flex items-end gap-2.5">
          <MiniMap onClick={() => setMapOpen(true)} />
          <div className="hidden space-y-1.5 sm:block">
            <div className="ncr-glass rounded-lg px-2.5 py-1 text-[10px] font-semibold text-slate-300">
              {hud.nearestLandmark}
            </div>
            <div className="flex items-center gap-1.5">
              <Heart className="h-3 w-3 text-rose-400" />
              <div className="h-2 w-28 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-rose-500 transition-all"
                  style={{ width: `${health}%` }}
                />
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <Zap className="h-3 w-3 text-sky-400" />
              <div className="h-2 w-28 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-sky-400 transition-all"
                  style={{ width: `${stamina}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Bottom-Right: Vehicle Speedometer with Gear & Fuel */}
        {hud.inVehicleId && (
          <div className="ncr-glass-gold rounded-2xl px-4 py-3 text-right shadow-xl">
            <div className="flex items-center justify-end gap-1.5 text-[10px] font-bold tracking-wider text-amber-400 uppercase">
              <Car className="h-3.5 w-3.5" />
              {hud.inVehicleName}
            </div>
            <div className="flex items-baseline justify-end gap-2">
              <span className="rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-xs font-bold text-amber-300">
                {hud.speedKmh === 0
                  ? "N"
                  : hud.speedKmh < 24
                    ? "1"
                    : hud.speedKmh < 52
                      ? "2"
                      : hud.speedKmh < 88
                        ? "3"
                        : hud.speedKmh < 126
                          ? "4"
                          : "5"}
              </span>
              <div className="font-display text-4xl font-bold leading-none text-white">
                {hud.speedKmh}
                <span className="ml-1 text-xs font-semibold text-slate-400">KM/H</span>
              </div>
            </div>
            <div className="mt-1.5 flex items-center justify-end gap-2 text-[10px] text-slate-300">
              <Fuel className="h-3 w-3 text-emerald-400" />
              <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full rounded-full ${hud.inVehicleFuel < 20 ? "bg-rose-500" : "bg-emerald-400"}`}
                  style={{ width: `${hud.inVehicleFuel}%` }}
                />
              </div>
              <span className="font-mono">{hud.inVehicleFuel}%</span>
            </div>
            <div className="mt-1 flex items-center justify-end gap-2 text-[10px] text-slate-300">
              <ShieldAlert className={`h-3 w-3 ${hud.inVehicleDamage > 50 ? "text-rose-400" : "text-sky-400"}`} />
              <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full rounded-full ${hud.inVehicleDamage > 60 ? "bg-rose-500" : "bg-sky-400"}`}
                  style={{ width: `${100 - hud.inVehicleDamage}%` }}
                />
              </div>
              <span className="font-mono">{100 - hud.inVehicleDamage}%</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
