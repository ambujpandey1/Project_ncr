"use client";

import { GAME_NAME, GAME_TAGLINE } from "@/game/constants";

const TIPS = [
  "Press [E] near any parked car in Sector 18 to drive.",
  "Follow the golden light pillar to reach your active mission objective.",
  "Drive under the NCR Fuel & EV Station canopy and press [F] to refuel.",
  "Press [M] anytime to open the interactive Noida sector & GPS map.",
  "On Android, rotate to landscape for the best driving & joystick layout.",
];

export function LoadingScreen({ progress, status }: { progress: number; status: string }) {
  const tip = TIPS[Math.floor((progress / 25) % TIPS.length)] ?? TIPS[0];

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-[#06090f] px-6 py-12 text-slate-100">
      <div className="text-xs font-semibold tracking-[0.35em] text-amber-400/80 uppercase">
        Noida &amp; National Capital Region
      </div>

      <div className="flex flex-col items-center text-center">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-500/10 px-4 py-1 text-[11px] font-semibold tracking-[0.2em] text-amber-300 uppercase">
          Open-World 3D Simulation
        </div>
        <h1 className="font-display text-6xl font-bold tracking-[0.14em] text-white sm:text-7xl">
          {GAME_NAME}
        </h1>
        <p className="mt-2 max-w-md text-sm text-slate-400">{GAME_TAGLINE}</p>

        <div className="mt-10 w-72 max-w-[85vw]">
          <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
            <span>{status}</span>
            <span className="font-mono text-amber-400">{Math.round(progress)}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-sky-400 transition-all duration-300"
              style={{ width: `${Math.min(100, Math.max(4, progress))}%` }}
            />
          </div>
        </div>
      </div>

      <div className="max-w-lg text-center text-xs text-slate-400">
        <span className="font-semibold text-amber-400">TIP: </span>
        {tip}
      </div>
    </div>
  );
}
