"use client";

import { useEffect, useRef } from "react";
import { runtime } from "@/game/runtime";
import { computeRoadRoute } from "@/game/navigation/roadRouter";
import { CORE_LANDMARKS, EXPRESSWAY_Z, METRO_VIADUCT_Z, ROAD_GRID_LINES } from "@/game/world/noidaData";

export function MiniMap({ onClick }: { onClick?: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let raf = 0;
    const size = 148;
    const half = size / 2;
    const scale = 0.24; // pixels per meter

    const draw = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          const px = runtime.playerPos.x;
          const pz = runtime.playerPos.z;

          ctx.clearRect(0, 0, size, size);
          ctx.fillStyle = "#0b1220";
          ctx.fillRect(0, 0, size, size);

          ctx.save();
          ctx.translate(half, half);

          const toMap = (wx: number, wz: number) => ({
            mx: (wx - px) * scale,
            my: (wz - pz) * scale,
          });

          // Draw road grid
          ctx.strokeStyle = "#334155";
          ctx.lineWidth = 3;
          for (const r of ROAD_GRID_LINES) {
            const v1 = toMap(r, -750);
            const v2 = toMap(r, 750);
            ctx.beginPath();
            ctx.moveTo(v1.mx, v1.my);
            ctx.lineTo(v2.mx, v2.my);
            ctx.stroke();

            const h1 = toMap(-750, r);
            const h2 = toMap(750, r);
            ctx.beginPath();
            ctx.moveTo(h1.mx, h1.my);
            ctx.lineTo(h2.mx, h2.my);
            ctx.stroke();
          }

          // Expressway highlight
          ctx.strokeStyle = "#f59e0b";
          ctx.lineWidth = 4;
          const ex1 = toMap(-750, EXPRESSWAY_Z);
          const ex2 = toMap(750, EXPRESSWAY_Z);
          ctx.beginPath();
          ctx.moveTo(ex1.mx, ex1.my);
          ctx.lineTo(ex2.mx, ex2.my);
          ctx.stroke();

          // Metro Blue Line
          ctx.strokeStyle = "#3b82f6";
          ctx.lineWidth = 2.5;
          const m1 = toMap(-750, METRO_VIADUCT_Z);
          const m2 = toMap(750, METRO_VIADUCT_Z);
          ctx.beginPath();
          ctx.moveTo(m1.mx, m1.my);
          ctx.lineTo(m2.mx, m2.my);
          ctx.stroke();

          // Landmarks
          for (const lm of CORE_LANDMARKS) {
            const p = toMap(lm.x, lm.z);
            ctx.fillStyle =
              lm.category === "mall"
                ? "#38bdf8"
                : lm.category === "park"
                  ? "#22c55e"
                  : lm.category === "fuel"
                    ? "#10b981"
                    : "#94a3b8";
            ctx.beginPath();
            ctx.arc(p.mx, p.my, 3, 0, Math.PI * 2);
            ctx.fill();
          }

          // Drivable vehicles
          for (const [, v] of runtime.vehicles) {
            const vp = toMap(v.x, v.z);
            ctx.fillStyle = "#e2e8f0";
            ctx.fillRect(vp.mx - 2, vp.my - 2, 4, 4);
          }

          // Road-snapped A* GPS route polyline & marker
          if (runtime.gpsTarget) {
            const route = computeRoadRoute(px, pz, runtime.gpsTarget.x, runtime.gpsTarget.z);
            ctx.strokeStyle = "rgba(251,191,36,0.9)";
            ctx.lineWidth = 3;
            ctx.beginPath();
            route.forEach((pt, idx) => {
              const mp = toMap(pt.x, pt.z);
              if (idx === 0) ctx.moveTo(mp.mx, mp.my);
              else ctx.lineTo(mp.mx, mp.my);
            });
            ctx.stroke();

            const tp = toMap(runtime.gpsTarget.x, runtime.gpsTarget.z);
            const dist = Math.hypot(tp.mx, tp.my);
            const clampDist = half - 10;
            const gx = dist > clampDist ? (tp.mx / dist) * clampDist : tp.mx;
            const gy = dist > clampDist ? (tp.my / dist) * clampDist : tp.my;
            ctx.fillStyle = "#fbbf24";
            ctx.beginPath();
            ctx.arc(gx, gy, 5, 0, Math.PI * 2);
            ctx.fill();
          }

          // Player arrow
          ctx.rotate(-runtime.playerHeading + Math.PI);
          ctx.fillStyle = "#f97316";
          ctx.beginPath();
          ctx.moveTo(0, -6);
          ctx.lineTo(4.5, 5);
          ctx.lineTo(0, 2.5);
          ctx.lineTo(-4.5, 5);
          ctx.closePath();
          ctx.fill();

          ctx.restore();
        }
      }
      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <button
      type="button"
      onClick={onClick}
      data-ui-control
      title="Open full Noida map (M)"
      className="group relative overflow-hidden rounded-2xl border-2 border-amber-400/50 bg-[#0b1220] shadow-xl transition hover:border-amber-300"
    >
      <canvas ref={canvasRef} width={148} height={148} className="block h-[126px] w-[126px] sm:h-[148px] sm:w-[148px]" />
      <span className="absolute right-1.5 bottom-1 rounded bg-black/75 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-amber-300 uppercase">
        M • Map
      </span>
    </button>
  );
}
