"use client";

import { useRef, useState } from "react";
import { Car, ArrowUp, Zap, Volume2, SunMedium, Crosshair } from "lucide-react";
import { runtime } from "@/game/runtime";
import { useGameStore } from "@/game/store";
import { gameAudio } from "@/game/audio";

export function MobileControls() {
  const mode = useGameStore((s) => s.settings.mobileControls);
  const inVehicle = useGameStore((s) => s.hud.inVehicleId !== null);
  const nearestVehicle = useGameStore((s) => s.hud.interactionPrompt);
  const [isTouchDevice] = useState<boolean>(() =>
    typeof window !== "undefined" && ("ontouchstart" in window || navigator.maxTouchPoints > 0)
  );
  const [stick, setStick] = useState({ x: 0, y: 0 });
  const lookRef = useRef<{ id: number | null; lastX: number; lastY: number }>({
    id: null,
    lastX: 0,
    lastY: 0,
  });

  const visible = mode === "on" || (mode === "auto" && isTouchDevice);
  if (!visible) return null;

  const fireKey = (code: string) => {
    window.dispatchEvent(new KeyboardEvent("keydown", { code }));
  };

  const handleStickMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    if (!touch) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.42;
    const dx = Math.max(-maxR, Math.min(maxR, touch.clientX - cx));
    const dy = Math.max(-maxR, Math.min(maxR, touch.clientY - cy));
    setStick({ x: dx, y: dy });
    runtime.mobile.moveX = dx / maxR;
    runtime.mobile.moveY = -dy / maxR;
    runtime.mobile.steer = dx / maxR;
  };

  const resetStick = () => {
    setStick({ x: 0, y: 0 });
    runtime.mobile.moveX = 0;
    runtime.mobile.moveY = 0;
    runtime.mobile.steer = 0;
  };

  return (
    <div data-ui-control className="pointer-events-none fixed inset-0 z-20">
      {/* Right camera swipe area */}
      <div
        className="pointer-events-auto absolute top-16 right-0 bottom-28 left-1/2 touch-none"
        onTouchStart={(e) => {
          const t = e.changedTouches[0];
          lookRef.current = { id: t.identifier, lastX: t.clientX, lastY: t.clientY };
        }}
        onTouchMove={(e) => {
          const t = Array.from(e.changedTouches).find((c) => c.identifier === lookRef.current.id);
          if (!t) return;
          runtime.mobile.lookDeltaX += t.clientX - lookRef.current.lastX;
          runtime.mobile.lookDeltaY += t.clientY - lookRef.current.lastY;
          lookRef.current.lastX = t.clientX;
          lookRef.current.lastY = t.clientY;
        }}
        onTouchEnd={() => {
          lookRef.current.id = null;
        }}
      />

      {/* Left Virtual Joystick (on foot or steering) */}
      <div
        className="pointer-events-auto fixed bottom-36 left-4 flex h-28 w-28 touch-none items-center justify-center rounded-full border-2 border-white/25 bg-black/35 backdrop-blur-sm sm:bottom-10"
        onTouchStart={handleStickMove}
        onTouchMove={handleStickMove}
        onTouchEnd={resetStick}
        onTouchCancel={resetStick}
      >
        <div
          className="h-12 w-12 rounded-full border border-amber-300 bg-amber-400/75 shadow-lg"
          style={{ transform: `translate(${stick.x}px, ${stick.y}px)` }}
        />
      </div>

      {/* Right Action Buttons */}
      <div className="pointer-events-auto fixed right-4 bottom-36 flex flex-col items-end gap-2.5 sm:bottom-10">
        {(inVehicle || nearestVehicle) && (
          <button
            type="button"
            onTouchStart={() => fireKey(useGameStore.getState().settings.keyBindings.enterExit)}
            className="flex h-12 w-12 items-center justify-center rounded-full border border-amber-400 bg-amber-500/80 text-slate-950 shadow-lg"
          >
            <Car className="h-5 w-5" />
          </button>
        )}

        {inVehicle ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onTouchStart={() => {
                runtime.mobile.brake = true;
                runtime.mobile.handbrake = true;
              }}
              onTouchEnd={() => {
                runtime.mobile.brake = false;
                runtime.mobile.handbrake = false;
              }}
              className="flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-400/70 bg-rose-600/70 text-[11px] font-bold text-white"
            >
              BRK
            </button>
            <button
              type="button"
              onTouchStart={() => {
                gameAudio.playHorn();
              }}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-black/50 text-white"
            >
              <Volume2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onTouchStart={() => fireKey(useGameStore.getState().settings.keyBindings.lights)}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-black/50 text-amber-300"
            >
              <SunMedium className="h-4 w-4" />
            </button>
            <button
              type="button"
              onTouchStart={() => {
                runtime.mobile.accelerate = true;
              }}
              onTouchEnd={() => {
                runtime.mobile.accelerate = false;
              }}
              className="flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-300 bg-emerald-500/80 text-xs font-extrabold text-slate-950"
            >
              GAS
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onTouchStart={() => {
                if (useGameStore.getState().weaponId === "none") {
                  useGameStore.getState().setWeapon("pistol");
                }
                runtime.fireRequested = true;
              }}
              className="flex h-12 w-12 items-center justify-center rounded-full border border-rose-400 bg-rose-600/80 text-white shadow-lg"
            >
              <Crosshair className="h-5 w-5" />
            </button>
            <button
              type="button"
              onTouchStart={() => {
                runtime.mobile.sprint = true;
              }}
              onTouchEnd={() => {
                runtime.mobile.sprint = false;
              }}
              className="flex h-12 w-12 items-center justify-center rounded-full border border-sky-400/70 bg-sky-500/50 text-white"
            >
              <Zap className="h-5 w-5" />
            </button>
            <button
              type="button"
              onTouchStart={() => {
                runtime.mobile.jump = true;
              }}
              className="flex h-14 w-14 items-center justify-center rounded-full border border-amber-300 bg-amber-500/70 text-slate-950"
            >
              <ArrowUp className="h-6 w-6" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
