"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CuboidCollider, RigidBody, type RapierRigidBody } from "@react-three/rapier";
import * as THREE from "three";
import { VEHICLE_CATALOG } from "@/game/constants";
import { INITIAL_WORLD_VEHICLES } from "@/game/world/noidaData";
import { runtime } from "@/game/runtime";
import { useGameStore } from "@/game/store";
import { gameAudio } from "@/game/audio";
import { distance2D } from "@/game/world/geo";
import { getProceduralTextures } from "@/game/world/textures";

interface SingleVehicleProps {
  id: string;
  modelId: (typeof VEHICLE_CATALOG)[number]["id"];
  initialColor: string;
  initialPos: { x: number; y: number; z: number };
  initialRotY: number;
}

function DrivableVehicle({ id, modelId, initialColor, initialPos, initialRotY }: SingleVehicleProps) {
  const spec = useMemo(
    () => VEHICLE_CATALOG.find((v) => v.id === modelId) ?? VEHICLE_CATALOG[0],
    [modelId]
  );

  const bodyRef = useRef<RapierRigidBody>(null);
  const chassisTiltRef = useRef<THREE.Group>(null);
  const sparkRef = useRef<THREE.Mesh>(null);
  const sparkTimerRef = useRef(0);
  const wheelRefs = useRef<(THREE.Mesh | null)[]>([]);
  const speedRef = useRef(0);
  const prevSpeedRef = useRef(0);
  const yawRef = useRef(initialRotY);
  const wheelSpinRef = useRef(0);

  const screen = useGameStore((s) => s.screen);
  const keyBindings = useGameStore((s) => s.settings.keyBindings);
  const timeOfDay = useGameStore((s) => s.settings.timeOfDay);
  const ownedVehicles = useGameStore((s) => s.ownedVehicles);

  const ownedMatch = ownedVehicles.find((v) => v.modelId === modelId);
  const paintColor = ownedMatch?.color ?? initialColor;
  const isNight = timeOfDay < 5.7 || timeOfDay > 19.3;

  useEffect(() => {
    runtime.vehicles.set(id, {
      id,
      modelId,
      x: initialPos.x,
      y: initialPos.y,
      z: initialPos.z,
      rotY: initialRotY,
      speedMs: 0,
      fuel: 94,
      damage: 0,
      headlightsOn: isNight,
      braking: false,
      color: paintColor,
      name: spec.name,
      resetRequested: false,
    });
    return () => {
      runtime.vehicles.delete(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, modelId, spec.name]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const body = bodyRef.current;
    const live = runtime.vehicles.get(id);
    if (!body || !live) return;

    live.color = paintColor;

    if (live.resetRequested) {
      live.resetRequested = false;
      const t = body.translation();
      body.setTranslation({ x: t.x, y: 1.4, z: t.z }, true);
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      speedRef.current = 0;
    }

    const isDriven = runtime.inVehicleId === id && screen === "playing";
    const keys = runtime.pressedKeys;

    let throttle = 0;
    let steer = 0;
    let braking = false;

    if (isDriven) {
      const fwd = keys.has(keyBindings.forward) || runtime.mobile.accelerate;
      const rev = keys.has(keyBindings.backward) || runtime.mobile.brake;
      const left = keys.has(keyBindings.left) || runtime.mobile.steer < -0.15;
      const right = keys.has(keyBindings.right) || runtime.mobile.steer > 0.15;

      if (fwd) throttle += 1;
      if (rev) throttle -= 1;
      if (left) steer += 1;
      if (right) steer -= 1;
      if (Math.abs(runtime.mobile.steer) > 0.15) steer = -runtime.mobile.steer;

      const hasFuel = live.fuel > 0.2;
      if (!hasFuel && throttle > 0) throttle = 0;

      if (throttle > 0) {
        speedRef.current += spec.accel * dt * throttle;
        live.fuel = Math.max(0, live.fuel - dt * 0.45);
      } else if (throttle < 0) {
        if (speedRef.current > 0.8) {
          speedRef.current -= spec.brake * dt;
          braking = true;
        } else {
          speedRef.current -= spec.accel * 0.55 * dt;
        }
      } else {
        // Natural rolling resistance
        const drag = Math.exp(-dt * 1.4);
        speedRef.current *= drag;
        if (Math.abs(speedRef.current) < 0.08) speedRef.current = 0;
      }

      if (runtime.mobile.handbrake) {
        speedRef.current *= Math.exp(-dt * 5.2);
        braking = true;
      }

      speedRef.current = Math.max(-spec.maxSpeedMs * 0.35, Math.min(spec.maxSpeedMs, speedRef.current));

      // Believable speed-sensitive steering
      const speedFactor = Math.min(1, Math.abs(speedRef.current) / 5.5);
      const dirSign = speedRef.current >= -0.05 ? 1 : -1;
      yawRef.current += steer * spec.steerSpeed * speedFactor * dirSign * dt;

      const vx = Math.sin(yawRef.current) * speedRef.current;
      const vz = Math.cos(yawRef.current) * speedRef.current;
      const curY = body.linvel().y;
      body.setLinvel({ x: vx, y: curY, z: vz }, true);

      const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yawRef.current);
      body.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }, true);

      gameAudio.updateEngine(true, Math.abs(speedRef.current) / spec.maxSpeedMs);

      // Suspension body roll & pitch visual feel
      if (chassisTiltRef.current) {
        const targetRoll = steer * speedFactor * 0.045;
        const targetPitch = -throttle * 0.028 + (braking ? 0.04 : 0);
        chassisTiltRef.current.rotation.z = THREE.MathUtils.lerp(chassisTiltRef.current.rotation.z, targetRoll, dt * 8);
        chassisTiltRef.current.rotation.x = THREE.MathUtils.lerp(chassisTiltRef.current.rotation.x, targetPitch, dt * 8);
      }
    } else {
      // Parked vehicle stays calmly braked
      speedRef.current *= Math.exp(-dt * 4);
      const cur = body.linvel();
      body.setLinvel({ x: cur.x * 0.85, y: cur.y, z: cur.z * 0.85 }, true);
      if (chassisTiltRef.current) {
        chassisTiltRef.current.rotation.z *= 0.9;
        chassisTiltRef.current.rotation.x *= 0.9;
      }
    }

    const pos = body.translation();
    live.x = pos.x;
    live.y = pos.y;
    live.z = pos.z;
    live.rotY = yawRef.current;
    live.speedMs = speedRef.current;
    live.braking = braking;

    // Collision impact check (sudden deceleration triggers damage & spark flash)
    const speedDrop = Math.abs(prevSpeedRef.current - speedRef.current);
    if (isDriven && speedDrop > 9.5 && !braking) {
      live.damage = Math.min(100, live.damage + Math.round(speedDrop * 1.4));
      sparkTimerRef.current = 0.25;
      gameAudio.playUiChime("error");
    }
    prevSpeedRef.current = speedRef.current;

    if (sparkRef.current) {
      if (sparkTimerRef.current > 0) {
        sparkTimerRef.current -= dt;
        sparkRef.current.visible = true;
        const s = 0.8 + Math.random() * 0.9;
        sparkRef.current.scale.set(s, s, s);
      } else {
        sparkRef.current.visible = false;
      }
    }

    // Spin wheels proportionally to speed
    wheelSpinRef.current += (speedRef.current / spec.wheelRadius) * dt;
    wheelRefs.current.forEach((w) => {
      if (w) w.rotation.x = wheelSpinRef.current;
    });
  });

  const liveLights = runtime.vehicles.get(id)?.headlightsOn || isNight;
  const hw = spec.width / 2;
  const hl = spec.length / 2;
  const wheelY = -spec.height * 0.25;
  const textures = useMemo(() => getProceduralTextures(), []);

  return (
    <RigidBody
      ref={bodyRef}
      type="dynamic"
      colliders={false}
      position={[initialPos.x, initialPos.y, initialPos.z]}
      rotation={[0, initialRotY, 0]}
      mass={spec.category === "bus" ? 4200 : spec.category === "motorcycle" ? 260 : spec.category === "auto" ? 520 : 1200}
      linearDamping={0.4}
      angularDamping={4}
      enabledRotations={[false, true, false]}
    >
      <CuboidCollider args={[hw, spec.height * 0.42, hl]} />

      <group ref={chassisTiltRef}>
        {spec.category === "auto" ? (
          <>
            {/* Iconic NCR Green-Yellow Auto-Rickshaw */}
            <mesh position={[0, -0.1, -0.12]} castShadow receiveShadow>
              <boxGeometry args={[spec.width, spec.height * 0.34, spec.length * 0.85]} />
              <meshStandardMaterial color={paintColor} roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.32, -0.08]} castShadow>
              <boxGeometry args={[spec.width * 0.96, spec.height * 0.44, spec.length * 0.78]} />
              <meshStandardMaterial color={spec.accentColor} roughness={0.5} />
            </mesh>
            {/* Front windshield */}
            <mesh position={[0, 0.22, hl * 0.62]}>
              <boxGeometry args={[spec.width * 0.84, 0.56, 0.08]} />
              <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.15} />
            </mesh>
            {/* Single round headlight */}
            <mesh position={[0, -0.14, hl * 0.86]}>
              <cylinderGeometry args={[0.14, 0.14, 0.08, 12]} />
              <meshBasicMaterial color={liveLights ? "#fef9c3" : "#cbd5e1"} />
            </mesh>
            {/* 3 wheels (1 front, 2 rear) */}
            {[
              [0, wheelY - 0.1, hl * 0.72],
              [-hw + 0.06, wheelY - 0.1, -hl * 0.62],
              [hw - 0.06, wheelY - 0.1, -hl * 0.62],
            ].map(([wx, wy, wz], idx) => (
              <mesh
                key={`aw-${idx}`}
                ref={(el) => {
                  wheelRefs.current[idx] = el;
                }}
                position={[wx, wy, wz]}
                rotation={[0, 0, Math.PI / 2]}
                castShadow
              >
                <cylinderGeometry args={[spec.wheelRadius, spec.wheelRadius, 0.18, 12]} />
                <meshStandardMaterial color="#18181b" roughness={0.9} />
              </mesh>
            ))}
          </>
        ) : spec.category === "motorcycle" ? (
          <>
            {/* Agile Street Motorcycle */}
            <mesh position={[0, 0.04, 0]} castShadow>
              <boxGeometry args={[0.38, 0.34, spec.length * 0.74]} />
              <meshStandardMaterial color={paintColor} metalness={0.6} roughness={0.25} />
            </mesh>
            <mesh position={[0, 0.28, hl * 0.34]} castShadow>
              <boxGeometry args={[0.72, 0.08, 0.12]} />
              <meshStandardMaterial color="#1e293b" metalness={0.7} />
            </mesh>
            {/* Rider seat */}
            <mesh position={[0, 0.2, -0.25]}>
              <boxGeometry args={[0.32, 0.12, 0.72]} />
              <meshStandardMaterial color="#18181b" roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.12, hl * 0.76]}>
              <boxGeometry args={[0.24, 0.16, 0.08]} />
              <meshBasicMaterial color={liveLights ? "#fef9c3" : "#cbd5e1"} />
            </mesh>
            {/* 2 wheels */}
            {[
              [0, wheelY, hl * 0.66],
              [0, wheelY, -hl * 0.66],
            ].map(([wx, wy, wz], idx) => (
              <mesh
                key={`bw-${idx}`}
                ref={(el) => {
                  wheelRefs.current[idx] = el;
                }}
                position={[wx, wy, wz]}
                rotation={[0, 0, Math.PI / 2]}
                castShadow
              >
                <cylinderGeometry args={[spec.wheelRadius, spec.wheelRadius, 0.16, 14]} />
                <meshStandardMaterial color="#18181b" roughness={0.9} />
              </mesh>
            ))}
          </>
        ) : spec.category === "bus" ? (
          <>
            {/* Noida Rapid Low-Floor City Bus */}
            <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
              <boxGeometry args={[spec.width, spec.height * 0.82, spec.length]} />
              <meshStandardMaterial color={paintColor} metalness={0.35} roughness={0.38} />
            </mesh>
            {/* White roof band */}
            <mesh position={[0, spec.height * 0.52, 0]}>
              <boxGeometry args={[spec.width * 0.96, 0.22, spec.length * 0.96]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.4} />
            </mesh>
            {/* Panoramic tinted windows */}
            <mesh position={[0, 0.56, 0]}>
              <boxGeometry args={[spec.width + 0.04, 1.05, spec.length * 0.86]} />
              <meshStandardMaterial color="#0f172a" metalness={0.75} roughness={0.14} />
            </mesh>
            {/* LED Route Banner */}
            <mesh position={[0, 1.18, hl + 0.04]}>
              <planeGeometry args={[1.9, 0.52]} />
              <meshBasicMaterial map={textures.busBanner} />
            </mesh>
            {/* Headlights & Tail lights */}
            {[-hw * 0.72, hw * 0.72].map((lx, i) => (
              <mesh key={`bhl-${i}`} position={[lx, -0.5, hl + 0.04]}>
                <boxGeometry args={[0.42, 0.22, 0.06]} />
                <meshBasicMaterial color={liveLights ? "#fef9c3" : "#cbd5e1"} />
              </mesh>
            ))}
            {[
              [-hw - 0.04, wheelY - 0.22, hl * 0.62],
              [hw + 0.04, wheelY - 0.22, hl * 0.62],
              [-hw - 0.04, wheelY - 0.22, -hl * 0.58],
              [hw + 0.04, wheelY - 0.22, -hl * 0.58],
            ].map(([wx, wy, wz], idx) => (
              <mesh
                key={`busw-${idx}`}
                ref={(el) => {
                  wheelRefs.current[idx] = el;
                }}
                position={[wx, wy, wz]}
                rotation={[0, 0, Math.PI / 2]}
                castShadow
              >
                <cylinderGeometry args={[spec.wheelRadius, spec.wheelRadius, 0.34, 14]} />
                <meshStandardMaterial color="#18181b" roughness={0.9} />
              </mesh>
            ))}
          </>
        ) : spec.category === "sports" ? (
          <>
            {/* Low-slung NCR Apex GT Sports Coupe */}
            <mesh position={[0, -0.08, 0]} castShadow receiveShadow>
              <boxGeometry args={[spec.width, spec.height * 0.48, spec.length]} />
              <meshStandardMaterial color={paintColor} metalness={0.78} roughness={0.18} />
            </mesh>
            {/* Wide black racing stripe */}
            <mesh position={[0, 0.21, 0]}>
              <boxGeometry args={[0.42, 0.04, spec.length * 0.96]} />
              <meshStandardMaterial color={spec.accentColor} roughness={0.3} />
            </mesh>
            {/* Sleek tinted cockpit */}
            <mesh position={[0, 0.28, -0.25]} castShadow>
              <boxGeometry args={[spec.width * 0.78, 0.4, spec.length * 0.48]} />
              <meshStandardMaterial color="#09090b" metalness={0.85} roughness={0.1} />
            </mesh>
            {/* Rear GT carbon spoiler wing */}
            <mesh position={[0, 0.42, -hl + 0.24]} castShadow>
              <boxGeometry args={[spec.width * 0.95, 0.08, 0.38]} />
              <meshStandardMaterial color="#18181b" metalness={0.6} roughness={0.28} />
            </mesh>
            <mesh position={[-0.62, 0.24, -hl + 0.24]}>
              <boxGeometry args={[0.08, 0.32, 0.16]} />
              <meshStandardMaterial color="#18181b" />
            </mesh>
            <mesh position={[0.62, 0.24, -hl + 0.24]}>
              <boxGeometry args={[0.08, 0.32, 0.16]} />
              <meshStandardMaterial color="#18181b" />
            </mesh>
            {/* Headlights & Taillight bar */}
            {[-hw * 0.65, hw * 0.65].map((lx, i) => (
              <mesh key={`shl-${i}`} position={[lx, -0.02, hl + 0.02]}>
                <boxGeometry args={[0.38, 0.14, 0.05]} />
                <meshBasicMaterial color={liveLights ? "#fef9c3" : "#e2e8f0"} />
              </mesh>
            ))}
            <mesh position={[0, 0.04, -hl - 0.02]}>
              <boxGeometry args={[spec.width * 0.84, 0.1, 0.05]} />
              <meshBasicMaterial color="#ef4444" />
            </mesh>
            {/* 4 low-profile wheels */}
            {[
              [-hw - 0.05, wheelY - 0.02, hl * 0.62],
              [hw + 0.05, wheelY - 0.02, hl * 0.62],
              [-hw - 0.05, wheelY - 0.02, -hl * 0.62],
              [hw + 0.05, wheelY - 0.02, -hl * 0.62],
            ].map(([wx, wy, wz], idx) => (
              <mesh
                key={`sw-${idx}`}
                ref={(el) => {
                  wheelRefs.current[idx] = el;
                }}
                position={[wx, wy, wz]}
                rotation={[0, 0, Math.PI / 2]}
                castShadow
              >
                <cylinderGeometry args={[spec.wheelRadius, spec.wheelRadius, 0.28, 16]} />
                <meshStandardMaterial color="#18181b" roughness={0.88} />
              </mesh>
            ))}
          </>
        ) : spec.category === "truck" ? (
          <>
            {/* Yamuna Cargo 16T — Decorated Indian Highway Truck */}
            {/* Forward Cab */}
            <mesh position={[0, 0.05, hl * 0.62]} castShadow>
              <boxGeometry args={[spec.width * 0.96, spec.height * 0.72, spec.length * 0.34]} />
              <meshStandardMaterial color={paintColor} metalness={0.35} roughness={0.45} />
            </mesh>
            <mesh position={[0, 0.36, hl * 0.8]}>
              <boxGeometry args={[spec.width * 0.84, 0.78, 0.08]} />
              <meshStandardMaterial color="#0f172a" metalness={0.75} roughness={0.14} />
            </mesh>
            {/* Rear Tarp Freight Bed */}
            <mesh position={[0, 0.28, -hl * 0.22]} castShadow receiveShadow>
              <boxGeometry args={[spec.width, spec.height * 0.82, spec.length * 0.64]} />
              <meshStandardMaterial color={spec.accentColor} roughness={0.82} />
            </mesh>
            {/* 6 Heavy-Duty Wheels */}
            {[
              [-hw - 0.05, wheelY - 0.22, hl * 0.64],
              [hw + 0.05, wheelY - 0.22, hl * 0.64],
              [-hw - 0.05, wheelY - 0.22, -hl * 0.22],
              [hw + 0.05, wheelY - 0.22, -hl * 0.22],
              [-hw - 0.05, wheelY - 0.22, -hl * 0.68],
              [hw + 0.05, wheelY - 0.22, -hl * 0.68],
            ].map(([wx, wy, wz], idx) => (
              <mesh
                key={`tw-${idx}`}
                ref={(el) => {
                  wheelRefs.current[idx] = el;
                }}
                position={[wx, wy, wz]}
                rotation={[0, 0, Math.PI / 2]}
                castShadow
              >
                <cylinderGeometry args={[spec.wheelRadius, spec.wheelRadius, 0.34, 12]} />
                <meshStandardMaterial color="#18181b" roughness={0.92} />
              </mesh>
            ))}
          </>
        ) : (
          <>
            {/* Lower painted body */}
            <mesh position={[0, 0, 0]} castShadow receiveShadow>
              <boxGeometry args={[spec.width, spec.height * 0.46, spec.length]} />
              <meshStandardMaterial color={paintColor} metalness={0.55} roughness={0.28} />
            </mesh>
            {/* Accent side racing stripe */}
            <mesh position={[0, -spec.height * 0.05, 0]}>
              <boxGeometry args={[spec.width + 0.02, 0.12, spec.length * 0.72]} />
              <meshStandardMaterial color={spec.accentColor} roughness={0.35} />
            </mesh>
            {/* Cabin greenhouse */}
            <mesh position={[0, spec.height * 0.38, -spec.length * 0.06]} castShadow>
              <boxGeometry args={[spec.width * 0.84, spec.height * 0.38, spec.length * 0.56]} />
              <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.14} />
            </mesh>
            {/* Roof cap */}
            <mesh position={[0, spec.height * 0.58, -spec.length * 0.06]}>
              <boxGeometry args={[spec.width * 0.8, 0.08, spec.length * 0.5]} />
              <meshStandardMaterial color={paintColor} metalness={0.5} roughness={0.3} />
            </mesh>
            {/* Headlights */}
            {[-hw * 0.65, hw * 0.65].map((lx, i) => (
              <mesh key={`hl-${i}`} position={[lx, 0.05, hl + 0.02]}>
                <boxGeometry args={[0.36, 0.18, 0.06]} />
                <meshBasicMaterial color={liveLights ? "#fef9c3" : "#cbd5e1"} />
              </mesh>
            ))}
            {/* Brake / Tail lights */}
            {[-hw * 0.65, hw * 0.65].map((lx, i) => (
              <mesh key={`tl-${i}`} position={[lx, 0.08, -hl - 0.02]}>
                <boxGeometry args={[0.42, 0.16, 0.06]} />
                <meshBasicMaterial color="#ef4444" />
              </mesh>
            ))}
            {/* Wheels */}
            {[
              [-hw - 0.04, wheelY, hl * 0.62],
              [hw + 0.04, wheelY, hl * 0.62],
              [-hw - 0.04, wheelY, -hl * 0.62],
              [hw + 0.04, wheelY, -hl * 0.62],
            ].map(([wx, wy, wz], idx) => (
              <mesh
                key={`wh-${idx}`}
                ref={(el) => {
                  wheelRefs.current[idx] = el;
                }}
                position={[wx, wy, wz]}
                rotation={[0, 0, Math.PI / 2]}
                castShadow
              >
                <cylinderGeometry args={[spec.wheelRadius, spec.wheelRadius, 0.26, 14]} />
                <meshStandardMaterial color="#18181b" roughness={0.9} />
              </mesh>
            ))}
          </>
        )}

        {/* Collision sparks flash */}
        <mesh ref={sparkRef} visible={false} position={[0, 0.2, hl + 0.1]}>
          <dodecahedronGeometry args={[0.45, 0]} />
          <meshBasicMaterial color="#fde047" transparent opacity={0.9} />
        </mesh>

        {/* Dynamic spotlight beam at night */}
        {liveLights && runtime.inVehicleId === id && (
          <pointLight position={[0, 0.4, hl + 1.5]} color="#fef08a" intensity={18} distance={28} />
        )}
      </group>
    </RigidBody>
  );
}

