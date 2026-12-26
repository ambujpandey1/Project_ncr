"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useGameStore } from "@/game/store";
import { runtime } from "@/game/runtime";
import { getMissionById } from "@/game/missions/missionDefinitions";
import { evaluateMissionProgress } from "@/game/missions/missionEngine";
import { HIDDEN_COLLECTIBLES } from "@/game/world/noidaData";
import { distance2D } from "@/game/world/geo";

export function MissionMarkers() {
  const activeMissionId = useGameStore((s) => s.activeMissionId);
  const missionStage = useGameStore((s) => s.missionStage);
  const collectiblesFoundIds = useGameStore((s) => s.collectiblesFoundIds);
  const missionTimeRemaining = useGameStore((s) => s.missionTimeRemaining);
  const screen = useGameStore((s) => s.screen);
  const advanceMissionStage = useGameStore((s) => s.advanceMissionStage);
  const completeMission = useGameStore((s) => s.completeMission);
  const failMission = useGameStore((s) => s.failMission);
  const tickMissionTimer = useGameStore((s) => s.tickMissionTimer);
  const markCollectibleFound = useGameStore((s) => s.markCollectibleFound);

  const ringRef = useRef<THREE.Mesh>(null);
  const orbGroupRef = useRef<THREE.Group>(null);
  const timerAccum = useRef(0);

  const activeMission = getMissionById(activeMissionId);
  const activeTarget = activeMission
    ? missionStage === "to_start"
      ? activeMission.start
      : activeMission.destination
    : null;

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    if (ringRef.current) {
      ringRef.current.rotation.z = t * 1.4;
      const pulse = 1 + Math.sin(t * 3.5) * 0.08;
      ringRef.current.scale.set(pulse, pulse, 1);
    }

    if (orbGroupRef.current) {
      orbGroupRef.current.children.forEach((child, i) => {
        child.rotation.y = t * 1.8 + i;
        child.position.y = 1.6 + Math.sin(t * 2.5 + i) * 0.35;
      });
    }

    if (screen !== "playing") return;

    // Collectibles proximity check
    for (const c of HIDDEN_COLLECTIBLES) {
      if (collectiblesFoundIds.includes(c.id)) continue;
      if (distance2D(runtime.playerPos.x, runtime.playerPos.z, c.x, c.z) < 4.2) {
        markCollectibleFound(c.id, c.label);
      }
    }

    // Active mission check
    if (!activeMission) return;

    if (missionTimeRemaining !== null) {
      timerAccum.current += dt;
      if (timerAccum.current >= 0.25) {
        tickMissionTimer(timerAccum.current);
        timerAccum.current = 0;
      }
    }

    const result = evaluateMissionProgress({
      mission: activeMission,
      playerX: runtime.playerPos.x,
      playerZ: runtime.playerPos.z,
      inVehicle: runtime.inVehicleId !== null,
      collectiblesFoundCount: collectiblesFoundIds.length,
      stage: missionStage,
      remainingTimeSec: missionTimeRemaining,
    });

    if (result.type === "advance_to_destination") {
      advanceMissionStage();
    } else if (result.type === "complete") {
      completeMission(activeMission.id);
    } else if (result.type === "fail") {
      failMission(result.reason);
    }
  });

  const beaconColor = missionStage === "to_start" ? "#38bdf8" : "#fbbf24";

  return (
    <group>
      {/* Active mission destination beacon */}
      {activeTarget && !activeMission?.collectibleCount && (
        <group position={[activeTarget.x, 0.15, activeTarget.z]}>
          {/* Rotating ground ring */}
          <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[activeTarget.radius * 0.55, activeTarget.radius * 0.72, 36]} />
            <meshBasicMaterial color={beaconColor} transparent opacity={0.85} side={THREE.DoubleSide} />
          </mesh>
          {/* Vertical light pillar visible from across Sector 18 */}
          <mesh position={[0, 32, 0]}>
            <cylinderGeometry args={[0.9, 2.2, 64, 12, 1, true]} />
            <meshBasicMaterial
              color={beaconColor}
              transparent
              opacity={0.22}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
          {/* Contextual 3D mission prop: waiting commuter for taxi or glowing parcel crate for delivery */}
          {activeMission?.category === "taxi" ? (
            <group position={[0, 0, 0]}>
              <mesh position={[0, 0.45, 0]}>
                <boxGeometry args={[0.38, 0.85, 0.26]} />
                <meshStandardMaterial color="#1e293b" />
              </mesh>
              <mesh position={[0, 1.12, 0]}>
                <boxGeometry args={[0.48, 0.6, 0.28]} />
                <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={0.4} />
              </mesh>
              <mesh position={[0, 1.62, 0]}>
                <sphereGeometry args={[0.2, 10, 10]} />
                <meshStandardMaterial color="#c68652" />
              </mesh>
            </group>
          ) : activeMission?.category === "delivery" ? (
            <mesh position={[0, 0.65, 0]}>
              <boxGeometry args={[1.1, 1.1, 1.1]} />
              <meshStandardMaterial
                color="#f59e0b"
                emissive="#f59e0b"
                emissiveIntensity={0.65}
                roughness={0.35}
              />
            </mesh>
          ) : null}
        </group>
      )}

      {/* Hidden collectible golden tokens */}
      <group ref={orbGroupRef}>
        {HIDDEN_COLLECTIBLES.filter((c) => !collectiblesFoundIds.includes(c.id)).map((c) => (
          <mesh key={c.id} position={[c.x, 1.6, c.z]}>
            <octahedronGeometry args={[0.75, 0]} />
            <meshStandardMaterial
              color="#fbbf24"
              emissive="#f59e0b"
              emissiveIntensity={1.2}
              metalness={0.85}
              roughness={0.15}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}
