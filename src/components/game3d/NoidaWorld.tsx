"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { RigidBody } from "@react-three/rapier";
import * as THREE from "three";
import { CHUNK_SIZE, DEFAULT_LOAD_RADIUS_CHUNKS } from "@/game/constants";
import { runtime } from "@/game/runtime";
import { useGameStore } from "@/game/store";
import {
  generateChunk,
  getChunkKey,
  worldToChunkCoord,
  type ChunkData,
} from "@/game/world/chunkGenerator";
import {
  EXPRESSWAY_WIDTH,
  EXPRESSWAY_Z,
  MAIN_ROAD_WIDTH,
  METRO_VIADUCT_Z,
  ROAD_GRID_LINES,
} from "@/game/world/noidaData";
import { getProceduralTextures } from "@/game/world/textures";
import { createVolumetricBeamMaterial } from "@/game/graphics/shaders";
import { OsmOverlayLayer } from "./OsmOverlayLayer";

const chunkCache = new Map<string, ChunkData>();

function ChunkMesh({ chunk, isNight, wetRoads }: { chunk: ChunkData; isNight: boolean; wetRoads: boolean }) {
  const textures = useMemo(() => getProceduralTextures(), []);

  const glassMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: textures.buildingGlass,
        roughnessMap: textures.buildingGlassRoughness,
        roughness: wetRoads ? 0.2 : 0.42,
        metalness: 0.52,
        emissive: isNight ? new THREE.Color("#38bdf8") : new THREE.Color("#000000"),
        emissiveIntensity: isNight ? 0.24 : 0,
      }),
    [textures.buildingGlass, textures.buildingGlassRoughness, isNight, wetRoads]
  );

  const concreteMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: textures.buildingConcrete,
        normalMap: textures.buildingConcreteNormal,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughness: 0.78,
        metalness: 0.08,
        emissive: isNight ? new THREE.Color("#fbbf24") : new THREE.Color("#000000"),
        emissiveIntensity: isNight ? 0.14 : 0,
      }),
    [textures.buildingConcrete, textures.buildingConcreteNormal, isNight]
  );

  const marketMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: textures.buildingMarket,
        normalMap: textures.buildingMarketNormal,
        normalScale: new THREE.Vector2(0.95, 0.95),
        roughness: 0.82,
        metalness: 0.05,
        emissive: isNight ? new THREE.Color("#f59e0b") : new THREE.Color("#000000"),
        emissiveIntensity: isNight ? 0.2 : 0,
      }),
    [textures.buildingMarket, textures.buildingMarketNormal, isNight]
  );

  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const foliageRef = useRef<THREE.InstancedMesh>(null);
  const lampRef = useRef<THREE.InstancedMesh>(null);
  const bulbRef = useRef<THREE.InstancedMesh>(null);
  const beamMat = useMemo(() => createVolumetricBeamMaterial("#fde68a", 0.16), []);

  useEffect(() => {
    const dummy = new THREE.Object3D();

    if (trunkRef.current && foliageRef.current) {
      chunk.trees.forEach((t, i) => {
        dummy.position.set(t.x, 1.8 * t.scale, t.z);
        dummy.rotation.set(0, i * 0.7, 0);
        dummy.scale.set(t.scale, t.scale, t.scale);
        dummy.updateMatrix();
        trunkRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(t.x, 4.4 * t.scale, t.z);
        dummy.scale.set(t.scale * 1.15, t.scale * 1.0, t.scale * 1.15);
        dummy.updateMatrix();
        foliageRef.current!.setMatrixAt(i, dummy.matrix);
      });
      trunkRef.current.instanceMatrix.needsUpdate = true;
      foliageRef.current.instanceMatrix.needsUpdate = true;
    }

    if (lampRef.current && bulbRef.current) {
      chunk.lamps.forEach((l, i) => {
        dummy.position.set(l.x, 3.8, l.z);
        dummy.rotation.set(0, l.rotY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        lampRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(l.x, 7.65, l.z);
        dummy.updateMatrix();
        bulbRef.current!.setMatrixAt(i, dummy.matrix);
      });
      lampRef.current.instanceMatrix.needsUpdate = true;
      bulbRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [chunk]);

  return (
    <group>
      {/* Procedural buildings with static Rapier colliders */}
      {chunk.buildings.map((b) => {
        const mat = b.style === "glass" ? glassMat : b.style === "market" ? marketMat : concreteMat;
        return (
          <RigidBody key={b.id} type="fixed" colliders="cuboid" position={[b.x, b.h / 2, b.z]}>
            <mesh material={mat} castShadow receiveShadow>
              <boxGeometry args={[b.w, b.h, b.d]} />
            </mesh>
            {/* Commercial ground podium base */}
            {b.hasPodium && (
              <mesh position={[0, -b.h / 2 + 2.2, 0]} receiveShadow>
                <boxGeometry args={[b.w + 1.6, 4.4, b.d + 1.6]} />
                <meshStandardMaterial color="#1e293b" roughness={0.5} metalness={0.25} />
              </mesh>
            )}
            {/* Residential society balcony slabs */}
            {b.hasBalconies &&
              Array.from({ length: Math.min(4, Math.floor(b.h / 6)) }).map((_, floorIdx) => (
                <mesh key={floorIdx} position={[0, -b.h / 2 + 7 + floorIdx * 5.2, b.d / 2 + 0.45]}>
                  <boxGeometry args={[b.w * 0.72, 0.35, 1.0]} />
                  <meshStandardMaterial color="#cbd5e1" roughness={0.78} />
                </mesh>
              ))}
            {/* Rooftop parapet, HVAC unit & iconic black plastic Sintex water tank */}
            {b.hasRoofUnit && (
              <group position={[0, b.h / 2, 0]}>
                <mesh position={[0, 1.1, 0]} castShadow>
                  <boxGeometry args={[b.w * 0.45, 2.2, b.d * 0.45]} />
                  <meshStandardMaterial color="#334155" roughness={0.65} />
                </mesh>
                {b.style !== "glass" && (
                  <mesh position={[b.w * 0.3, 0.9, -b.d * 0.28]}>
                    <cylinderGeometry args={[0.95, 0.95, 1.8, 10]} />
                    <meshStandardMaterial color="#18181b" roughness={0.55} />
                  </mesh>
                )}
              </group>
            )}
          </RigidBody>
        );
      })}

      {/* Instanced trees (low draw calls) */}
      {chunk.trees.length > 0 && (
        <>
          <instancedMesh ref={trunkRef} args={[undefined, undefined, chunk.trees.length]} castShadow>
            <cylinderGeometry args={[0.22, 0.34, 3.6, 6]} />
            <meshStandardMaterial color="#5c4033" roughness={0.95} />
          </instancedMesh>
          <instancedMesh ref={foliageRef} args={[undefined, undefined, chunk.trees.length]} castShadow>
            <dodecahedronGeometry args={[2.1, 0]} />
            <meshStandardMaterial color="#2f6f3e" roughness={0.85} />
          </instancedMesh>
        </>
      )}

      {/* Instanced streetlights */}
      {chunk.lamps.length > 0 && (
        <>
          <instancedMesh ref={lampRef} args={[undefined, undefined, chunk.lamps.length]}>
            <cylinderGeometry args={[0.1, 0.14, 7.6, 6]} />
            <meshStandardMaterial color="#475569" metalness={0.6} roughness={0.4} />
          </instancedMesh>
          <instancedMesh ref={bulbRef} args={[undefined, undefined, chunk.lamps.length]}>
            <sphereGeometry args={[0.35, 8, 8]} />
            <meshBasicMaterial color={isNight ? "#fde68a" : "#e2e8f0"} />
          </instancedMesh>
          {/* Volumetric GLSL light cones at night (limited to close lamps for speed) */}
          {isNight &&
            chunk.lamps.slice(0, 12).map((l, idx) => (
              <mesh key={`beam-${idx}`} position={[l.x, 3.8, l.z]} material={beamMat}>
                <coneGeometry args={[3.4, 7.6, 10, 1, true]} />
              </mesh>
            ))}
        </>
      )}
    </group>
  );
}

/** Iconic Noida landmarks placed at the heart of the playable Sector 18 corridor. */
function NoidaLandmarks({ isNight, wetRoads }: { isNight: boolean; wetRoads: boolean }) {
  const textures = useMemo(() => getProceduralTextures(), []);

  return (
    <group>
      {/* Sector 18 Central Plaza monument & fountain */}
      <group position={[0, 0, 12]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]} receiveShadow>
          <circleGeometry args={[18, 32]} />
          <meshStandardMaterial
            map={textures.sidewalk}
            normalMap={textures.sidewalkNormal}
            normalScale={new THREE.Vector2(0.85, 0.85)}
            roughness={wetRoads ? 0.25 : 0.78}
          />
        </mesh>
        <RigidBody type="fixed" colliders="cuboid" position={[0, 2.2, 0]}>
          <mesh castShadow>
            <boxGeometry args={[2.2, 4.4, 2.2]} />
            <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.3} />
          </mesh>
          <mesh position={[0, 3.2, 0]}>
            <octahedronGeometry args={[1.3, 0]} />
            <meshStandardMaterial
              color="#f59e0b"
              emissive="#f59e0b"
              emissiveIntensity={isNight ? 1.1 : 0.35}
              metalness={0.8}
              roughness={0.2}
            />
          </mesh>
        </RigidBody>
      </group>

      {/* DLF Mall of India (Sector 18) — layered glass facade, vertical fins & entrance canopy */}
      <group position={[-160, 0, 125]}>
        <RigidBody type="fixed" colliders="cuboid" position={[0, 14, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[92, 28, 52]} />
            <meshStandardMaterial
              color="#0c4a6e"
              map={textures.buildingGlass}
              roughness={0.14}
              metalness={0.72}
              emissive="#0ea5e9"
              emissiveIntensity={isNight ? 0.38 : 0.08}
            />
          </mesh>
        </RigidBody>
        {/* Cantilevered grand entrance atrium canopy */}
        <mesh position={[0, 8.2, -31]} castShadow>
          <boxGeometry args={[42, 1.2, 11]} />
          <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.2} />
        </mesh>
        {/* Vertical illuminated architectural fins */}
        {[-36, -18, 18, 36].map((fx) => (
          <mesh key={fx} position={[fx, 14, -26.5]}>
            <boxGeometry args={[1.1, 26, 1.8]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#38bdf8"
              emissiveIntensity={isNight ? 1.4 : 0.35}
            />
          </mesh>
        ))}
        {/* Plaza bollards & planters */}
        {[-16, -8, 0, 8, 16].map((bx) => (
          <mesh key={`pl-${bx}`} position={[bx, 0.7, -37]}>
            <cylinderGeometry args={[0.35, 0.35, 1.4, 8]} />
            <meshStandardMaterial color="#64748b" metalness={0.5} />
          </mesh>
        ))}
        {/* Glowing neon wave fascia & sign */}
        <mesh position={[0, 22, -26.6]}>
          <planeGeometry args={[52, 13]} />
          <meshBasicMaterial map={textures.dlfSign} />
        </mesh>
        <mesh position={[0, 28.8, 0]}>
          <boxGeometry args={[94, 1.4, 54]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#38bdf8"
            emissiveIntensity={isNight ? 1.2 : 0.3}
          />
        </mesh>
      </group>

      {/* The Great India Place (Sector 38A) — multi-tier mall wings & rooftop dome */}
      <group position={[145, 0, 135]}>
        <RigidBody type="fixed" colliders="cuboid" position={[0, 11, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[76, 22, 44]} />
            <meshStandardMaterial
              color="#881337"
              map={textures.buildingConcrete}
              roughness={0.38}
              metalness={0.32}
            />
          </mesh>
        </RigidBody>
        {/* Rooftop atrium glass dome */}
        <mesh position={[0, 22.8, 0]}>
          <sphereGeometry args={[12, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
          <meshStandardMaterial
            color="#7dd3fc"
            metalness={0.8}
            roughness={0.14}
            emissive="#0ea5e9"
            emissiveIntensity={isNight ? 0.45 : 0.1}
          />
        </mesh>
        <mesh position={[0, 17, -22.5]}>
          <planeGeometry args={[46, 11.5]} />
          <meshBasicMaterial map={textures.gipSign} />
        </mesh>
        <mesh position={[0, 22.6, 0]}>
          <boxGeometry args={[78, 1.2, 46]} />
          <meshStandardMaterial
            color="#fb7185"
            emissive="#e11d48"
            emissiveIntensity={isNight ? 1.1 : 0.25}
          />
        </mesh>
      </group>

      {/* Atta Market Bazaar Arcade — dense stalls, umbrellas & vibrant awnings */}
      <group position={[58, 0, -76]}>
        <RigidBody type="fixed" colliders="cuboid" position={[0, 5.5, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[46, 11, 28]} />
            <meshStandardMaterial map={textures.buildingMarket} roughness={0.75} />
          </mesh>
        </RigidBody>
        <mesh position={[0, 10.5, 14.3]}>
          <planeGeometry args={[32, 8.2]} />
          <meshBasicMaterial map={textures.attaSign} />
        </mesh>
        {/* Colorful market awnings & sidewalk bazaar umbrellas */}
        {[-16, -8, 0, 8, 16].map((ax, i) => (
          <group key={i}>
            <mesh position={[ax, 3.6, 15.6]} rotation={[0.3, 0, 0]}>
              <boxGeometry args={[6.4, 0.25, 3.2]} />
              <meshStandardMaterial
                color={["#f59e0b", "#dc2626", "#0ea5e9", "#16a34a", "#eab308"][i]}
                roughness={0.65}
              />
            </mesh>
            {/* Market stall canopy umbrella */}
            <mesh position={[ax, 2.7, 19.2]}>
              <coneGeometry args={[1.6, 0.75, 6]} />
              <meshStandardMaterial
                color={["#ea580c", "#2563eb", "#16a34a", "#d97706", "#db2777"][i]}
                roughness={0.7}
              />
            </mesh>
            <mesh position={[ax, 1.35, 19.2]}>
              <cylinderGeometry args={[0.07, 0.07, 2.7, 6]} />
              <meshStandardMaterial color="#475569" />
            </mesh>
          </group>
        ))}
      </group>

      {/* Elevated Blue Line Metro Station & Viaduct with Catenary, Glass Concourse & Escalator Wings */}
      <group position={[0, 0, METRO_VIADUCT_Z]}>
        {/* Elevated concrete box girder + side parapet safety walls */}
        <mesh position={[0, 11.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[1200, 1.8, 10]} />
          <meshStandardMaterial color="#64748b" roughness={0.78} />
        </mesh>
        <mesh position={[0, 12.75, 4.9]}>
          <boxGeometry args={[1200, 0.85, 0.35]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.75} />
        </mesh>
        <mesh position={[0, 12.75, -4.9]}>
          <boxGeometry args={[1200, 0.85, 0.35]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.75} />
        </mesh>
        {/* Overhead electric catenary line wire & masts */}
        <mesh position={[0, 18.6, 0]}>
          <boxGeometry args={[1200, 0.12, 0.12]} />
          <meshBasicMaterial color="#334155" />
        </mesh>
        {Array.from({ length: 13 }).map((_, idx) => {
          const mx = -480 + idx * 80;
          return (
            <group key={`cat-${idx}`} position={[mx, 15.8, 4.6]}>
              <mesh>
                <cylinderGeometry args={[0.14, 0.16, 6.2, 6]} />
                <meshStandardMaterial color="#475569" metalness={0.6} />
              </mesh>
              <mesh position={[0, 2.8, -2.5]}>
                <boxGeometry args={[0.14, 0.14, 5.2]} />
                <meshStandardMaterial color="#475569" metalness={0.6} />
              </mesh>
            </group>
          );
        })}
        {/* Viaduct pillars with authentic T-cap crossheads */}
        {Array.from({ length: 21 }).map((_, idx) => {
          const px = -500 + idx * 50;
          if (Math.abs(px) < 12) return null;
          return (
            <RigidBody key={idx} type="fixed" colliders="cuboid" position={[px, 5.5, 0]}>
              <mesh castShadow>
                <cylinderGeometry args={[1.3, 1.65, 11, 10]} />
                <meshStandardMaterial color="#94a3b8" roughness={0.85} />
              </mesh>
              <mesh position={[0, 5.1, 0]}>
                <boxGeometry args={[3.6, 1.3, 9.6]} />
                <meshStandardMaterial color="#cbd5e1" roughness={0.82} />
              </mesh>
            </RigidBody>
          );
        })}
        {/* Station glass concourse & curved steel roof */}
        <mesh position={[0, 13.6, 0]}>
          <boxGeometry args={[70, 3.6, 16]} />
          <meshStandardMaterial color="#0f172a" metalness={0.75} roughness={0.18} emissive="#38bdf8" emissiveIntensity={isNight ? 0.35 : 0.08} />
        </mesh>
        <mesh position={[0, 16.5, 0]} castShadow>
          <boxGeometry args={[76, 4.2, 19.5]} />
          <meshStandardMaterial color="#1d4ed8" metalness={0.35} roughness={0.38} />
        </mesh>
        {/* Escalator / stair access wings descending to street level */}
        {[-28, 28].map((sx) => (
          <mesh key={sx} position={[sx, 6.2, 11.2]} rotation={[0.58, 0, 0]} castShadow>
            <boxGeometry args={[5.2, 14.5, 3.2]} />
            <meshStandardMaterial color="#334155" metalness={0.45} roughness={0.4} />
          </mesh>
        ))}
        {/* Illuminated DMRC station facade signage */}
        <mesh position={[0, 15.2, 9.9]}>
          <planeGeometry args={[36, 9]} />
          <meshBasicMaterial map={textures.metroSign} />
        </mesh>
      </group>

      {/* Noida Film City Campus */}
      <group position={[-245, 0, -12]}>
        <RigidBody type="fixed" colliders="cuboid" position={[0, 10, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[58, 20, 38]} />
            <meshStandardMaterial
              color="#4c1d95"
              map={textures.buildingGlass}
              roughness={0.35}
              metalness={0.5}
            />
          </mesh>
        </RigidBody>
        {/* Broadcast dish tower */}
        <mesh position={[18, 25, 0]}>
          <cylinderGeometry args={[0.35, 1.1, 12, 8]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.7} />
        </mesh>
      </group>

      {/* Botanical Garden Green Zone */}
      <group position={[255, 0, 180]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]} receiveShadow>
          <planeGeometry args={[88, 88]} />
          <meshStandardMaterial color="#1f6f39" roughness={0.92} />
        </mesh>
        {/* Decorative pond */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.09, 0]}>
          <circleGeometry args={[14, 24]} />
          <meshStandardMaterial color="#0284c7" roughness={0.12} metalness={0.55} />
        </mesh>
      </group>

      {/* NCR Fuel & EV Station */}
      <group position={[-82, 0, 54]}>
        <mesh position={[0, 5.2, 0]} castShadow>
          <boxGeometry args={[22, 0.8, 16]} />
          <meshStandardMaterial color="#059669" roughness={0.4} />
        </mesh>
        {[
          [-9, 2.5, -6],
          [9, 2.5, -6],
          [-9, 2.5, 6],
          [9, 2.5, 6],
        ].map(([x, y, z], i) => (
          <mesh key={i} position={[x, y, z]}>
            <cylinderGeometry args={[0.32, 0.32, 5, 8]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.4} />
          </mesh>
        ))}
        {/* Fuel pumps */}
        <mesh position={[-3, 1.1, 0]}>
          <boxGeometry args={[1.2, 2.2, 0.8]} />
          <meshStandardMaterial color="#f59e0b" />
        </mesh>
        <mesh position={[3, 1.1, 0]}>
          <boxGeometry args={[1.2, 2.2, 0.8]} />
          <meshStandardMaterial color="#0ea5e9" />
        </mesh>
      </group>

      {/* Sector 27 Medical Center */}
      <group position={[175, 0, -165]}>
        <RigidBody type="fixed" colliders="cuboid" position={[0, 11, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[42, 22, 30]} />
            <meshStandardMaterial color="#f1f5f9" map={textures.buildingConcrete} roughness={0.55} />
          </mesh>
        </RigidBody>
        {/* Red medical cross */}
        <mesh position={[0, 18, 15.3]}>
          <boxGeometry args={[5.5, 1.6, 0.3]} />
          <meshBasicMaterial color="#ef4444" />
        </mesh>
        <mesh position={[0, 18, 15.3]}>
          <boxGeometry args={[1.6, 5.5, 0.3]} />
          <meshBasicMaterial color="#ef4444" />
        </mesh>
      </group>

      {/* Sector 20 Traffic Post */}
      <group position={[-165, 0, -185]}>
        <RigidBody type="fixed" colliders="cuboid" position={[0, 6, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[30, 12, 22]} />
            <meshStandardMaterial color="#1e3a8a" roughness={0.55} />
          </mesh>
        </RigidBody>
        <mesh position={[0, 12.6, 0]}>
          <boxGeometry args={[31, 0.8, 23]} />
          <meshStandardMaterial color="#f8fafc" />
        </mesh>
      </group>
    </group>
  );
}

/** Road grid + Noida Expressway + lane markings + sidewalks. */
function NoidaRoadNetwork({ wetRoads }: { wetRoads: boolean }) {
  const textures = useMemo(() => getProceduralTextures(), []);

  return (
    <group>
      {/* Main north-south and east-west roads */}
      {ROAD_GRID_LINES.map((coord) => (
        <group key={coord}>
          {/* N-S Road */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[coord, 0.02, 0]} receiveShadow>
            <planeGeometry args={[MAIN_ROAD_WIDTH, 1450]} />
            <meshStandardMaterial
              map={textures.asphalt}
              normalMap={textures.asphaltNormal}
              normalScale={new THREE.Vector2(0.75, 0.75)}
              roughnessMap={textures.asphaltRoughness}
              roughness={wetRoads ? 0.16 : 0.85}
              metalness={wetRoads ? 0.48 : 0.06}
            />
          </mesh>
          {/* Dashed center line N-S */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[coord, 0.035, 0]}>
            <planeGeometry args={[0.32, 1450]} />
            <meshBasicMaterial color="#facc15" opacity={0.8} transparent />
          </mesh>

          {/* E-W Road */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, coord]} receiveShadow>
            <planeGeometry args={[1450, MAIN_ROAD_WIDTH]} />
            <meshStandardMaterial
              map={textures.asphalt}
              normalMap={textures.asphaltNormal}
              normalScale={new THREE.Vector2(0.75, 0.75)}
              roughnessMap={textures.asphaltRoughness}
              roughness={wetRoads ? 0.16 : 0.85}
              metalness={wetRoads ? 0.48 : 0.06}
            />
          </mesh>
          {/* Dashed center line E-W */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, coord]}>
            <planeGeometry args={[1450, 0.32]} />
            <meshBasicMaterial color="#facc15" opacity={0.8} transparent />
          </mesh>
        </group>
      ))}

      {/* Noida–Greater Noida Expressway */}
      <group position={[0, 0, EXPRESSWAY_Z]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} receiveShadow>
          <planeGeometry args={[1500, EXPRESSWAY_WIDTH]} />
          <meshStandardMaterial
            color="#202530"
            roughness={wetRoads ? 0.12 : 0.72}
            metalness={wetRoads ? 0.5 : 0.08}
          />
        </mesh>
        {/* Median barrier */}
        <RigidBody type="fixed" colliders="cuboid" position={[0, 0.45, 0]}>
          <mesh>
            <boxGeometry args={[1400, 0.9, 1.1]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.75} />
          </mesh>
        </RigidBody>
        {/* Lane lines */}
        {[-6.5, 6.5].map((dz, i) => (
          <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.048, dz]}>
            <planeGeometry args={[1480, 0.28]} />
            <meshBasicMaterial color="#f8fafc" transparent opacity={0.75} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

export function NoidaWorld() {
  const weather = useGameStore((s) => s.settings.weather);
  const timeOfDay = useGameStore((s) => s.settings.timeOfDay);
  const graphics = useGameStore((s) => s.settings.graphics);
  const textures = useMemo(() => getProceduralTextures(), []);

  const isNight = timeOfDay < 5.7 || timeOfDay > 19.3;
  const wetRoads = weather === "rain";
  const loadRadius = graphics === "low" ? 1 : DEFAULT_LOAD_RADIUS_CHUNKS;

  const [centerChunk, setCenterChunk] = useState<{ cx: number; cz: number }>({ cx: 0, cz: 0 });

  useFrame(() => {
    const cx = worldToChunkCoord(runtime.playerPos.x);
    const cz = worldToChunkCoord(runtime.playerPos.z);
    if (cx !== centerChunk.cx || cz !== centerChunk.cz) {
      setCenterChunk({ cx, cz });
    }
  });

  const activeChunks = useMemo(() => {
    const list: ChunkData[] = [];
    for (let dx = -loadRadius; dx <= loadRadius; dx++) {
      for (let dz = -loadRadius; dz <= loadRadius; dz++) {
        const cx = centerChunk.cx + dx;
        const cz = centerChunk.cz + dz;
        const key = getChunkKey(cx, cz);
        let chunk = chunkCache.get(key);
        if (!chunk) {
          chunk = generateChunk(cx, cz);
          chunkCache.set(key, chunk);
        }
        list.push(chunk);
      }
    }
    return list;
  }, [centerChunk.cx, centerChunk.cz, loadRadius]);

  useEffect(() => {
    runtime.activeChunks = activeChunks.length;
    runtime.lastChunkKey = getChunkKey(centerChunk.cx, centerChunk.cz);
  }, [activeChunks.length, centerChunk.cx, centerChunk.cz]);

  return (
    <group>
      {/* Massive base ground plane with Rapier collision */}
      <RigidBody type="fixed" colliders="cuboid" position={[0, -0.5, 0]}>
        <mesh receiveShadow>
          <boxGeometry args={[2000, 1, 2000]} />
          <meshStandardMaterial
            map={textures.grass}
            roughness={wetRoads ? 0.55 : 0.92}
            color={wetRoads ? "#23422a" : "#3a6b42"}
          />
        </mesh>
      </RigidBody>

      {/* Road grid and Expressway */}
      <NoidaRoadNetwork wetRoads={wetRoads} />

      {/* Core recognizable Noida landmarks */}
      <NoidaLandmarks isNight={isNight} wetRoads={wetRoads} />

      {/* Streamed 250m x 250m procedural chunks */}
      {activeChunks.map((chunk) => (
        <ChunkMesh key={chunk.key} chunk={chunk} isNight={isNight} wetRoads={wetRoads} />
      ))}

      {/* Real OpenStreetMap extruded building footprints, curved roads & POIs */}
      <OsmOverlayLayer />

      {/* Invisible world perimeter fence (keeps vehicles inside playable 1.5km core) */}
      {[
        { pos: [0, 4, -740] as [number, number, number], size: [1500, 8, 2] as [number, number, number] },
        { pos: [0, 4, 740] as [number, number, number], size: [1500, 8, 2] as [number, number, number] },
        { pos: [-740, 4, 0] as [number, number, number], size: [2, 8, 1500] as [number, number, number] },
        { pos: [740, 4, 0] as [number, number, number], size: [2, 8, 1500] as [number, number, number] },
      ].map((wall, i) => (
        <RigidBody key={i} type="fixed" colliders="cuboid" position={wall.pos}>
          <mesh visible={false}>
            <boxGeometry args={wall.size} />
          </mesh>
        </RigidBody>
      ))}

      {/* Keep reference to CHUNK_SIZE for easy debugging */}
      <group name={`chunk-meta-${CHUNK_SIZE}`} />
    </group>
  );
}
