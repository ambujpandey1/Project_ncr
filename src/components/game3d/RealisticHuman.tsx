"use client";

/**
 * Realistic sculpted human avatar for PROJECT NCR player character & NPCs.
 * Uses smooth capsules, tapered torso, collar, face features, styled hair, sneakers,
 * and articulated shoulder/elbow/hip joints.
 */
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export interface RealisticHumanProps {
  skinColor: string;
  shirtColor: string;
  pantsColor: string;
  hairColor: string;
  hairStyle?: "short" | "spiky" | "long" | "bun" | "buzz";
  shoeColor?: string;
  accentColor?: string;
  hasBackpack?: boolean;
  hasCap?: boolean;
  hasWatch?: boolean;
  isSunglasses?: boolean;
  speed?: number; // m/s drives stride animation smoothly
  isSprinting?: boolean;
  isCrouching?: boolean;
  idleWave?: boolean;
}

export function RealisticHuman({
  skinColor,
  shirtColor,
  pantsColor,
  hairColor,
  hairStyle = "short",
  shoeColor = "#e2e8f0",
  accentColor = "#0f172a",
  hasBackpack = false,
  hasCap = false,
  hasWatch = false,
  isSunglasses = false,
  speed = 0,
  isSprinting = false,
  isCrouching = false,
  idleWave = false,
}: RealisticHumanProps) {
  const rootRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const phaseRef = useRef(0);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const moving = speed > 0.25;

    if (rootRef.current) {
      const targetScaleY = isCrouching ? 0.78 : 1;
      rootRef.current.scale.y = THREE.MathUtils.lerp(rootRef.current.scale.y, targetScaleY, dt * 10);
      // Subtle breathing bob while idle, crisp stride bounce while walking
      rootRef.current.position.y = moving
        ? Math.abs(Math.sin(phaseRef.current)) * (isSprinting ? 0.08 : 0.04)
        : Math.sin(t * 2.2) * 0.012;
    }

    if (moving) {
      phaseRef.current += dt * (isSprinting ? 13 : 8.5) * Math.min(1.4, Math.max(0.6, speed / 5));
      const swing = Math.sin(phaseRef.current) * (isSprinting ? 0.7 : 0.48);
      if (leftLegRef.current) leftLegRef.current.rotation.x = swing;
      if (rightLegRef.current) rightLegRef.current.rotation.x = -swing;
      if (leftArmRef.current) leftArmRef.current.rotation.x = -swing * 0.85;
      if (rightArmRef.current) rightArmRef.current.rotation.x = swing * 0.85;
      if (headRef.current) headRef.current.rotation.x = isSprinting ? 0.12 : 0.02;
    } else {
      if (leftLegRef.current) leftLegRef.current.rotation.x *= 0.85;
      if (rightLegRef.current) rightLegRef.current.rotation.x *= 0.85;
      if (leftArmRef.current) leftArmRef.current.rotation.x *= 0.85;
      if (rightArmRef.current) {
        if (idleWave) {
          rightArmRef.current.rotation.z = -2.4 + Math.sin(t * 6) * 0.28;
          rightArmRef.current.rotation.x = 0.2;
        } else {
          rightArmRef.current.rotation.z *= 0.85;
          rightArmRef.current.rotation.x *= 0.85;
        }
      }
      if (headRef.current) {
        headRef.current.rotation.y = Math.sin(t * 0.9) * 0.12;
        headRef.current.rotation.x = 0;
      }
    }
  });

  return (
    <group ref={rootRef}>
      {/* Grounded ambient contact shadow disc (instant realism on bright North-Indian roads) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
        <circleGeometry args={[0.38, 14]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.34} depthWrite={false} />
      </mesh>
      {/* Left Leg Pivot (Hip) */}
      <group ref={leftLegRef} position={[-0.12, 0.86, 0]}>
        <mesh position={[0, -0.22, 0]} castShadow>
          <capsuleGeometry args={[0.088, 0.28, 6, 10]} />
          <meshStandardMaterial color={pantsColor} roughness={0.86} />
        </mesh>
        <mesh position={[0, -0.56, 0]} castShadow>
          <capsuleGeometry args={[0.072, 0.26, 6, 10]} />
          <meshStandardMaterial color={pantsColor} roughness={0.86} />
        </mesh>
        {/* Sneaker */}
        <mesh position={[0, -0.78, 0.06]} castShadow>
          <boxGeometry args={[0.14, 0.1, 0.26]} />
          <meshStandardMaterial color={shoeColor} roughness={0.65} />
        </mesh>
      </group>

      {/* Right Leg Pivot (Hip) */}
      <group ref={rightLegRef} position={[0.12, 0.86, 0]}>
        <mesh position={[0, -0.22, 0]} castShadow>
          <capsuleGeometry args={[0.088, 0.28, 6, 10]} />
          <meshStandardMaterial color={pantsColor} roughness={0.86} />
        </mesh>
        <mesh position={[0, -0.56, 0]} castShadow>
          <capsuleGeometry args={[0.072, 0.26, 6, 10]} />
          <meshStandardMaterial color={pantsColor} roughness={0.86} />
        </mesh>
        <mesh position={[0, -0.78, 0.06]} castShadow>
          <boxGeometry args={[0.14, 0.1, 0.26]} />
          <meshStandardMaterial color={shoeColor} roughness={0.65} />
        </mesh>
      </group>

      {/* Pelvis / Belt */}
      <mesh position={[0, 0.88, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.19, 0.14, 12]} />
        <meshStandardMaterial color={accentColor} roughness={0.75} />
      </mesh>

      {/* Sculpted Torso / Jacket */}
      <mesh position={[0, 1.18, 0]} castShadow>
        <capsuleGeometry args={[0.21, 0.28, 8, 14]} />
        <meshStandardMaterial color={shirtColor} roughness={0.62} />
      </mesh>
      {/* Front zipper / inner shirt stripe */}
      <mesh position={[0, 1.18, 0.205]}>
        <boxGeometry args={[0.07, 0.44, 0.025]} />
        <meshStandardMaterial color={accentColor} roughness={0.5} />
      </mesh>
      {/* Collar */}
      <mesh position={[0, 1.44, 0]}>
        <cylinderGeometry args={[0.11, 0.15, 0.08, 12]} />
        <meshStandardMaterial color={shirtColor} roughness={0.65} />
      </mesh>

      {/* Optional Backpack */}
      {hasBackpack && (
        <group position={[0, 1.18, -0.21]}>
          <mesh castShadow>
            <boxGeometry args={[0.3, 0.38, 0.16]} />
            <meshStandardMaterial color="#1e293b" roughness={0.78} />
          </mesh>
          <mesh position={[0, 0.06, -0.09]}>
            <boxGeometry args={[0.22, 0.14, 0.03]} />
            <meshStandardMaterial color="#f59e0b" roughness={0.5} />
          </mesh>
        </group>
      )}

      {/* Left Arm Pivot (Shoulder) */}
      <group ref={leftArmRef} position={[-0.27, 1.38, 0]}>
        <mesh position={[0, -0.18, 0]} castShadow>
          <capsuleGeometry args={[0.068, 0.24, 6, 10]} />
          <meshStandardMaterial color={shirtColor} roughness={0.65} />
        </mesh>
        <mesh position={[0, -0.46, 0.02]} castShadow>
          <capsuleGeometry args={[0.056, 0.22, 6, 10]} />
          <meshStandardMaterial color={skinColor} roughness={0.68} />
        </mesh>
        <mesh position={[0, -0.62, 0.03]}>
          <sphereGeometry args={[0.055, 8, 8]} />
          <meshStandardMaterial color={skinColor} roughness={0.7} />
        </mesh>
        {hasWatch && (
          <mesh position={[0, -0.54, 0.02]}>
            <cylinderGeometry args={[0.062, 0.062, 0.04, 10]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.85} roughness={0.2} />
          </mesh>
        )}
      </group>

      {/* Right Arm Pivot (Shoulder) */}
      <group ref={rightArmRef} position={[0.27, 1.38, 0]}>
        <mesh position={[0, -0.18, 0]} castShadow>
          <capsuleGeometry args={[0.068, 0.24, 6, 10]} />
          <meshStandardMaterial color={shirtColor} roughness={0.65} />
        </mesh>
        <mesh position={[0, -0.46, 0.02]} castShadow>
          <capsuleGeometry args={[0.056, 0.22, 6, 10]} />
          <meshStandardMaterial color={skinColor} roughness={0.68} />
        </mesh>
        <mesh position={[0, -0.62, 0.03]}>
          <sphereGeometry args={[0.055, 8, 8]} />
          <meshStandardMaterial color={skinColor} roughness={0.7} />
        </mesh>
      </group>

      {/* Neck & Head Group */}
      <group ref={headRef} position={[0, 1.48, 0]}>
        <mesh position={[0, 0.04, 0]}>
          <cylinderGeometry args={[0.068, 0.078, 0.12, 10]} />
          <meshStandardMaterial color={skinColor} roughness={0.68} />
        </mesh>
        {/* Sculpted Head */}
        <mesh position={[0, 0.2, 0]} castShadow>
          <sphereGeometry args={[0.165, 16, 16]} />
          <meshStandardMaterial color={skinColor} roughness={0.62} />
        </mesh>
        {/* Ears */}
        <mesh position={[-0.16, 0.2, 0]}>
          <sphereGeometry args={[0.036, 8, 8]} />
          <meshStandardMaterial color={skinColor} roughness={0.7} />
        </mesh>
        <mesh position={[0.16, 0.2, 0]}>
          <sphereGeometry args={[0.036, 8, 8]} />
          <meshStandardMaterial color={skinColor} roughness={0.7} />
        </mesh>
        {/* Nose */}
        <mesh position={[0, 0.19, 0.162]}>
          <coneGeometry args={[0.025, 0.055, 6]} />
          <meshStandardMaterial color={skinColor} roughness={0.65} />
        </mesh>
        {/* Eyes / Aviator Sunglasses */}
        {isSunglasses ? (
          <mesh position={[0, 0.225, 0.148]}>
            <boxGeometry args={[0.2, 0.055, 0.03]} />
            <meshStandardMaterial color="#09090b" metalness={0.85} roughness={0.12} />
          </mesh>
        ) : (
          <>
            <mesh position={[-0.055, 0.225, 0.148]}>
              <sphereGeometry args={[0.018, 6, 6]} />
              <meshBasicMaterial color="#18181b" />
            </mesh>
            <mesh position={[0.055, 0.225, 0.148]}>
              <sphereGeometry args={[0.018, 6, 6]} />
              <meshBasicMaterial color="#18181b" />
            </mesh>
          </>
        )}
        {/* Styled Hair / Cap */}
        <mesh position={[0, 0.275, -0.02]}>
          <sphereGeometry args={[hairStyle === "buzz" ? 0.168 : 0.174, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
          <meshStandardMaterial color={hasCap ? "#1e293b" : hairColor} roughness={0.88} />
        </mesh>
        {!hasCap && hairStyle === "long" && (
          <mesh position={[0, 0.16, -0.145]}>
            <boxGeometry args={[0.26, 0.34, 0.1]} />
            <meshStandardMaterial color={hairColor} roughness={0.88} />
          </mesh>
        )}
        {!hasCap && hairStyle === "bun" && (
          <mesh position={[0, 0.28, -0.175]}>
            <sphereGeometry args={[0.075, 10, 10]} />
            <meshStandardMaterial color={hairColor} roughness={0.88} />
          </mesh>
        )}
        {!hasCap && hairStyle === "spiky" && (
          <group position={[0, 0.36, 0]}>
            {[-0.07, 0, 0.07].map((sx) => (
              <mesh key={sx} position={[sx, 0, 0.02]}>
                <coneGeometry args={[0.04, 0.11, 6]} />
                <meshStandardMaterial color={hairColor} roughness={0.85} />
              </mesh>
            ))}
          </group>
        )}
        {hasCap && (
          <mesh position={[0, 0.265, 0.145]} rotation={[0.15, 0, 0]}>
            <boxGeometry args={[0.22, 0.025, 0.18]} />
            <meshStandardMaterial color="#f59e0b" roughness={0.6} />
          </mesh>
        )}
      </group>
    </group>
  );
}
