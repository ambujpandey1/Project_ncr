"use client";

/**
 * Real Skeletal GLB Animation Controller using @react-three/drei `useAnimations`.
 * Automatically scales & grounds any Mixamo / Blender humanoid .glb to 1.72m
 * and crossfades Idle, Walk, Run/Sprint, and Jump clips cleanly based on live state.
 */
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useAnimations } from "@react-three/drei";
import * as THREE from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { runtime } from "@/game/runtime";

function findClip(names: string[], patterns: string[]): string | null {
  for (const pat of patterns) {
    const match = names.find((n) => n.toLowerCase().includes(pat));
    if (match) return match;
  }
  return null;
}

export function GlbCharacterRig({ gltf }: { gltf: GLTF }) {
  const rootRef = useRef<THREE.Group>(null);
  const currentClipRef = useRef<string | null>(null);

  // Auto-normalize height to ~1.72m & ground feet cleanly at y = 0
  const { normalizedScale, yOffset } = useMemo(() => {
    const box = new THREE.Box3().setFromObject(gltf.scene);
    const size = new THREE.Vector3();
    box.getSize(size);
    const h = size.y > 0.05 ? size.y : 1.72;
    const scale = 1.72 / h;
    const offset = -box.min.y * scale;
    return { normalizedScale: scale, yOffset: offset };
  }, [gltf.scene]);

  const { actions, names } = useAnimations(gltf.animations, rootRef);

  const clipMap = useMemo(
    () => ({
      idle: findClip(names, ["idle", "breath", "stand"]),
      walk: findClip(names, ["walk", "strut"]),
      run: findClip(names, ["run", "sprint", "jog"]),
      jump: findClip(names, ["jump", "air"]),
      sit: findClip(names, ["sit", "drive"]),
    }),
    [names]
  );

  // Start default idle/first clip on mount
  useEffect(() => {
    const initial = clipMap.idle ?? names[0] ?? null;
    if (initial && actions[initial]) {
      actions[initial]?.reset().fadeIn(0.2).play();
      currentClipRef.current = initial;
    }
    return () => {
      Object.values(actions).forEach((a) => a?.stop());
    };
  }, [actions, clipMap.idle, names]);

  useFrame(() => {
    if (names.length === 0) return;

    const desired = runtime.inVehicleId
      ? clipMap.sit ?? clipMap.idle
      : !runtime.isGrounded
        ? clipMap.jump ?? clipMap.run ?? clipMap.idle
        : runtime.isMoving
          ? runtime.isSprinting
            ? clipMap.run ?? clipMap.walk
            : clipMap.walk ?? clipMap.run
          : clipMap.idle ?? names[0];

    if (desired && desired !== currentClipRef.current && actions[desired]) {
      const prev = currentClipRef.current ? actions[currentClipRef.current] : null;
      const next = actions[desired];
      prev?.fadeOut(0.18);
      next?.reset().fadeIn(0.18).play();
      currentClipRef.current = desired;
    }
  });

  return (
    <group ref={rootRef}>
      {/* Contact shadow disc */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
        <circleGeometry args={[0.38, 14]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.34} depthWrite={false} />
      </mesh>
      <primitive object={gltf.scene} scale={normalizedScale} position={[0, yOffset, 0]} />
    </group>
  );
}
