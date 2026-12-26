"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { runtime } from "@/game/runtime";
import { useGameStore } from "@/game/store";
import { RealisticHuman } from "./RealisticHuman";

interface Ped {
  role: "walker" | "crosser" | "shopper";
  x: number;
  z: number;
  dir: 1 | -1;
  axis: "x" | "z";
  rangeMin: number;
  rangeMax: number;
  speed: number;
  shirt: string;
  pants: string;
  skin: string;
  hair: string;
  hasBackpack: boolean;
  hasCap: boolean;
  idleRotY: number;
}

const SHIRTS = [
  "#f59e0b",
  "#0ea5e9",
  "#e11d48",
  "#10b981",
  "#8b5cf6",
  "#f8fafc",
  "#fb923c",
  "#14b8a6",
  "#db2777",
  "#475569",
];
const PANTS = ["#1e293b", "#334155", "#0f172a", "#3f3f46", "#1e3a8a"];
const SKINS = ["#c68652", "#d3976c", "#b87442", "#d8a074", "#ab6c3f"];

const INITIAL_PEDS: Ped[] = [
  // Sidewalk walkers across Sector 18
  ...Array.from({ length: 18 }, (_, i): Ped => {
    const axis: "x" | "z" = i % 2 === 0 ? "x" : "z";
    const sidewalkOffset = (i % 4 < 2 ? 1 : -1) * 9.5;
    const lane = i < 10 ? 0 : i < 14 ? 125 : -125;
    return {
      role: "walker",
      axis,
      x: axis === "x" ? -90 + ((i * 21) % 180) : lane + sidewalkOffset,
      z: axis === "z" ? -90 + ((i * 27) % 180) : lane + sidewalkOffset,
      dir: i % 3 === 0 ? -1 : 1,
      rangeMin: -118,
      rangeMax: 118,
      speed: 1.55 + (i % 4) * 0.25,
      shirt: SHIRTS[i % SHIRTS.length],
      pants: PANTS[i % PANTS.length],
      skin: SKINS[i % SKINS.length],
      hair: i % 5 === 0 ? "#2b1d0e" : "#141414",
      hasBackpack: i % 3 === 0,
      hasCap: i % 7 === 0,
      idleRotY: 0,
    };
  }),
  // Zebra-crossing pedestrians crossing Sector 18 intersection when EW signal is red
  { role: "crosser", axis: "x", x: -9, z: 8.6, dir: 1, rangeMin: -9, rangeMax: 9, speed: 1.6, shirt: "#0ea5e9", pants: "#1e293b", skin: SKINS[1], hair: "#141414", hasBackpack: true, hasCap: false, idleRotY: Math.PI / 2 },
  { role: "crosser", axis: "x", x: 9, z: -8.6, dir: -1, rangeMin: -9, rangeMax: 9, speed: 1.5, shirt: "#db2777", pants: "#0f172a", skin: SKINS[0], hair: "#1c1208", hasBackpack: false, hasCap: false, idleRotY: -Math.PI / 2 },
  { role: "crosser", axis: "z", x: 8.6, z: -9, dir: 1, rangeMin: -9, rangeMax: 9, speed: 1.7, shirt: "#f59e0b", pants: "#334155", skin: SKINS[2], hair: "#141414", hasBackpack: false, hasCap: true, idleRotY: 0 },
  // Shoppers & commuters standing outside Atta Market, Sector 18 Plaza, and Metro
  { role: "shopper", axis: "x", x: 46, z: -58, dir: 1, rangeMin: 46, rangeMax: 46, speed: 0, shirt: "#e11d48", pants: "#1e293b", skin: SKINS[0], hair: "#141414", hasBackpack: false, hasCap: false, idleRotY: 0.4 },
  { role: "shopper", axis: "x", x: 52, z: -57, dir: 1, rangeMin: 52, rangeMax: 52, speed: 0, shirt: "#10b981", pants: "#0f172a", skin: SKINS[3], hair: "#141414", hasBackpack: true, hasCap: false, idleRotY: -1.1 },
  { role: "shopper", axis: "x", x: 64, z: -58, dir: 1, rangeMin: 64, rangeMax: 64, speed: 0, shirt: "#f8fafc", pants: "#1e3a8a", skin: SKINS[1], hair: "#141414", hasBackpack: false, hasCap: false, idleRotY: -0.3 },
  { role: "shopper", axis: "x", x: 7, z: 16, dir: 1, rangeMin: 7, rangeMax: 7, speed: 0, shirt: "#8b5cf6", pants: "#1e293b", skin: SKINS[2], hair: "#141414", hasBackpack: true, hasCap: false, idleRotY: -2.0 },
  { role: "shopper", axis: "x", x: -8, z: 15, dir: 1, rangeMin: -8, rangeMax: -8, speed: 0, shirt: "#fb923c", pants: "#334155", skin: SKINS[4], hair: "#141414", hasBackpack: false, hasCap: true, idleRotY: 1.4 },
  { role: "shopper", axis: "x", x: 4, z: -118, dir: 1, rangeMin: 4, rangeMax: 4, speed: 0, shirt: "#14b8a6", pants: "#0f172a", skin: SKINS[0], hair: "#141414", hasBackpack: true, hasCap: false, idleRotY: 0.2 },
  { role: "shopper", axis: "x", x: -156, z: 95, dir: 1, rangeMin: -156, rangeMax: -156, speed: 0, shirt: "#db2777", pants: "#1e293b", skin: SKINS[3], hair: "#141414", hasBackpack: false, hasCap: false, idleRotY: 3.1 },
  { role: "shopper", axis: "x", x: -162, z: 94, dir: 1, rangeMin: -162, rangeMax: -162, speed: 0, shirt: "#475569", pants: "#0f172a", skin: SKINS[1], hair: "#141414", hasBackpack: true, hasCap: false, idleRotY: 0.8 },
];

