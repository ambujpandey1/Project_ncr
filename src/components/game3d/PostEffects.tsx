"use client";

/**
 * Native Three.js Selective Bloom Post-Processing for PROJECT NCR.
 * Uses built-in EffectComposer + RenderPass + UnrealBloomPass + OutputPass
 * from `three/examples/jsm/postprocessing/` (zero extra npm peer conflicts).
 * Automatically active ONLY on Desktop High & Ultra presets.
 */
import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { useGameStore } from "@/game/store";

export function PostEffects() {
  const graphics = useGameStore((s) => s.settings.graphics);
  const { gl, scene, camera, size } = useThree();

  const enabled = graphics === "high" || graphics === "ultra";

  const composer = useMemo(() => {
    if (!enabled) return null;
    const comp = new EffectComposer(gl);
    const renderPass = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, size.width), Math.max(1, size.height)),
      graphics === "ultra" ? 0.34 : 0.22, // subtle cinematic bloom on neon/headlights
      0.55,
      0.86 // high threshold so ONLY bright emissives glow (selective bloom!)
    );
    const outputPass = new OutputPass();
    comp.addPass(renderPass);
    comp.addPass(bloomPass);
    comp.addPass(outputPass);
    return comp;
  }, [enabled, gl, scene, camera, size.width, size.height, graphics]);

  useEffect(() => {
    if (!composer) return;
    composer.setSize(size.width, size.height);
    return () => {
      composer.dispose();
    };
  }, [composer, size.width, size.height]);

  // Priority 1 replaces default R3F render only when composer is active
  useFrame(() => {
    if (composer) {
      composer.render();
    }
  }, enabled ? 1 : 0);

  return null;
}