/** Manages world vehicles, proximity enter/exit prompts, and Fuel Station refuel. */
export function VehicleSystem() {
  const pushToast = useGameStore((s) => s.pushToast);

  useFrame(() => {
    if (runtime.inVehicleId) {
      const distFuel = distance2D(runtime.playerPos.x, runtime.playerPos.z, -82, 54);
      if (distFuel < 15) {
        runtime.interactionPrompt = "[F] Refuel & Repair at NCR Station (Free Demo)";
      } else {
        runtime.interactionPrompt = "[E] Exit Vehicle  •  [H] Horn  •  [L] Lights";
      }
      runtime.nearestVehicleId = null;
      return;
    }

    gameAudio.updateEngine(false, 0);

    let closestId: string | null = null;
    let closestName: string | null = null;
    let minDist = 5.4;

    for (const [, v] of runtime.vehicles) {
      const d = distance2D(runtime.playerPos.x, runtime.playerPos.z, v.x, v.z);
      if (d < minDist) {
        minDist = d;
        closestId = v.id;
        closestName = v.name;
      }
    }

    runtime.nearestVehicleId = closestId;
    runtime.nearestVehicleName = closestName;
    runtime.interactionPrompt = closestId ? `[E] Drive ${closestName}` : null;
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const state = useGameStore.getState();
      if (state.screen !== "playing") return;
      const kb = state.settings.keyBindings;

      if (e.code === kb.enterExit) {
        if (runtime.inVehicleId) {
          const v = runtime.vehicles.get(runtime.inVehicleId);
          runtime.inVehicleId = null;
          if (v) {
            runtime.teleportTarget = {
              x: v.x + Math.cos(v.rotY) * 2.4,
              y: 1.2,
              z: v.z - Math.sin(v.rotY) * 2.4,
            };
          }
          gameAudio.playUiChime("click");
        } else if (runtime.nearestVehicleId) {
          runtime.inVehicleId = runtime.nearestVehicleId;
          gameAudio.unlock();
          gameAudio.playUiChime("coin");
          pushToast(`Entered ${runtime.nearestVehicleName}`, "info");
        }
      } else if (e.code === kb.resetVehicle && runtime.inVehicleId) {
        const v = runtime.vehicles.get(runtime.inVehicleId);
        if (v) v.resetRequested = true;
      } else if (e.code === kb.horn && runtime.inVehicleId) {
        runtime.hornPulse++;
        runtime.hornTimestamp = performance.now();
        runtime.hornPos = { ...runtime.playerPos };
        gameAudio.playHorn();
      } else if (e.code === kb.lights && runtime.inVehicleId) {
        const v = runtime.vehicles.get(runtime.inVehicleId);
        if (v) {
          v.headlightsOn = !v.headlightsOn;
          pushToast(`Headlights ${v.headlightsOn ? "ON" : "OFF"}`, "info");
        }
      } else if (e.code === kb.interact && runtime.inVehicleId) {
        const distFuel = distance2D(runtime.playerPos.x, runtime.playerPos.z, -82, 54);
        if (distFuel < 15) {
          const v = runtime.vehicles.get(runtime.inVehicleId);
          if (v) {
            v.fuel = 100;
            v.damage = 0;
            gameAudio.playUiChime("mission");
            pushToast("Tank filled & vehicle tuned at NCR Fuel Station!", "success");
          }
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pushToast]);

  return (
    <group>
      {INITIAL_WORLD_VEHICLES.map((v) => (
        <DrivableVehicle
          key={v.id}
          id={v.id}
          modelId={v.modelId}
          initialColor={v.color}
          initialPos={v.position}
          initialRotY={v.rotationY}
        />
      ))}
    </group>
  );
}
