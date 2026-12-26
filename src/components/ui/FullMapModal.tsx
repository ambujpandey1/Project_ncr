"use client";

import { useState } from "react";
import { X, MapPin, Navigation, Compass } from "lucide-react";
import { CORE_LANDMARKS, EXPRESSWAY_Z, METRO_VIADUCT_Z, NOIDA_LANDMARKS, ROAD_GRID_LINES } from "@/game/world/noidaData";
import { runtime } from "@/game/runtime";
import { computeRoadRoute } from "@/game/navigation/roadRouter";
import { useGameStore } from "@/game/store";

export function FullMapModal() {
  const open = useGameStore((s) => s.mapOpen);
  const setMapOpen = useGameStore((s) => s.setMapOpen);
  const pushToast = useGameStore((s) => s.pushToast);
  const [selectedId, setSelectedId] = useState<string>("dlf-mall");
  const [tab, setTab] = useState<"core" | "sectors">("core");

  if (!open) return null;

  const selected = NOIDA_LANDMARKS.find((l) => l.id === selectedId) ?? CORE_LANDMARKS[0];
  const mapSize = 420;
  const worldSpan = 820; // -410..410m viewport
  const toSvg = (wx: number, wz: number) => ({
    x: mapSize / 2 + (wx / worldSpan) * mapSize,
    y: mapSize / 2 + (wz / worldSpan) * mapSize,
  });

  const playerSvg = toSvg(runtime.playerPos.x, runtime.playerPos.z);

  const handleSetWaypoint = () => {
    runtime.gpsTarget = { x: selected.x, z: selected.z, label: selected.name };
    pushToast(`GPS Waypoint set: ${selected.name}`, "info");
    setMapOpen(false);
  };

  const handleFastTravel = () => {
    if (!selected.playableCore) {
      pushToast("Extended sector — coming in Milestone 4 full OSM expansion!", "warning");
      return;
    }
    runtime.inVehicleId = null;
    runtime.teleportTarget = { x: selected.x, y: 1.4, z: selected.z - 18 };
    pushToast(`Fast traveled to ${selected.name}`, "success");
    setMapOpen(false);
  };

  return (
    <div
      data-ui-control
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="ncr-glass-gold flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <Compass className="h-5 w-5 text-amber-400" />
            <div>
              <h2 className="font-display text-xl font-bold tracking-wider text-white uppercase">
                PROJECT NCR — Noida GPS Map
              </h2>
              <p className="text-[11px] text-slate-400">
                Real WGS84 coordinates © OpenStreetMap contributors
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMapOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid flex-1 gap-4 overflow-y-auto p-5 md:grid-cols-[1.25fr_1fr]">
          {/* Interactive SVG Core Map */}
          <div className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-[#08101e] p-3">
            <svg viewBox={`0 0 ${mapSize} ${mapSize}`} className="w-full max-w-[420px] rounded-lg">
              <rect width={mapSize} height={mapSize} fill="#0a1324" />
              {/* Roads */}
              {ROAD_GRID_LINES.map((r) => {
                const v1 = toSvg(r, -420);
                const v2 = toSvg(r, 420);
                const h1 = toSvg(-420, r);
                const h2 = toSvg(420, r);
                return (
                  <g key={r}>
                    <line x1={v1.x} y1={v1.y} x2={v2.x} y2={v2.y} stroke="#283548" strokeWidth={4} />
                    <line x1={h1.x} y1={h1.y} x2={h2.x} y2={h2.y} stroke="#283548" strokeWidth={4} />
                  </g>
                );
              })}
              {/* Expressway */}
              <line
                x1={0}
                y1={toSvg(0, EXPRESSWAY_Z).y}
                x2={mapSize}
                y2={toSvg(0, EXPRESSWAY_Z).y}
                stroke="#f59e0b"
                strokeWidth={7}
              />
              {/* Metro */}
              <line
                x1={0}
                y1={toSvg(0, METRO_VIADUCT_Z).y}
                x2={mapSize}
                y2={toSvg(0, METRO_VIADUCT_Z).y}
                stroke="#3b82f6"
                strokeWidth={4}
                strokeDasharray="6 4"
              />
              {/* Road-snapped A* GPS preview route to selected landmark */}
              {selected.playableCore && (
                <polyline
                  points={computeRoadRoute(
                    runtime.playerPos.x,
                    runtime.playerPos.z,
                    selected.x,
                    selected.z
                  )
                    .map((p) => {
                      const s = toSvg(p.x, p.z);
                      return `${s.x},${s.y}`;
                    })
                    .join(" ")}
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth={3.5}
                  strokeLinejoin="round"
                  strokeDasharray="6 4"
                />
              )}
              {/* Core Landmarks */}
              {CORE_LANDMARKS.map((lm) => {
                const pt = toSvg(lm.x, lm.z);
                const active = lm.id === selected.id;
                return (
                  <g
                    key={lm.id}
                    className="cursor-pointer"
                    onClick={() => setSelectedId(lm.id)}
                  >
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={active ? 9 : 6}
                      fill={active ? "#fbbf24" : lm.category === "mall" ? "#38bdf8" : "#10b981"}
                      stroke="#fff"
                      strokeWidth={active ? 2 : 1}
                    />
                    <text
                      x={pt.x}
                      y={pt.y - 10}
                      textAnchor="middle"
                      fontSize="9"
                      fill="#e2e8f0"
                      fontWeight="600"
                    >
                      {lm.name.split(" ").slice(0, 2).join(" ")}
                    </text>
                  </g>
                );
              })}
              {/* Player marker */}
              <circle cx={playerSvg.x} cy={playerSvg.y} r={7} fill="#f97316" stroke="#fff" strokeWidth={2} />
            </svg>

            <div className="mt-2 flex flex-wrap justify-center gap-3 text-[10px] text-slate-400">
              <span className="flex items-center gap-1">
                <i className="h-2 w-2 rounded-full bg-orange-500" /> You
              </span>
              <span className="flex items-center gap-1">
                <i className="h-2 w-2 rounded-full bg-sky-400" /> Malls
              </span>
              <span className="flex items-center gap-1">
                <i className="h-2 w-2 rounded-full bg-amber-500" /> Expressway
              </span>
              <span className="flex items-center gap-1">
                <i className="h-2 w-2 rounded-full bg-blue-500" /> Metro
              </span>
            </div>
          </div>

          {/* Right Panel: Landmark Details & Full Sector Directory */}
          <div className="flex flex-col gap-3">
            <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-4">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold tracking-wider text-amber-400 uppercase">
                  {selected.sector}
                </span>
                <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-slate-300">
                  {selected.accuracy === "mapped" ? "Mapped Coord" : "Procedural"}
                </span>
              </div>
              <h3 className="font-display text-xl font-bold text-white">{selected.name}</h3>
              <p className="mt-1 text-xs text-slate-300">{selected.description}</p>
              <div className="mt-2 font-mono text-[10px] text-slate-400">
                Lat {selected.lat.toFixed(4)}° N, Lon {selected.lon.toFixed(4)}° E
              </div>
              <a
                href={`https://www.google.com/maps/@${selected.lat},${selected.lon},3a,75y,257.7h,90t/data=!3m6!1e1!3m4!1s!2e0!7i16384!8i8192`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-block text-[11px] font-semibold text-sky-300 hover:underline"
              >
                Compare real street on Google Maps ↗
              </a>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={handleSetWaypoint}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
                >
                  <Navigation className="h-3.5 w-3.5" />
                  Set GPS
                </button>
                {selected.playableCore && (
                  <button
                    type="button"
                    onClick={handleFastTravel}
                    className="ncr-glass flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-white hover:border-amber-400/50"
                  >
                    <MapPin className="h-3.5 w-3.5 text-amber-400" />
                    Fast Travel
                  </button>
                )}
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setTab("core")}
                className={`flex-1 rounded-lg py-1.5 text-xs font-semibold ${
                  tab === "core" ? "bg-amber-500 text-slate-950" : "bg-white/5 text-slate-300"
                }`}
              >
                Playable Core ({CORE_LANDMARKS.length})
              </button>
              <button
                type="button"
                onClick={() => setTab("sectors")}
                className={`flex-1 rounded-lg py-1.5 text-xs font-semibold ${
                  tab === "sectors" ? "bg-amber-500 text-slate-950" : "bg-white/5 text-slate-300"
                }`}
              >
                All Noida Sectors ({NOIDA_LANDMARKS.length})
              </button>
            </div>

            <div className="ncr-scroll max-h-52 space-y-1.5 overflow-y-auto pr-1">
              {(tab === "core" ? CORE_LANDMARKS : NOIDA_LANDMARKS).map((lm) => (
                <button
                  key={lm.id}
                  type="button"
                  onClick={() => setSelectedId(lm.id)}
                  className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition ${
                    lm.id === selected.id
                      ? "border-amber-400 bg-amber-500/15 text-white"
                      : "border-white/5 bg-white/5 text-slate-300 hover:border-white/20"
                  }`}
                >
                  <div>
                    <div className="font-semibold">{lm.name}</div>
                    <div className="text-[10px] text-slate-400">{lm.sector}</div>
                  </div>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                      lm.playableCore
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-slate-700/70 text-slate-300"
                    }`}
                  >
                    {lm.playableCore ? "Live" : "Map"}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
