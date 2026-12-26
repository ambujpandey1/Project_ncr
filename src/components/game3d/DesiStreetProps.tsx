"use client";

/**
 * Authentic UP / NCR Desi Street Atmosphere + Playable Noida Sector 62 & 63 IT Corridor.
 * Original procedural 3D art inspired by North-Indian street life (roadside chai thelas,
 * dhabas, wandering cows/dogs, overhead utility wires, corporate IT glass campuses,
 * Electronic City Metro, and H-Block / D-Block Sector 63 offices).
 */
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RigidBody } from "@react-three/rapier";
import * as THREE from "three";
import { getProceduralTextures } from "@/game/world/textures";
import { useGameStore } from "@/game/store";

interface StrayAnimal {
  kind: "cow" | "dog";
  x: number;
  z: number;
  dir: 1 | -1;
  axis: "x" | "z";
  min: number;
  max: number;
  speed: number;
  color: string;
}

const INITIAL_ANIMALS: StrayAnimal[] = [
  { kind: "cow", x: 36, z: -42, dir: 1, axis: "x", min: 28, max: 52, speed: 0.45, color: "#f5ebe0" },
  { kind: "cow", x: -32, z: 24, dir: -1, axis: "z", min: 14, max: 36, speed: 0.4, color: "#e6ccb2" },
  { kind: "dog", x: 16, z: -18, dir: 1, axis: "x", min: 8, max: 26, speed: 1.4, color: "#9c6644" },
  { kind: "dog", x: -18, z: -452, dir: 1, axis: "x", min: -28, max: -4, speed: 1.5, color: "#b08968" },
  { kind: "cow", x: 24, z: -488, dir: -1, axis: "x", min: 10, max: 34, speed: 0.42, color: "#f8fafc" },
];

function ChaiThela({
  position,
  rotY = 0,
  isDhaba = false,
}: {
  position: [number, number, number];
  rotY?: number;
  isDhaba?: boolean;
}) {
  const textures = useMemo(() => getProceduralTextures(), []);
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {/* Wooden hand-cart counter */}
      <mesh position={[0, 0.85, 0]} castShadow>
        <boxGeometry args={[3.2, 1.0, 1.4]} />
        <meshStandardMaterial color={isDhaba ? "#7f1d1d" : "#92400e"} roughness={0.85} />
      </mesh>
      {/* Cart wheels */}
      {[-1.1, 1.1].map((wx) => (
        <mesh key={wx} position={[wx, 0.35, 0.65]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.35, 0.35, 0.14, 10]} />
          <meshStandardMaterial color="#18181b" roughness={0.9} />
        </mesh>
      ))}
      {/* Canopy poles */}
      {[-1.45, 1.45].map((px) => (
        <mesh key={px} position={[px, 1.9, -0.5]}>
          <cylinderGeometry args={[0.05, 0.05, 2.2, 6]} />
          <meshStandardMaterial color="#475569" />
        </mesh>
      ))}
      {/* Tarpaulin roof */}
      <mesh position={[0, 2.9, 0.05]} rotation={[0.12, 0, 0]} castShadow>
        <boxGeometry args={[3.6, 0.12, 2.1]} />
        <meshStandardMaterial color={isDhaba ? "#dc2626" : "#0ea5e9"} roughness={0.6} />
      </mesh>
      {/* Warm hanging bulb */}
      <mesh position={[0, 2.5, 0.45]}>
        <sphereGeometry args={[0.14, 8, 8]} />
        <meshBasicMaterial color="#fde047" />
      </mesh>
      {/* Chai Signboard */}
      <mesh position={[0, 3.35, 0.85]}>
        <planeGeometry args={[3.0, 0.85]} />
        <meshBasicMaterial map={isDhaba ? textures.dhabaSign : textures.chaiSign} />
      </mesh>
      {/* Red/Blue plastic roadside stools */}
      {[-1.0, 0, 1.0].map((sx) => (
        <mesh key={sx} position={[sx, 0.25, 1.35]}>
          <cylinderGeometry args={[0.22, 0.26, 0.5, 8]} />
          <meshStandardMaterial color={sx === 0 ? "#dc2626" : "#2563eb"} roughness={0.5} />
        </mesh>
      ))}
    </group>
  );
}

