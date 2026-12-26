"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { runtime } from "@/game/runtime";
import {
  EXPRESSWAY_Z,
  MAIN_ROAD_WIDTH,
  METRO_VIADUCT_Z,
  SIGNAL_INTERSECTIONS,
} from "@/game/world/noidaData";
import { getProceduralTextures } from "@/game/world/textures";

/**
 * Animated 3-coach Blue Line Metro train gliding along the elevated Sector 18 viaduct,
 * pausing realistically at Sector 18 Metro Station (x = 0).
 */
function BlueLineMetroTrain() {
  const trainRef = useRef<THREE.Group>(null);
  const stateRef = useRef({ x: -240, dir: 1 as 1 | -1, waitTimer: 0, visitedCenter: false });

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const s = stateRef.current;

    if (s.waitTimer > 0) {
      s.waitTimer -= dt;
    } else {
      const prevX = s.x;
      s.x += s.dir * 26 * dt;

      // Realistic 3s station stop at Sector 18 Metro (x = 0)
      if (!s.visitedCenter && ((prevX < 0 && s.x >= 0) || (prevX > 0 && s.x <= 0))) {
        s.x = 0;
        s.waitTimer = 3.0;
        s.visitedCenter = true;
      }

      if (s.x > 520) {
        s.dir = -1;
        s.visitedCenter = false;
      } else if (s.x < -520) {
        s.dir = 1;
        s.visitedCenter = false;
      }
    }

    if (trainRef.current) {
      trainRef.current.position.set(s.x, 14.0, METRO_VIADUCT_Z);
      trainRef.current.rotation.y = s.dir === 1 ? 0 : Math.PI;
    }
  });

  return (
    <group ref={trainRef}>
      {[-23.2, -7.8, 7.8, 23.2].map((cx, i) => (
        <group key={i} position={[cx, 0, 0]}>
          {/* Articulated stainless-steel Blue Line metro coach */}
          <mesh castShadow>
            <boxGeometry args={[14.8, 3.15, 3.05]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.62} roughness={0.22} />
          </mesh>
          {/* Iconic DMRC Blue Line lower ribbon */}
          <mesh position={[0, -0.52, 0]}>
            <boxGeometry args={[14.9, 0.56, 3.1]} />
            <meshStandardMaterial color="#1d4ed8" metalness={0.3} roughness={0.32} />
          </mesh>
          {/* Dark panoramic windows */}
          <mesh position={[0, 0.52, 0]}>
            <boxGeometry args={[13.6, 0.96, 3.08]} />
            <meshStandardMaterial
              color="#0b1220"
              emissive="#7dd3fc"
              emissiveIntensity={0.38}
              roughness={0.14}
              metalness={0.8}
            />
          </mesh>
          {/* Sliding passenger door frames */}
          {[-4.2, 0, 4.2].map((dx) => (
            <mesh key={dx} position={[dx, 0.1, 1.545]}>
              <boxGeometry args={[1.3, 2.05, 0.04]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.5} roughness={0.35} />
            </mesh>
          ))}
          {[-4.2, 0, 4.2].map((dx) => (
            <mesh key={`b-${dx}`} position={[dx, 0.1, -1.545]}>
              <boxGeometry args={[1.3, 2.05, 0.04]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.5} roughness={0.35} />
            </mesh>
          ))}
          {/* Roof HVAC pods & pantograph connector */}
          <mesh position={[-3.8, 1.72, 0]}>
            <boxGeometry args={[2.8, 0.36, 1.6]} />
            <meshStandardMaterial color="#94a3b8" />
          </mesh>
          <mesh position={[3.8, 1.72, 0]}>
            <boxGeometry args={[2.8, 0.36, 1.6]} />
            <meshStandardMaterial color="#94a3b8" />
          </mesh>
          {/* Bogie wheels */}
          {[-4.6, 4.6].map((wx) => (
            <mesh key={wx} position={[wx, -1.58, 0]}>
              <boxGeometry args={[2.2, 0.48, 2.1]} />
              <meshStandardMaterial color="#18181b" roughness={0.9} />
            </mesh>
          ))}
          {/* Inter-coach black bellows */}
          {i < 3 && (
            <mesh position={[7.8, 0, 0]}>
              <boxGeometry args={[1.0, 2.7, 2.6]} />
              <meshStandardMaterial color="#1e293b" roughness={0.85} />
            </mesh>
          )}
        </group>
      ))}
      {/* Aerodynamic front & rear driver cabs + yellow LED destination board */}
      <mesh position={[30.7, 0.05, 0]}>
        <boxGeometry args={[0.5, 2.8, 2.95]} />
        <meshStandardMaterial color="#0f172a" metalness={0.65} roughness={0.2} />
      </mesh>
      <mesh position={[31.02, 0.82, 0]}>
        <boxGeometry args={[0.08, 0.32, 1.6]} />
        <meshBasicMaterial color="#fbbf24" />
      </mesh>
      <mesh position={[31.02, -0.55, 0]}>
        <boxGeometry args={[0.12, 0.45, 2.3]} />
        <meshBasicMaterial color="#fef9c3" />
      </mesh>
      <mesh position={[-30.7, -0.4, 0]}>
        <boxGeometry args={[0.12, 0.4, 2.2]} />
        <meshBasicMaterial color="#ef4444" />
      </mesh>
    </group>
  );
}

