"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { runtime } from "@/game/runtime";
import { useGameStore } from "@/game/store";
import { EXPRESSWAY_Z, SIGNAL_INTERSECTIONS } from "@/game/world/noidaData";

interface TrafficCar {
  axis: "x" | "z";
  laneCoord: number;
  pos: number;
  dir: 1 | -1;
  speed: number;
  color: string;
}

const COLORS = ["#f8fafc", "#cbd5e1", "#0284c7", "#f59e0b", "#ef4444", "#10b981", "#334155"];

const INITIAL_CARS: TrafficCar[] = [
  { axis: "x", laneCoord: -125 + 3.4, pos: -220, dir: 1, speed: 12, color: COLORS[0] },
  { axis: "x", laneCoord: -125 - 3.4, pos: 180, dir: -1, speed: 11, color: COLORS[1] },
  { axis: "x", laneCoord: 125 + 3.4, pos: -90, dir: 1, speed: 14, color: COLORS[2] },
  { axis: "x", laneCoord: 125 - 3.4, pos: 260, dir: -1, speed: 13, color: COLORS[3] },
  { axis: "x", laneCoord: EXPRESSWAY_Z + 6.2, pos: -320, dir: 1, speed: 24, color: COLORS[4] },
  { axis: "x", laneCoord: EXPRESSWAY_Z + 6.2, pos: 40, dir: 1, speed: 22, color: COLORS[0] },
  { axis: "x", laneCoord: EXPRESSWAY_Z - 6.2, pos: 280, dir: -1, speed: 25, color: COLORS[5] },
  { axis: "x", laneCoord: EXPRESSWAY_Z - 6.2, pos: -120, dir: -1, speed: 23, color: COLORS[6] },
  { axis: "z", laneCoord: -125 + 3.4, pos: -240, dir: 1, speed: 13, color: COLORS[3] },
  { axis: "z", laneCoord: -125 - 3.4, pos: 180, dir: -1, speed: 12, color: COLORS[2] },
  { axis: "z", laneCoord: 125 + 3.4, pos: -60, dir: 1, speed: 11, color: COLORS[4] },
  { axis: "z", laneCoord: 125 - 3.4, pos: 220, dir: -1, speed: 13, color: COLORS[1] },
];

export function TrafficSystem() {
  const trafficDensity = useGameStore((s) => s.settings.trafficDensity);
  const groupRef = useRef<THREE.Group>(null);
  const carsRef = useRef<TrafficCar[]>(INITIAL_CARS.map((c) => ({ ...c })));

  const visibleCount = Math.max(2, Math.round(INITIAL_CARS.length * trafficDensity));

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const children = groupRef.current?.children;
    if (!children) return;
    const cars = carsRef.current;

    for (let i = 0; i < visibleCount; i++) {
      const car = cars[i];
      const mesh = children[i];
      if (!car || !mesh) continue;

      // Stop politely at red/yellow signals at core intersections (skip Expressway fast lanes)
      let stoppedForLight = false;
      const onExpressway = car.axis === "x" && Math.abs(car.laneCoord - EXPRESSWAY_Z) < 12;
      if (!onExpressway) {
        const signal = car.axis === "x" ? runtime.trafficSignalEW : runtime.trafficSignalNS;
        if (signal === "red" || signal === "yellow") {
          for (const inter of SIGNAL_INTERSECTIONS) {
            const matchLane =
              car.axis === "x"
                ? Math.abs(car.laneCoord - inter.z) < 8
                : Math.abs(car.laneCoord - inter.x) < 8;
            if (!matchLane) continue;
            const targetCoord = car.axis === "x" ? inter.x : inter.z;
            const distAhead = (targetCoord - car.pos) * car.dir;
            if (distAhead > 10 && distAhead < 19) {
              stoppedForLight = true;
              break;
            }
          }
        }
      }

      // Car-to-car following distance avoidance so vehicles never drive through each other
      if (!stoppedForLight) {
        for (let j = 0; j < visibleCount; j++) {
          if (i === j) continue;
          const other = cars[j];
          if (other.axis !== car.axis || other.dir !== car.dir) continue;
          if (Math.abs(other.laneCoord - car.laneCoord) > 2.5) continue;
          const gap = (other.pos - car.pos) * car.dir;
          if (gap > 0 && gap < 10.5) {
            stoppedForLight = true;
            break;
          }
        }
      }

      if (!stoppedForLight) {
        car.pos += car.dir * car.speed * dt;
        if (car.pos > 520) car.pos = -520;
        if (car.pos < -520) car.pos = 520;
      }

      if (car.axis === "x") {
        mesh.position.set(car.pos, 0.85, car.laneCoord);
        mesh.rotation.y = car.dir === 1 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        mesh.position.set(car.laneCoord, 0.85, car.pos);
        mesh.rotation.y = car.dir === 1 ? 0 : Math.PI;
      }
    }
  });

  return (
    <group ref={groupRef}>
      {INITIAL_CARS.slice(0, visibleCount).map((car, idx) => (
        <group key={idx}>
          <mesh castShadow>
            <boxGeometry args={[1.8, 0.8, 4.1]} />
            <meshStandardMaterial color={car.color} metalness={0.4} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.62, -0.2]}>
            <boxGeometry args={[1.55, 0.56, 2.2]} />
            <meshStandardMaterial color="#0f172a" roughness={0.2} metalness={0.6} />
          </mesh>
          {/* Headlights */}
          <mesh position={[0.55, 0.05, 2.07]}>
            <boxGeometry args={[0.3, 0.14, 0.04]} />
            <meshBasicMaterial color="#fef9c3" />
          </mesh>
          <mesh position={[-0.55, 0.05, 2.07]}>
            <boxGeometry args={[0.3, 0.14, 0.04]} />
            <meshBasicMaterial color="#fef9c3" />
          </mesh>
        </group>
      ))}
    </group>
  );
}
