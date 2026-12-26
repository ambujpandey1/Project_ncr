"use client";

/**
 * Arcade Action Sandbox for PROJECT NCR:
 * - Weapon switching (1: Unarmed, 2: Stun Pistol, 3: Pulse Carbine)
 * - Left-click / G / mobile FIRE button fires glowing tracer beams + muzzle flash
 * - Shootable street target crates across Sector 18 & Sector 62/63 (+₹400, +40 XP)
 * - Wanted Heat Stars (0..5) + flashing red/blue NCR Police Patrol SUV chasing player!
 */
import { useEffect, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { runtime } from "@/game/runtime";
import { useGameStore } from "@/game/store";
import { gameAudio } from "@/game/audio";

interface TargetCrate {
  id: string;
  x: number;
  z: number;
  hp: number;
  respawnTimer: number;
}

const INITIAL_TARGETS: TargetCrate[] = [
  { id: "t1", x: 18, z: -22, hp: 2, respawnTimer: 0 },
  { id: "t2", x: -20, z: -32, hp: 2, respawnTimer: 0 },
  { id: "t3", x: 38, z: -60, hp: 2, respawnTimer: 0 },
  { id: "t4", x: -12, z: -475, hp: 2, respawnTimer: 0 },
  { id: "t5", x: 26, z: -470, hp: 2, respawnTimer: 0 },
  { id: "t6", x: 54, z: -502, hp: 2, respawnTimer: 0 },
];

export function ActionSystem() {
  const { camera } = useThree();
  const screen = useGameStore((s) => s.screen);
  const weaponId = useGameStore((s) => s.weaponId);
  const wantedStars = useGameStore((s) => s.wantedStars);
  const setWeapon = useGameStore((s) => s.setWeapon);
  const setAmmo = useGameStore((s) => s.setAmmo);
  const setWantedStars = useGameStore((s) => s.setWantedStars);
  const addMoney = useGameStore((s) => s.addMoney);
  const setHealth = useGameStore((s) => s.setHealth);
  const pushToast = useGameStore((s) => s.pushToast);

  const targetsRef = useRef<TargetCrate[]>(INITIAL_TARGETS.map((t) => ({ ...t })));
  const targetMeshesRef = useRef<(THREE.Mesh | null)[]>([]);
  const tracerRef = useRef<THREE.Mesh>(null);
  const tracerTimerRef = useRef(0);
  const policeRef = useRef<THREE.Group>(null);
  const policePosRef = useRef({ x: -140, z: -155, rotY: 0 });
  const sirenTimerRef = useRef(0);
  const sirenHighRef = useRef(false);
  const redLightRef = useRef<THREE.Mesh>(null);
  const blueLightRef = useRef<THREE.Mesh>(null);
  const [, forceTick] = useState(0);

  // Keyboard shortcuts for weapon switching (1/2/3), firing (G), reloading (R on foot)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = useGameStore.getState();
      if (s.screen !== "playing") return;
      if (e.code === "Digit1") setWeapon("none");
      else if (e.code === "Digit2") setWeapon("pistol");
      else if (e.code === "Digit3") setWeapon("carbine");
      else if (e.code === "KeyG") runtime.fireRequested = true;
      else if (e.code === "KeyR" && !runtime.inVehicleId && s.weaponId !== "none") {
        setAmmo(s.weaponId === "carbine" ? 30 : 12);
        pushToast("Reloaded!", "info");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pushToast, setAmmo, setWeapon]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (screen !== "playing") return;

    // Handle firing request
    if (runtime.fireRequested) {
      runtime.fireRequested = false;
      const s = useGameStore.getState();
      if (s.weaponId !== "none" && s.ammo > 0) {
        setAmmo(s.ammo - 1);
        gameAudio.playShot(s.weaponId);
        runtime.lastCrimeTime = performance.now();
        if (s.wantedStars === 0) {
          setWantedStars(1);
          pushToast("Wanted ★ — NCR Police Patrol alerted!", "warning");
        }

        // Tracer beam straight ahead from camera
        const dir = new THREE.Vector3();
        camera.getWorldDirection(dir);
        const start = new THREE.Vector3(
          runtime.playerPos.x + dir.x * 1.1,
          runtime.playerPos.y + 0.5,
          runtime.playerPos.z + dir.z * 1.1
        );
        const hitLen = 36;
        if (tracerRef.current) {
          tracerRef.current.position.copy(start).addScaledVector(dir, hitLen / 2);
          tracerRef.current.lookAt(start.clone().addScaledVector(dir, hitLen));
          tracerRef.current.visible = true;
          tracerTimerRef.current = 0.09;
        }

        // Simple hit test against shootable street target crates
        targetsRef.current.forEach((t) => {
          if (t.hp <= 0) return;
          const toTarget = new THREE.Vector3(t.x - start.x, 0, t.z - start.z);
          const dist = toTarget.length();
          if (dist < 42) {
            const flatDir = new THREE.Vector3(dir.x, 0, dir.z).normalize();
            if (toTarget.normalize().dot(flatDir) > 0.88) {
              t.hp -= 1;
              if (t.hp <= 0) {
                t.respawnTimer = 18;
                addMoney(400, 40);
                setWantedStars(Math.min(5, s.wantedStars + 1));
                gameAudio.playUiChime("coin");
                pushToast("Target smashed! +₹400 • Wanted heat increased!", "success");
              }
            }
          }
        });
      }
    }

    if (tracerTimerRef.current > 0 && tracerRef.current) {
      tracerTimerRef.current -= dt;
      if (tracerTimerRef.current <= 0) tracerRef.current.visible = false;
    }

    // Update target crates visibility & respawn
    targetsRef.current.forEach((t, i) => {
      const m = targetMeshesRef.current[i];
      if (t.hp <= 0) {
        t.respawnTimer -= dt;
        if (t.respawnTimer <= 0) t.hp = 2;
      }
      if (m) m.visible = t.hp > 0;
    });

    // NCR Police Patrol SUV chase AI when wantedStars >= 1
    if (wantedStars > 0 && policeRef.current) {
      policeRef.current.visible = true;
      const pp = policePosRef.current;
      const dx = runtime.playerPos.x - pp.x;
      const dz = runtime.playerPos.z - pp.z;
      const dist = Math.hypot(dx, dz);

      const patrolSpeed = Math.min(26, 11 + wantedStars * 2.5);
      if (dist > 6.5) {
        pp.x += (dx / dist) * patrolSpeed * dt;
        pp.z += (dz / dist) * patrolSpeed * dt;
        pp.rotY = Math.atan2(dx, dz);
      } else {
        // Gentle bump drains small health if cornered
        const curHp = useGameStore.getState().health;
        if (curHp > 5) {
          setHealth(curHp - dt * 6);
        } else {
          // Hospital recovery reset
          setHealth(100);
          setWantedStars(0);
          runtime.inVehicleId = null;
          runtime.teleportTarget = { x: 175, y: 1.4, z: -140 };
          pushToast("Recovered at Sector 27 Medical Center. Wanted cleared!", "info");
        }
      }
      policeRef.current.position.set(pp.x, 0.85, pp.z);
      policeRef.current.rotation.y = pp.rotY;

      // Siren flash & blip
      sirenTimerRef.current += dt;
      if (sirenTimerRef.current > 0.36) {
        sirenTimerRef.current = 0;
        sirenHighRef.current = !sirenHighRef.current;
        if (dist < 65) gameAudio.playSirenBlip(sirenHighRef.current);
        if (redLightRef.current && blueLightRef.current) {
          (redLightRef.current.material as THREE.MeshBasicMaterial).color.set(
            sirenHighRef.current ? "#ef4444" : "#331111"
          );
          (blueLightRef.current.material as THREE.MeshBasicMaterial).color.set(
            sirenHighRef.current ? "#111133" : "#3b82f6"
          );
        }
      }

      // Cool down heat after 22s out of crime
      if (performance.now() - runtime.lastCrimeTime > 22000) {
        runtime.lastCrimeTime = performance.now();
        setWantedStars(wantedStars - 1);
        forceTick((x) => x + 1);
      }
    } else if (policeRef.current) {
      policeRef.current.visible = false;
    }
  });

  return (
    <group>
      {/* Glowing tracer laser beam */}
      <mesh ref={tracerRef} visible={false}>
        <boxGeometry args={[0.09, 0.09, 36]} />
        <meshBasicMaterial color={weaponId === "carbine" ? "#38bdf8" : "#fde047"} />
      </mesh>

      {/* Shootable rival target crates */}
      {INITIAL_TARGETS.map((t, i) => (
        <mesh
          key={t.id}
          ref={(el) => {
            targetMeshesRef.current[i] = el;
          }}
          position={[t.x, 1.0, t.z]}
          castShadow
        >
          <boxGeometry args={[1.3, 1.9, 1.3]} />
          <meshStandardMaterial color="#e11d48" emissive="#be123c" emissiveIntensity={0.35} roughness={0.45} />
        </mesh>
      ))}

      {/* Flashing Red/Blue NCR Police Patrol SUV */}
      <group ref={policeRef} visible={false}>
        <mesh castShadow>
          <boxGeometry args={[2.1, 0.9, 4.6]} />
          <meshStandardMaterial color="#f8fafc" metalness={0.45} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.65, -0.25]} castShadow>
          <boxGeometry args={[1.82, 0.62, 2.5]} />
          <meshStandardMaterial color="#1e3a8a" metalness={0.5} roughness={0.28} />
        </mesh>
        <mesh ref={redLightRef} position={[-0.45, 1.06, -0.1]}>
          <boxGeometry args={[0.55, 0.18, 0.28]} />
          <meshBasicMaterial color="#ef4444" />
        </mesh>
        <mesh ref={blueLightRef} position={[0.45, 1.06, -0.1]}>
          <boxGeometry args={[0.55, 0.18, 0.28]} />
          <meshBasicMaterial color="#3b82f6" />
        </mesh>
      </group>
    </group>
  );
}