/**
 * Working traffic signals at major Noida intersections synced to runtime state
 * so AI traffic cars genuinely stop on red.
 */
function TrafficSignals() {
  const clockRef = useRef(0);
  const nsRedRef = useRef<(THREE.Mesh | null)[]>([]);
  const nsYellowRef = useRef<(THREE.Mesh | null)[]>([]);
  const nsGreenRef = useRef<(THREE.Mesh | null)[]>([]);
  const ewRedRef = useRef<(THREE.Mesh | null)[]>([]);
  const ewYellowRef = useRef<(THREE.Mesh | null)[]>([]);
  const ewGreenRef = useRef<(THREE.Mesh | null)[]>([]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    clockRef.current = (clockRef.current + dt) % 20;
    const t = clockRef.current;

    const ns: "green" | "yellow" | "red" = t < 8 ? "green" : t < 10 ? "yellow" : "red";
    const ew: "green" | "yellow" | "red" = t < 10 ? "red" : t < 18 ? "green" : "yellow";
    runtime.trafficSignalNS = ns;
    runtime.trafficSignalEW = ew;

    const applyColor = (list: (THREE.Mesh | null)[], active: boolean, onHex: string) => {
      for (const m of list) {
        if (!m) continue;
        const mat = m.material as THREE.MeshBasicMaterial;
        mat.color.set(active ? onHex : "#1e293b");
      }
    };

    applyColor(nsRedRef.current, ns === "red", "#ef4444");
    applyColor(nsYellowRef.current, ns === "yellow", "#facc15");
    applyColor(nsGreenRef.current, ns === "green", "#22c55e");

    applyColor(ewRedRef.current, ew === "red", "#ef4444");
    applyColor(ewYellowRef.current, ew === "yellow", "#facc15");
    applyColor(ewGreenRef.current, ew === "green", "#22c55e");
  });

  return (
    <group>
      {SIGNAL_INTERSECTIONS.map((pt, i) => (
        <group key={i} position={[pt.x, 0, pt.z]}>
          {/* Pole */}
          <mesh position={[MAIN_ROAD_WIDTH / 2 + 1.2, 3.3, MAIN_ROAD_WIDTH / 2 + 1.2]}>
            <cylinderGeometry args={[0.12, 0.16, 6.6, 6]} />
            <meshStandardMaterial color="#334155" metalness={0.5} />
          </mesh>
          {/* Signal Head NS */}
          <group position={[MAIN_ROAD_WIDTH / 2 + 1.2, 6.1, MAIN_ROAD_WIDTH / 2 + 1.2]}>
            <mesh>
              <boxGeometry args={[0.55, 1.5, 0.45]} />
              <meshStandardMaterial color="#0f172a" />
            </mesh>
            <mesh ref={(el) => { nsRedRef.current[i] = el; }} position={[0, 0.42, 0.24]}>
              <sphereGeometry args={[0.15, 8, 8]} />
              <meshBasicMaterial color="#ef4444" />
            </mesh>
            <mesh ref={(el) => { nsYellowRef.current[i] = el; }} position={[0, 0, 0.24]}>
              <sphereGeometry args={[0.15, 8, 8]} />
              <meshBasicMaterial color="#1e293b" />
            </mesh>
            <mesh ref={(el) => { nsGreenRef.current[i] = el; }} position={[0, -0.42, 0.24]}>
              <sphereGeometry args={[0.15, 8, 8]} />
              <meshBasicMaterial color="#22c55e" />
            </mesh>
          </group>

          {/* Opposite Pole Head EW */}
          <mesh position={[-MAIN_ROAD_WIDTH / 2 - 1.2, 3.3, -MAIN_ROAD_WIDTH / 2 - 1.2]}>
            <cylinderGeometry args={[0.12, 0.16, 6.6, 6]} />
            <meshStandardMaterial color="#334155" metalness={0.5} />
          </mesh>
          <group position={[-MAIN_ROAD_WIDTH / 2 - 1.2, 6.1, -MAIN_ROAD_WIDTH / 2 - 1.2]} rotation={[0, Math.PI / 2, 0]}>
            <mesh>
              <boxGeometry args={[0.55, 1.5, 0.45]} />
              <meshStandardMaterial color="#0f172a" />
            </mesh>
            <mesh ref={(el) => { ewRedRef.current[i] = el; }} position={[0, 0.42, 0.24]}>
              <sphereGeometry args={[0.15, 8, 8]} />
              <meshBasicMaterial color="#ef4444" />
            </mesh>
            <mesh ref={(el) => { ewYellowRef.current[i] = el; }} position={[0, 0, 0.24]}>
              <sphereGeometry args={[0.15, 8, 8]} />
              <meshBasicMaterial color="#1e293b" />
            </mesh>
            <mesh ref={(el) => { ewGreenRef.current[i] = el; }} position={[0, -0.42, 0.24]}>
              <sphereGeometry args={[0.15, 8, 8]} />
              <meshBasicMaterial color="#22c55e" />
            </mesh>
          </group>

          {/* Zebra crossings on all 4 arms */}
          {[-1, 1].map((side) => (
            <group key={side}>
              {[-4, -2, 0, 2, 4].map((o, k) => (
                <mesh
                  key={`zx-${k}`}
                  rotation={[-Math.PI / 2, 0, 0]}
                  position={[o, 0.045, side * (MAIN_ROAD_WIDTH / 2 + 1.6)]}
                >
                  <planeGeometry args={[0.9, 2.2]} />
                  <meshBasicMaterial color="#f8fafc" opacity={0.8} transparent />
                </mesh>
              ))}
              {[-4, -2, 0, 2, 4].map((o, k) => (
                <mesh
                  key={`zz-${k}`}
                  rotation={[-Math.PI / 2, 0, 0]}
                  position={[side * (MAIN_ROAD_WIDTH / 2 + 1.6), 0.045, o]}
                >
                  <planeGeometry args={[2.2, 0.9]} />
                  <meshBasicMaterial color="#f8fafc" opacity={0.8} transparent />
                </mesh>
              ))}
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}

/** Street-level Noida realism props: speed breakers, Expressway gantry, Auto Stand. */
export function CityLifeProps() {
  const textures = useMemo(() => getProceduralTextures(), []);

  return (
    <group>
      <BlueLineMetroTrain />
      <TrafficSignals />

      {/* Speed breakers with yellow/black warning stripes near Sector 18 market */}
      {[
        { x: 0, z: -48, rot: 0 },
        { x: 0, z: 48, rot: 0 },
        { x: 52, z: 0, rot: Math.PI / 2 },
        { x: -52, z: 0, rot: Math.PI / 2 },
      ].map((sb, i) => (
        <group key={i} position={[sb.x, 0.05, sb.z]} rotation={[0, sb.rot, 0]}>
          {[-4.5, -2.7, -0.9, 0.9, 2.7, 4.5].map((dx, k) => (
            <mesh key={k} position={[dx, 0, 0]}>
              <boxGeometry args={[1.6, 0.1, 1.3]} />
              <meshStandardMaterial color={k % 2 === 0 ? "#facc15" : "#18181b"} roughness={0.85} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Overhead green Noida Expressway directional gantry */}
      <group position={[0, 0, EXPRESSWAY_Z - 14]}>
        <mesh position={[-13, 4.8, 0]}>
          <cylinderGeometry args={[0.35, 0.45, 9.6, 8]} />
          <meshStandardMaterial color="#64748b" metalness={0.6} />
        </mesh>
        <mesh position={[13, 4.8, 0]}>
          <cylinderGeometry args={[0.35, 0.45, 9.6, 8]} />
          <meshStandardMaterial color="#64748b" metalness={0.6} />
        </mesh>
        <mesh position={[0, 9.2, 0]}>
          <boxGeometry args={[26.8, 0.6, 0.6]} />
          <meshStandardMaterial color="#64748b" metalness={0.6} />
        </mesh>
        <mesh position={[0, 8.8, 0.4]}>
          <planeGeometry args={[18, 4.6]} />
          <meshBasicMaterial map={textures.highwaySign} />
        </mesh>
      </group>

      {/* Sector 18 Metro Feeder Auto Stand Shelter */}
      <group position={[22, 0, -34]}>
        <mesh position={[0, 3.2, 0]} castShadow>
          <boxGeometry args={[9.5, 0.35, 4.2]} />
          <meshStandardMaterial color="#15803d" roughness={0.45} />
        </mesh>
        {[-4, 4].map((px) => (
          <mesh key={px} position={[px, 1.6, -1.5]}>
            <cylinderGeometry args={[0.14, 0.14, 3.2, 6]} />
            <meshStandardMaterial color="#facc15" />
          </mesh>
        ))}
        <mesh position={[0, 3.85, 2.12]}>
          <planeGeometry args={[6.4, 1.6]} />
          <meshBasicMaterial map={textures.autoStandSign} />
        </mesh>
      </group>
    </group>
  );
}
