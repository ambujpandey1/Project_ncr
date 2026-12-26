"use client";

import { Suspense, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Physics } from "@react-three/rapier";
import * as THREE from "three";
import { EnvironmentRig } from "./EnvironmentRig";
import { NoidaWorld } from "./NoidaWorld";
import { PlayerController } from "./PlayerController";
import { VehicleSystem } from "./VehicleSystem";
import { TrafficSystem } from "./TrafficSystem";
import { PedestrianSystem } from "./PedestrianSystem";
import { MissionMarkers } from "./MissionMarkers";
import { CityLifeProps } from "./CityLifeProps";
import { DesiStreetProps } from "./DesiStreetProps";
import { ActionSystem } from "./ActionSystem";
import { PostEffects } from "./PostEffects";
import { useGameStore } from "@/game/store";
import { detectHardwareCapabilities } from "@/game/graphics/capabilities";

export default function GameCanvas() {
  const graphics = useGameStore((s) => s.settings.graphics);
  const [rendererMode] = useState<string>(() => {
    const caps = detectHardwareCapabilities();
    if (!caps.webgl2) return "Fallback";
    return caps.webgpu ? "WebGPU-Ready/WebGL2" : "WebGL2";
  });

  const dpr: [number, number] =
    graphics === "low" ? [0.75, 1] : graphics === "medium" ? [1, 1.25] : graphics === "high" ? [1, 1.75] : [1.25, 2];

  return (
    <div className="relative h-full w-full" data-renderer={rendererMode}>
      <Canvas
        shadows={graphics !== "low"}
        dpr={dpr}
        camera={{ fov: 62, near: 0.25, far: 950, position: [0, 18, 46] }}
        gl={{
          antialias: graphics !== "low",
          powerPreference: "high-performance",
          preserveDrawingBuffer: false,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.04,
        }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener("webglcontextlost", (ev) => {
            ev.preventDefault();
          });
        }}
      >
        <EnvironmentRig />

        <Suspense fallback={null}>
          <Physics gravity={[0, -18, 0]} timeStep="vary">
            <NoidaWorld />
            <DesiStreetProps />
            <PlayerController />
            <VehicleSystem />
          </Physics>

          <TrafficSystem />
          <PedestrianSystem />
          <CityLifeProps />
          <ActionSystem />
          <MissionMarkers />
        </Suspense>

        <PostEffects />
      </Canvas>
    </div>
  );
}
