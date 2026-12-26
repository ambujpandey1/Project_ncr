"use client";

import { useState } from "react";
import {
  Play,
  RotateCcw,
  Users,
  Settings,
  Gamepad2,
  Info,
  UserCheck,
  X,
  Cloud,
  Sparkles,
} from "lucide-react";
import {
  CHARACTER_ROSTER,
  GAME_NAME,
  GAME_REGION,
  GAME_TAGLINE,
  GAME_VERSION,
} from "@/game/constants";
import { useGameStore } from "@/game/store";
import { loadGameFromIndexedDb } from "@/game/storage";
import { SettingsPanel } from "./SettingsPanel";

type ModalMode = null | "characters" | "settings" | "controls" | "about";

export function MainMenu() {
  const [modal, setModal] = useState<ModalMode>(null);
  const hasExistingSave = useGameStore((s) => s.hasExistingSave);
  const characterId = useGameStore((s) => s.characterId);
  const setCharacter = useGameStore((s) => s.setCharacter);
  const startNewGame = useGameStore((s) => s.startNewGame);
  const continueGame = useGameStore((s) => s.continueGame);
  const setAuthOpen = useGameStore((s) => s.setAuthOpen);
  const setAvatarStudioOpen = useGameStore((s) => s.setAvatarStudioOpen);
  const user = useGameStore((s) => s.user);

  const handleContinue = async () => {
    const save = await loadGameFromIndexedDb();
    continueGame(save);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between bg-gradient-to-r from-[#06090f]/90 via-[#06090f]/45 to-transparent p-6 sm:p-10">
      {/* Top bar */}
      <div className="pointer-events-auto flex items-center justify-between">
        <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/40 px-3.5 py-1.5 text-[11px] font-semibold tracking-wider text-slate-300 backdrop-blur-md">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          v{GAME_VERSION} • {GAME_REGION}
        </div>

        <button
          type="button"
          onClick={() => setAuthOpen(true)}
          className="ncr-glass inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-slate-100 transition hover:border-amber-400/50 hover:text-amber-300"
        >
          {user ? <UserCheck className="h-4 w-4 text-emerald-400" /> : <Cloud className="h-4 w-4 text-sky-400" />}
          {user ? user.displayName : "Account / Cloud Save"}
        </button>
      </div>

      {/* Main Title & Actions */}
      <div className="pointer-events-auto my-auto max-w-md">
        <p className="text-xs font-bold tracking-[0.35em] text-amber-400 uppercase">
          Open-World Urban Sandbox
        </p>
        <h1 className="font-display mt-1 text-6xl font-bold leading-none tracking-[0.08em] text-white drop-shadow-xl sm:text-7xl">
          {GAME_NAME}
        </h1>
        <p className="mt-3 text-sm font-medium text-slate-200/90">{GAME_TAGLINE}</p>
        <p className="mt-1 text-xs text-slate-400">
          Sector 18 • Atta Market • DLF Mall of India • GIP • Metro • Noida Expressway
        </p>

        <div className="mt-8 flex flex-col gap-2.5 sm:w-72">
          <button
            type="button"
            onClick={startNewGame}
            className="flex items-center justify-center gap-2.5 rounded-xl bg-amber-500 px-6 py-3.5 text-sm font-bold tracking-wider text-slate-950 uppercase shadow-lg shadow-amber-500/25 transition hover:bg-amber-400 active:scale-[0.98]"
          >
            <Play className="h-4 w-4 fill-current" />
            New Game
          </button>

          {hasExistingSave && (
            <button
              type="button"
              onClick={handleContinue}
              className="ncr-glass-gold flex items-center justify-center gap-2.5 rounded-xl px-6 py-3 text-sm font-bold tracking-wider text-amber-300 uppercase transition hover:bg-amber-500/20"
            >
              <RotateCcw className="h-4 w-4" />
              Continue Game
            </button>
          )}

          <button
            type="button"
            onClick={() => setAvatarStudioOpen(true)}
            className="flex items-center justify-center gap-2 rounded-xl border border-sky-400/50 bg-sky-500/15 px-6 py-2.5 text-xs font-bold tracking-wider text-sky-200 uppercase backdrop-blur-md transition hover:bg-sky-500/25"
          >
            <Sparkles className="h-4 w-4 text-sky-300" />
            My Real Avatar — Create Yourself
          </button>

          <div className="mt-1 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setModal("characters")}
              className="ncr-glass flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-100 transition hover:border-amber-400/40"
            >
              <Users className="h-3.5 w-3.5 text-amber-400" />
              Character
            </button>
            <button
              type="button"
              onClick={() => setModal("settings")}
              className="ncr-glass flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-100 transition hover:border-amber-400/40"
            >
              <Settings className="h-3.5 w-3.5 text-sky-400" />
              Settings
            </button>
            <button
              type="button"
              onClick={() => setModal("controls")}
              className="ncr-glass flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-100 transition hover:border-amber-400/40"
            >
              <Gamepad2 className="h-3.5 w-3.5 text-emerald-400" />
              Controls
            </button>
            <button
              type="button"
              onClick={() => setModal("about")}
              className="ncr-glass flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-100 transition hover:border-amber-400/40"
            >
              <Info className="h-3.5 w-3.5 text-violet-400" />
              About
            </button>
          </div>
        </div>
      </div>

      {/* Footer Attribution */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
        <span>{GAME_NAME} • Built with Next.js, Three.js, React Three Fiber &amp; Rapier</span>
        <span>Landmark coordinates © OpenStreetMap contributors</span>
      </div>

      {/* Secondary Modals */}
      {modal && (
        <div
          data-ui-control
          className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
        >
          <div className="ncr-glass-gold ncr-scroll max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold tracking-wider text-amber-400 uppercase">
                {modal === "characters"
                  ? "Select Character"
                  : modal === "settings"
                    ? "Game Settings"
                    : modal === "controls"
                      ? "Controls — PC & Android"
                      : `About ${GAME_NAME}`}
              </h2>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {modal === "characters" && (
              <div className="grid gap-3 sm:grid-cols-3">
                {CHARACTER_ROSTER.map((char) => {
                  const selected = char.id === characterId;
                  return (
                    <button
                      key={char.id}
                      type="button"
                      onClick={() => setCharacter(char.id)}
                      className={`rounded-xl border p-4 text-left transition ${
                        selected
                          ? "border-amber-400 bg-amber-500/15"
                          : "border-white/10 bg-white/5 hover:border-white/30"
                      }`}
                    >
                      <div
                        className="mb-3 h-10 w-10 rounded-full border-2 border-white/40"
                        style={{ backgroundColor: char.jacketColor }}
                      />
                      <div className="font-display text-lg font-bold text-white">{char.name}</div>
                      <div className="text-[11px] font-semibold text-amber-400">{char.role}</div>
                      <div className="mt-1 text-[11px] text-slate-400">{char.origin}</div>
                      <p className="mt-2 text-xs text-slate-300">{char.bio}</p>
                    </button>
                  );
                })}
              </div>
            )}

            {modal === "settings" && <SettingsPanel />}

            {modal === "controls" && (
              <div className="grid gap-4 text-xs sm:grid-cols-2">
                <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                  <div className="mb-2 font-bold text-amber-400 uppercase">Desktop (PC)</div>
                  <ul className="space-y-1.5 text-slate-300">
                    <li><b>W / A / S / D</b> — Move / Drive &amp; Steer</li>
                    <li><b>Mouse Drag</b> — Rotate Camera</li>
                    <li><b>Space</b> — Jump</li>
                    <li><b>Shift</b> — Sprint</li>
                    <li><b>Ctrl</b> — Crouch</li>
                    <li><b>E</b> — Enter / Exit Vehicle</li>
                    <li><b>F</b> — Interact / Refuel at Station</li>
                    <li><b>H</b> — Vehicle Horn</li>
                    <li><b>L</b> — Toggle Headlights</li>
                    <li><b>C</b> — Cycle Camera View</li>
                    <li><b>R</b> — Reset Vehicle</li>
                    <li><b>M</b> — Full Noida Map</li>
                    <li><b>Esc</b> — Pause Menu</li>
                  </ul>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                  <div className="mb-2 font-bold text-sky-400 uppercase">Android / Touch</div>
                  <ul className="space-y-1.5 text-slate-300">
                    <li><b>Left Joystick</b> — Walk / Run Direction</li>
                    <li><b>Right Pad Swipe</b> — Camera Orbit</li>
                    <li><b>Jump / Sprint Buttons</b> — On-foot Actions</li>
                    <li><b>Car Icon</b> — Enter / Exit Nearby Vehicle</li>
                    <li><b>GAS / BRK / Steer</b> — Vehicle Controls</li>
                    <li><b>Landscape Mode</b> — Recommended for best view</li>
                    <li><b>PWA Support</b> — Add to Home Screen via Chrome</li>
                  </ul>
                </div>
              </div>
            )}

            {modal === "about" && (
              <div className="space-y-3 text-sm text-slate-300">
                <p>
                  <strong className="text-amber-400">{GAME_NAME}</strong> is an original open-world
                  3D browser game set across Noida &amp; the National Capital Region.
                </p>
                <p>
                  Explore a streamed 250m × 250m chunked city hub featuring Sector 18, Atta Market,
                  DLF Mall of India, The Great India Place, elevated Blue Line Metro viaduct,
                  Botanical Garden, Film City, and the Noida Expressway.
                </p>
                <p className="text-xs text-slate-400">
                  Real WGS84 geographic landmark coordinates are attributed to © OpenStreetMap
                  contributors. Core playable arena compresses iconic landmarks for responsive
                  browser driving while keeping exact lat/lon metadata on the full Noida map.
                </p>
                <p className="text-xs text-slate-400">
                  Local-first offline saving uses IndexedDB &amp; LocalStorage. Optional Firebase
                  Spark-plan authentication and Firestore sync activate when configured via{" "}
                  <code className="text-amber-300">.env.local</code>.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