export function DesiStreetProps() {
  const textures = useMemo(() => getProceduralTextures(), []);
  const timeOfDay = useGameStore((s) => s.settings.timeOfDay);
  const isNight = timeOfDay < 5.7 || timeOfDay > 19.3;
  const animalGroupRef = useRef<THREE.Group>(null);
  const animalsRef = useRef<StrayAnimal[]>(INITIAL_ANIMALS.map((a) => ({ ...a })));

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const children = animalGroupRef.current?.children;
    if (!children) return;
    animalsRef.current.forEach((a, i) => {
      const obj = children[i];
      if (!obj) return;
      if (a.axis === "x") {
        a.x += a.dir * a.speed * dt;
        if (a.x > a.max) a.dir = -1;
        if (a.x < a.min) a.dir = 1;
        obj.rotation.y = a.dir === 1 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        a.z += a.dir * a.speed * dt;
        if (a.z > a.max) a.dir = -1;
        if (a.z < a.min) a.dir = 1;
        obj.rotation.y = a.dir === 1 ? 0 : Math.PI;
      }
      obj.position.set(a.x, 0, a.z);
    });
  });

  return (
    <group>
      {/* Overhead electric poles & sagging black utility cables along Atta Market & Sector 62 */}
      {[-60, -20, 20, 60].map((px) => (
        <group key={`wire-${px}`} position={[px, 0, -60]}>
          <mesh position={[0, 4.4, 0]}>
            <cylinderGeometry args={[0.14, 0.2, 8.8, 6]} />
            <meshStandardMaterial color="#475569" roughness={0.85} />
          </mesh>
          <mesh position={[0, 8.1, 0]}>
            <boxGeometry args={[0.18, 0.16, 1.8]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
          {px < 60 && (
            <>
              <mesh position={[20, 7.9, 0.6]}>
                <boxGeometry args={[40, 0.06, 0.06]} />
                <meshBasicMaterial color="#18181b" />
              </mesh>
              <mesh position={[20, 7.75, -0.6]}>
                <boxGeometry args={[40, 0.06, 0.06]} />
                <meshBasicMaterial color="#18181b" />
              </mesh>
            </>
          )}
        </group>
      ))}

      {/* Roadside Chai Thelas & Dhaba across Sector 18 and Sector 62/63 */}
      <ChaiThela position={[30, 0, -40]} rotY={-0.3} />
      <ChaiThela position={[-28, 0, 26]} rotY={1.1} isDhaba />
      <ChaiThela position={[16, 0, -468]} rotY={-0.2} />
      <ChaiThela position={[-22, 0, -480]} rotY={0.8} isDhaba />

      {/* Friendly roaming cows & street dogs */}
      <group ref={animalGroupRef}>
        {INITIAL_ANIMALS.map((a, i) =>
          a.kind === "cow" ? (
            <group key={i} position={[a.x, 0, a.z]}>
              <mesh position={[0, 0.85, 0]} castShadow>
                <boxGeometry args={[0.72, 0.68, 1.55]} />
                <meshStandardMaterial color={a.color} roughness={0.9} />
              </mesh>
              <mesh position={[0, 1.12, 0.92]} castShadow>
                <boxGeometry args={[0.42, 0.42, 0.48]} />
                <meshStandardMaterial color={a.color} roughness={0.9} />
              </mesh>
              {[
                [-0.22, 0.3, 0.55],
                [0.22, 0.3, 0.55],
                [-0.22, 0.3, -0.55],
                [0.22, 0.3, -0.55],
              ].map(([lx, ly, lz], k) => (
                <mesh key={k} position={[lx, ly, lz]}>
                  <boxGeometry args={[0.14, 0.6, 0.14]} />
                  <meshStandardMaterial color="#d6ccc2" />
                </mesh>
              ))}
            </group>
          ) : (
            <group key={i} position={[a.x, 0, a.z]}>
              <mesh position={[0, 0.38, 0]} castShadow>
                <boxGeometry args={[0.28, 0.28, 0.72]} />
                <meshStandardMaterial color={a.color} roughness={0.9} />
              </mesh>
              <mesh position={[0, 0.52, 0.42]}>
                <boxGeometry args={[0.2, 0.2, 0.24]} />
                <meshStandardMaterial color={a.color} roughness={0.9} />
              </mesh>
            </group>
          )
        )}
      </group>

      {/* PLAYABLE NOIDA SECTOR 62 & SECTOR 63 IT CORRIDOR (anchored around z = -490) */}
      <group position={[0, 0, -490]}>
        {/* Sector 62 Central Corporate Plaza */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]} receiveShadow>
          <planeGeometry args={[280, 180]} />
          <meshStandardMaterial color="#1f2937" roughness={0.82} />
        </mesh>

        {/* Electronic City Metro Station (Sector 62 / 63) */}
        <group position={[0, 0, -78]}>
          <mesh position={[0, 11.5, 0]} castShadow>
            <boxGeometry args={[240, 1.8, 10]} />
            <meshStandardMaterial color="#64748b" roughness={0.8} />
          </mesh>
          <mesh position={[0, 15.6, 0]} castShadow>
            <boxGeometry args={[72, 4.4, 18]} />
            <meshStandardMaterial color="#1d4ed8" metalness={0.35} roughness={0.35} />
          </mesh>
          <mesh position={[0, 14.5, 9.2]}>
            <planeGeometry args={[36, 9]} />
            <meshBasicMaterial map={textures.elecMetroSign} />
          </mesh>
        </group>

        {/* Sector 62 IT Park Glass Towers (West Wing) */}
        {[
          { x: -72, z: -12, w: 34, d: 24, h: 46, c: "#0ea5e9" },
          { x: -68, z: 36, w: 30, d: 22, h: 36, c: "#38bdf8" },
          { x: -115, z: 14, w: 28, d: 28, h: 52, c: "#0284c7" },
        ].map((t, i) => (
          <RigidBody key={`s62-${i}`} type="fixed" colliders="cuboid" position={[t.x, t.h / 2, t.z]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[t.w, t.h, t.d]} />
              <meshStandardMaterial
                map={textures.buildingGlass}
                color="#dbeafe"
                metalness={0.7}
                roughness={0.16}
                emissive={t.c}
                emissiveIntensity={isNight ? 0.35 : 0.08}
              />
            </mesh>
          </RigidBody>
        ))}
        <mesh position={[-72, 28, 0.4]}>
          <planeGeometry args={[28, 8]} />
          <meshBasicMaterial map={textures.s62Sign} />
        </mesh>

        {/* Sector 63 H-Block & D-Block Tech Hub Towers (East Wing) */}
        {[
          { x: 74, z: -18, w: 36, d: 26, h: 42, c: "#8b5cf6" },
          { x: 76, z: 34, w: 32, d: 24, h: 34, c: "#6366f1" },
          { x: 118, z: 12, w: 28, d: 30, h: 48, c: "#a855f7" },
        ].map((t, i) => (
          <RigidBody key={`s63-${i}`} type="fixed" colliders="cuboid" position={[t.x, t.h / 2, t.z]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[t.w, t.h, t.d]} />
              <meshStandardMaterial
                map={textures.buildingGlass}
                color="#e0e7ff"
                metalness={0.65}
                roughness={0.2}
                emissive={t.c}
                emissiveIntensity={isNight ? 0.32 : 0.06}
              />
            </mesh>
          </RigidBody>
        ))}
        <mesh position={[74, 24, -4.6]}>
          <planeGeometry args={[28, 8]} />
          <meshBasicMaterial map={textures.s63Sign} />
        </mesh>

        {/* Green central campus park */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.07, 16]} receiveShadow>
          <planeGeometry args={[48, 38]} />
          <meshStandardMaterial color="#1f6f39" roughness={0.92} />
        </mesh>
      </group>
    </group>
  );
}
