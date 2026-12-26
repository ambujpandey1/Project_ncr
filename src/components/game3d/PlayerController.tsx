"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { CapsuleCollider, RigidBody, type RapierRigidBody } from "@react-three/rapier";
import * as THREE from "three";
import { loadOptionalGlb } from "@/game/world/gltfLoader";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { GlbCharacterRig } from "./GlbCharacterRig";
import {
  CHARACTER_ROSTER,
  PLAYER_CAPSULE_HALF_HEIGHT,
  PLAYER_CAPSULE_RADIUS,
  PLAYER_CROUCH_SPEED,
  PLAYER_JUMP_SPEED,
  PLAYER_SPRINT_SPEED,
  PLAYER_WALK_SPEED,
} from "@/game/constants";
import { runtime } from "@/game/runtime";
import { useGameStore } from "@/game/store";
import { gameAudio } from "@/game/audio";
import { getNearestLandmark } from "@/game/world/noidaData";
import { distance2D } from "@/game/world/geo";
import { RealisticHuman } from "./RealisticHuman";

export function PlayerController() {
  const { camera } = useThree();
  const bodyRef = useRef<RapierRigidBody>(null);
  const avatarRef = useRef<THREE.Group>(null);
  const hudTimerRef = useRef(0);
  const fpsFramesRef = useRef(0);
  const fpsClockRef = useRef(0);
  const speedDisplayRef = useRef(0);

  const screen = useGameStore((s) => s.screen);
  const characterId = useGameStore((s) => s.characterId);
  const cameraMode = useGameStore((s) => s.cameraMode);
  const keyBindings = useGameStore((s) => s.settings.keyBindings);
  const invertY = useGameStore((s) => s.settings.invertCameraY);
  const inventory = useGameStore((s) => s.inventory);
  const customAvatar = useGameStore((s) => s.customAvatar);
  const updateHud = useGameStore((s) => s.updateHud);
  const setStamina = useGameStore((s) => s.setStamina);
  const [loadedGlb, setLoadedGlb] = useState<{ url: string; gltf: GLTF } | null>(null);

  useEffect(() => {
    const url = customAvatar.useCustomAvatar ? customAvatar.customGlbUrl : null;
    if (!url) return;
    let active = true;
    loadOptionalGlb(url).then((gltf) => {
      if (active && gltf) setLoadedGlb({ url, gltf });
    });
    return () => {
      active = false;
    };
  }, [customAvatar.useCustomAvatar, customAvatar.customGlbUrl]);

  const activeGltf =
    customAvatar.useCustomAvatar &&
    customAvatar.customGlbUrl &&
    loadedGlb?.url === customAvatar.customGlbUrl
      ? loadedGlb.gltf
      : null;

  const hasSunglasses = inventory.some((i) => i.itemId === "sunglasses" && i.quantity > 0);
  const hasGoldJacket = inventory.some((i) => i.itemId === "jacket-gold" && i.quantity > 0);

  const character = useMemo(
    () => CHARACTER_ROSTER.find((c) => c.id === characterId) ?? CHARACTER_ROSTER[0],
    [characterId]
  );

  // Sync camera drag & pointer-lock look
  useEffect(() => {
    let isDragging = false;
    let lastX = 0;
    let lastY = 0;

    const onMouseDown = (e: MouseEvent) => {
      if (useGameStore.getState().screen !== "playing") return;
      if ((e.target as HTMLElement)?.closest("[data-ui-control]")) return;
      if (e.button === 0 || e.button === 2) {
        isDragging = true;
        lastX = e.clientX;
        lastY = e.clientY;
      }
    };

    const onMouseUp = () => {
      isDragging = false;
    };

    const onMouseMove = (e: MouseEvent) => {
      if (useGameStore.getState().screen !== "playing") return;
      const locked = document.pointerLockElement !== null;
      let dx = 0;
      let dy = 0;
      if (locked) {
        dx = e.movementX;
        dy = e.movementY;
      } else if (isDragging) {
        dx = e.clientX - lastX;
        dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
      } else {
        return;
      }
      runtime.cameraYaw -= dx * 0.0045;
      const pitchSign = invertY ? -1 : 1;
      runtime.cameraPitch = Math.max(
        0.08,
        Math.min(1.12, runtime.cameraPitch + dy * 0.0038 * pitchSign)
      );
    };

    window.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mouseup", onMouseUp);
    window.addEventListener("mousemove", onMouseMove);
    return () => {
      window.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mouseup", onMouseUp);
      window.removeEventListener("mousemove", onMouseMove);
    };
  }, [invertY]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);

    // Apply mobile look delta
    if (runtime.mobile.lookDeltaX !== 0 || runtime.mobile.lookDeltaY !== 0) {
      runtime.cameraYaw -= runtime.mobile.lookDeltaX * 0.0055;
      const pitchSign = invertY ? -1 : 1;
      runtime.cameraPitch = Math.max(
        0.08,
        Math.min(1.12, runtime.cameraPitch + runtime.mobile.lookDeltaY * 0.0045 * pitchSign)
      );
      runtime.mobile.lookDeltaX = 0;
      runtime.mobile.lookDeltaY = 0;
    }

    // Track FPS
    fpsFramesRef.current++;
    fpsClockRef.current += dt;
    if (fpsClockRef.current >= 0.5) {
      runtime.fps = Math.round(fpsFramesRef.current / fpsClockRef.current);
      fpsFramesRef.current = 0;
      fpsClockRef.current = 0;
    }

    // Cinematic orbiting camera on Main Menu
    if (screen === "menu" || screen === "loading") {
      const t = state.clock.elapsedTime * 0.14;
      const radius = 52;
      camera.position.set(Math.sin(t) * radius, 19 + Math.sin(t * 2) * 3, Math.cos(t) * radius - 8);
      camera.lookAt(0, 7, -18);
      return;
    }

    const body = bodyRef.current;
    if (!body) return;

    // Handle explicit teleport (load save / map quick-travel)
    if (runtime.teleportTarget) {
      body.setTranslation(runtime.teleportTarget, true);
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      runtime.playerPos = { ...runtime.teleportTarget };
      runtime.teleportTarget = null;
    }

    const inVehicle = runtime.inVehicleId !== null;

    if (inVehicle) {
      const v = runtime.vehicles.get(runtime.inVehicleId!);
      if (v) {
        runtime.playerPos = { x: v.x, y: v.y, z: v.z };
        runtime.playerHeading = v.rotY;
        body.setTranslation({ x: v.x, y: v.y + 4, z: v.z }, true);
        body.setLinvel({ x: 0, y: 0, z: 0 }, true);

        // Smooth vehicle follow camera
        if (cameraMode === "hood") {
          const hoodDist = 1.65;
          camera.position.set(
            v.x + Math.sin(v.rotY) * hoodDist,
            v.y + 1.55,
            v.z + Math.cos(v.rotY) * hoodDist
          );
          camera.lookAt(
            v.x + Math.sin(v.rotY) * 28,
            v.y + 1.1,
            v.z + Math.cos(v.rotY) * 28
          );
        } else {
          // Gently align camera behind driving direction when moving
          if (Math.abs(v.speedMs) > 1.2) {
            const behindYaw = v.rotY + Math.PI;
            let diff = behindYaw - runtime.cameraYaw;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            runtime.cameraYaw += diff * Math.min(1, dt * 3.5);
          }
          const dist = cameraMode === "wide" ? 13.5 : 8.8;
          const height = cameraMode === "wide" ? 6.2 : 3.8;
          const targetCamX = v.x + Math.sin(runtime.cameraYaw) * dist;
          const targetCamZ = v.z + Math.cos(runtime.cameraYaw) * dist;
          const targetCamY = Math.max(1.6, v.y + height + runtime.cameraPitch * 3.2);
          camera.position.lerp(new THREE.Vector3(targetCamX, targetCamY, targetCamZ), Math.min(1, dt * 7));
          camera.lookAt(v.x, v.y + 1.3, v.z);
        }
      }
    } else {
      // On-foot third-person physics movement
      const keys = runtime.pressedKeys;
      let moveForward = (keys.has(keyBindings.forward) ? 1 : 0) - (keys.has(keyBindings.backward) ? 1 : 0);
      let moveRight = (keys.has(keyBindings.right) ? 1 : 0) - (keys.has(keyBindings.left) ? 1 : 0);

      if (Math.abs(runtime.mobile.moveY) > 0.08) moveForward = runtime.mobile.moveY;
      if (Math.abs(runtime.mobile.moveX) > 0.08) moveRight = runtime.mobile.moveX;

      const inputLen = Math.hypot(moveForward, moveRight);
      if (inputLen > 1) {
        moveForward /= inputLen;
        moveRight /= inputLen;
      }

      const wantSprint = keys.has(keyBindings.sprint) || runtime.mobile.sprint;
      const wantCrouch = keys.has(keyBindings.crouch) || runtime.mobile.crouch;
      const curStamina = useGameStore.getState().stamina;
      const isSprinting = wantSprint && inputLen > 0.1 && curStamina > 2 && !wantCrouch;

      const speed = wantCrouch
        ? PLAYER_CROUCH_SPEED
        : isSprinting
          ? PLAYER_SPRINT_SPEED
          : PLAYER_WALK_SPEED;

      const forwardX = -Math.sin(runtime.cameraYaw);
      const forwardZ = -Math.cos(runtime.cameraYaw);
      const rightX = Math.cos(runtime.cameraYaw);
      const rightZ = -Math.sin(runtime.cameraYaw);

      const wishX = (forwardX * moveForward + rightX * moveRight) * speed;
      const wishZ = (forwardZ * moveForward + rightZ * moveRight) * speed;

      const curVel = body.linvel();
      const grounded = Math.abs(curVel.y) < 0.25 && body.translation().y < 1.5;
      runtime.isGrounded = grounded;
      runtime.isMoving = inputLen > 0.1;
      runtime.isSprinting = isSprinting;
      runtime.isCrouching = wantCrouch;

      let nextY = curVel.y;
      if ((keys.has(keyBindings.jump) || runtime.mobile.jump) && grounded) {
        nextY = PLAYER_JUMP_SPEED;
        runtime.mobile.jump = false;
      }

      body.setLinvel(
        {
          x: screen === "playing" ? wishX : 0,
          y: nextY,
          z: screen === "playing" ? wishZ : 0,
        },
        true
      );

      // Update stamina smoothly
      if (screen === "playing") {
        if (isSprinting) {
          setStamina(curStamina - dt * 16);
        } else if (curStamina < 100) {
          setStamina(curStamina + dt * 11);
        }
      }

      const pos = body.translation();
      runtime.playerPos = { x: pos.x, y: pos.y, z: pos.z };
      runtime.playerVel = { x: wishX, y: nextY, z: wishZ };

      if (inputLen > 0.1 && screen === "playing") {
        const targetHeading = Math.atan2(wishX, wishZ);
        let diff = targetHeading - runtime.playerHeading;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        runtime.playerHeading += diff * Math.min(1, dt * 12);
        if (grounded) gameAudio.playFootstep(isSprinting);
      }

      // Move sculpted avatar group to capsule base
      speedDisplayRef.current = Math.hypot(wishX, wishZ);
      if (avatarRef.current) {
        avatarRef.current.position.set(
          pos.x,
          pos.y - PLAYER_CAPSULE_HALF_HEIGHT - PLAYER_CAPSULE_RADIUS,
          pos.z
        );
        avatarRef.current.rotation.y = runtime.playerHeading;
      }

      // Third-person camera follow
      const camDist = cameraMode === "wide" ? 8.2 : cameraMode === "hood" ? 2.1 : 5.4;
      const camHeight = cameraMode === "hood" ? 1.75 : 2.1;
      const targetCamX = pos.x + Math.sin(runtime.cameraYaw) * camDist * Math.cos(runtime.cameraPitch);
      const targetCamZ = pos.z + Math.cos(runtime.cameraYaw) * camDist * Math.cos(runtime.cameraPitch);
      const targetCamY = Math.max(1.2, pos.y + camHeight + Math.sin(runtime.cameraPitch) * camDist * 0.75);

      camera.position.lerp(new THREE.Vector3(targetCamX, targetCamY, targetCamZ), Math.min(1, dt * 11));
      camera.lookAt(pos.x, pos.y + 0.85, pos.z);
    }

    // Throttle HUD state snapshot updates to ~10Hz
    hudTimerRef.current += dt;
    if (hudTimerRef.current >= 0.1) {
      hudTimerRef.current = 0;
      const activeVeh = runtime.inVehicleId ? runtime.vehicles.get(runtime.inVehicleId) : null;
      const nearest = getNearestLandmark(runtime.playerPos.x, runtime.playerPos.z);
      const distTarget = runtime.gpsTarget
        ? Math.round(distance2D(runtime.playerPos.x, runtime.playerPos.z, runtime.gpsTarget.x, runtime.gpsTarget.z))
        : null;

      updateHud({
        x: runtime.playerPos.x,
        y: runtime.playerPos.y,
        z: runtime.playerPos.z,
        heading: runtime.playerHeading,
        speedKmh: activeVeh ? Math.round(Math.abs(activeVeh.speedMs) * 3.6) : 0,
        inVehicleId: runtime.inVehicleId,
        inVehicleName: activeVeh?.name ?? null,
        inVehicleFuel: activeVeh ? Math.round(activeVeh.fuel) : 100,
        inVehicleDamage: activeVeh ? Math.round(activeVeh.damage) : 0,
        headlightsOn: activeVeh?.headlightsOn ?? false,
        interactionPrompt: runtime.interactionPrompt,
        nearestLandmark: nearest.name,
        fps: runtime.fps,
        activeChunks: runtime.activeChunks,
        distanceToTarget: distTarget,
      });
    }
  });

  const inVehicle = useGameStore((s) => s.hud.inVehicleId !== null);
  const hudSpeedRef = useGameStore((s) => s.hud.inVehicleId);
  void hudSpeedRef;

  return (
    <>
      <RigidBody
        ref={bodyRef}
        colliders={false}
        mass={1}
        type="dynamic"
        position={[0, 1.2, 18]}
        enabledRotations={[false, false, false]}
        linearDamping={0.4}
        friction={0.1}
      >
        <CapsuleCollider args={[PLAYER_CAPSULE_HALF_HEIGHT, PLAYER_CAPSULE_RADIUS]} />
      </RigidBody>

      {/* Realistic sculpted third-person character avatar (or animated Mixamo/Blender .GLB rig!) */}
      <group ref={avatarRef} visible={!inVehicle}>
        {customAvatar.useCustomAvatar && activeGltf ? (
          <GlbCharacterRig gltf={activeGltf} />
        ) : (
          <RealisticHuman
            skinColor={customAvatar.useCustomAvatar ? customAvatar.skinColor : character.skinColor}
            shirtColor={
              customAvatar.useCustomAvatar
                ? customAvatar.shirtColor
                : hasGoldJacket
                  ? "#f59e0b"
                  : character.jacketColor
            }
            pantsColor={customAvatar.useCustomAvatar ? customAvatar.pantsColor : character.pantsColor}
            hairColor={customAvatar.useCustomAvatar ? customAvatar.hairColor : character.hairColor}
            hairStyle={customAvatar.useCustomAvatar ? customAvatar.hairStyle : "short"}
            accentColor={character.accentColor}
            shoeColor={customAvatar.useCustomAvatar ? customAvatar.shoeColor : "#f8fafc"}
            hasBackpack={customAvatar.useCustomAvatar ? customAvatar.hasBackpack : true}
            hasCap={customAvatar.useCustomAvatar ? customAvatar.hasCap : character.id === "kabir"}
            hasWatch={customAvatar.useCustomAvatar ? customAvatar.hasWatch : false}
            isSunglasses={
              customAvatar.useCustomAvatar
                ? customAvatar.hasSunglasses
                : hasSunglasses || character.id === "meera"
            }
            speed={runtime.isMoving ? (runtime.isSprinting ? 9 : 5) : 0}
            isSprinting={runtime.isSprinting}
            isCrouching={runtime.isCrouching}
          />
        )}
      </group>
    </>
  );
}