export function PedestrianSystem() {
  const density = useGameStore((s) => s.settings.pedestrianDensity);
  const groupRef = useRef<THREE.Group>(null);
  const pedsRef = useRef<Ped[]>(INITIAL_PEDS.map((p) => ({ ...p })));

  const count = Math.max(0, Math.round(INITIAL_PEDS.length * density));

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const children = groupRef.current?.children;
    if (!children) return;
    const peds = pedsRef.current;
    const nowMs = performance.now();
    const recentHorn = nowMs - runtime.hornTimestamp < 1600;

    for (let i = 0; i < count; i++) {
      const p = peds[i];
      const obj = children[i];
      if (!p || !obj) continue;

      // Distance culling for far-away pedestrians (smooth performance on Android)
      const distPlayer = Math.hypot(p.x - runtime.playerPos.x, p.z - runtime.playerPos.z);
      obj.visible = distPlayer < 220;
      if (!obj.visible) continue;

      if (p.role === "shopper") {
        obj.position.set(p.x, 0, p.z);
        obj.rotation.y = p.idleRotY;
        continue;
      }

      // Crossers wait cleanly when traffic light allows cars on the road they cross
      const canCross =
        p.role !== "crosser" ||
        (p.axis === "x" ? runtime.trafficSignalNS === "red" : runtime.trafficSignalEW === "red");

      const nearHorn =
        recentHorn && Math.hypot(p.x - runtime.hornPos.x, p.z - runtime.hornPos.z) < 16;

      if (canCross || nearHorn) {
        const moveSpeed = p.speed * (nearHorn ? 2.1 : 1);
        if (p.axis === "x") {
          p.x += p.dir * moveSpeed * dt;
          if (p.x > p.rangeMax) p.dir = -1;
          if (p.x < p.rangeMin) p.dir = 1;
          obj.rotation.y = p.dir === 1 ? Math.PI / 2 : -Math.PI / 2;
        } else {
          p.z += p.dir * moveSpeed * dt;
          if (p.z > p.rangeMax) p.dir = -1;
          if (p.z < p.rangeMin) p.dir = 1;
          obj.rotation.y = p.dir === 1 ? 0 : Math.PI;
        }
      }

      obj.position.set(p.x, 0, p.z);
    }
  });

  return (
    <group ref={groupRef}>
      {INITIAL_PEDS.slice(0, count).map((p, i) => (
        <group key={i} position={[p.x, 0, p.z]}>
          <RealisticHuman
            skinColor={p.skin}
            shirtColor={p.shirt}
            pantsColor={p.pants}
            hairColor={p.hair}
            hasBackpack={p.hasBackpack}
            hasCap={p.hasCap}
            speed={p.role === "shopper" ? 0 : p.speed * 2.2}
          />
        </group>
      ))}
    </group>
  );
}
