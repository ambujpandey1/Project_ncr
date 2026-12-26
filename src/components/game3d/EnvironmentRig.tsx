"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Environment, Lightformer, Sky, Stars } from "@react-three/drei";
import * as THREE from "three";
import { useGameStore } from "@/game/store";
import { runtime } from "@/game/runtime";
import { gameAudio } from "@/game/audio";
import { seededRandom } from "@/game/world/geo";

const RAIN_COUNT_HIGH = 900;
const RAIN_COUNT_LOW = 320;

export function EnvironmentRig() {
  const weather = useGameStore((s) => s.settings.weather);
  const graphics = useGameStore((s) => s.settings.graphics);
  const timeOfDay = useGameStore((s) => s.settings.timeOfDay);
  const autoCycleTime = useGameStore((s) => s.settings.autoCycleTime);
  const customSkyUrl = useGameStore((s) => s.customSkyUrl);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const [skyTex, setSkyTex] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    if (!customSkyUrl) {
      return;
    }
    let disposed = false;
    const loader = new THREE.TextureLoader();
    loader.load(customSkyUrl, (tex) => {
      if (disposed) {
        tex.dispose();
        return;
      }
      tex.mapping = THREE.EquirectangularReflectionMapping;
      tex.colorSpace = THREE.SRGBColorSpace;
      setSkyTex(tex);
    });
    return () => {
      disposed = true;
    };
  }, [customSkyUrl]);

  const rainRef = useRef<THREE.Points>(null);
  const cloudGroupRef = useRef<THREE.Group>(null);
  const timeAccumRef = useRef(0);

  const isLow = graphics === "low";
  const rainCount = isLow ? RAIN_COUNT_LOW : RAIN_COUNT_HIGH;

  const rainGeo = useMemo(() => {
    const rng = seededRandom(rainCount * 7919);
    const positions = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      positions[i * 3] = (rng() - 0.5) * 90;
      positions[i * 3 + 1] = rng() * 42;
      positions[i * 3 + 2] = (rng() - 0.5) * 90;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return geo;
  }, [rainCount]);

  // Sun elevation from timeOfDay (0..24)
  const sunAngle = ((timeOfDay - 6) / 12) * Math.PI;
  const sunY = Math.sin(sunAngle) * 140;
  const sunX = Math.cos(sunAngle) * 160;
  const sunZ = 65;

  const isNight = timeOfDay < 5.7 || timeOfDay > 19.3;
  const isGoldenHour =
    (timeOfDay >= 5.5 && timeOfDay <= 7.8) || (timeOfDay >= 16.5 && timeOfDay <= 19.5);

  const skyBg = isNight
    ? "#070b18"
    : weather === "rain"
      ? "#334155"
      : weather === "cloudy"
        ? "#64748b"
        : isGoldenHour
          ? "#d97757"
          : "#7db9e8";

  const fogColor = isNight
    ? "#090f20"
    : weather === "rain"
      ? "#475569"
      : weather === "cloudy"
        ? "#7a899e"
        : isGoldenHour
          ? "#e6b88a"
          : "#c7d4df";

  const sunIntensity = isNight
    ? 0.25
    : weather === "rain"
      ? 0.75
      : weather === "cloudy"
        ? 1.15
        : isGoldenHour
          ? 2.2
          : 2.6;

  const sunColor = isNight ? "#93c5fd" : isGoldenHour ? "#ffd1a1" : "#fff7ed";
  const hemiIntensity = isNight ? 0.38 : weather === "rain" ? 0.7 : 0.95;

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);

    if (autoCycleTime) {
      timeAccumRef.current += dt;
      if (timeAccumRef.current > 0.5) {
        const next = (timeOfDay + timeAccumRef.current * 0.04) % 24;
        timeAccumRef.current = 0;
        updateSettings({ timeOfDay: next });
      }
    }

    gameAudio.updateRain(weather === "rain");

    if (cloudGroupRef.current) {
      cloudGroupRef.current.rotation.y += dt * 0.008;
      cloudGroupRef.current.position.x = runtime.playerPos.x;
      cloudGroupRef.current.position.z = runtime.playerPos.z;
    }

    if (weather === "rain" && rainRef.current) {
      const attr = rainRef.current.geometry.getAttribute("position") as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < rainCount; i++) {
        let y = arr[i * 3 + 1] - dt * 36;
        if (y < 0) {
          y = 38 + Math.random() * 8;
        }
        arr[i * 3 + 1] = y;
      }
      attr.needsUpdate = true;
      rainRef.current.position.set(runtime.playerPos.x, 0, runtime.playerPos.z);
    }
  });

  const fogFar = isLow ? 220 : weather === "rain" ? 260 : 480;

  return (
    <>
      <color attach="background" args={[skyBg]} />
      <fog attach="fog" args={[fogColor, 48, fogFar]} />

      {/* Optional user-provided / CC0 equirectangular 360° panorama skybox */}
      {customSkyUrl && skyTex && (
        <mesh scale={[-1, 1, 1]}>
          <sphereGeometry args={[680, 32, 20]} />
          <meshBasicMaterial map={skyTex} side={THREE.BackSide} fog={false} />
        </mesh>
      )}

      {/* Procedural environment map for realistic glass mall, car paint & wet-road reflections (no external HDR download) */}
      {!isLow && (
        <Environment resolution={128} frames={1}>
          <Lightformer
            form="ring"
            intensity={isNight ? 0.6 : 1.6}
            position={[0, 12, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={28}
            color={isNight ? "#38bdf8" : "#dbeafe"}
          />
          <Lightformer
            form="rect"
            intensity={isGoldenHour ? 2.8 : 1.8}
            position={[18, 6, 10]}
            rotation={[0, -Math.PI / 2, 0]}
            scale={[20, 8, 1]}
            color={sunColor}
          />
          <Lightformer
            form="rect"
            intensity={0.7}
            position={[0, -6, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            scale={[40, 40, 1]}
            color="#1e293b"
          />
        </Environment>
      )}

      {!isNight && weather === "clear" && (
        <Sky
          distance={4500}
          sunPosition={[sunX, Math.max(sunY, 4), sunZ]}
          turbidity={isGoldenHour ? 8 : 4}
          rayleigh={isGoldenHour ? 2.2 : 1.0}
          mieCoefficient={0.006}
          mieDirectionalG={0.82}
        />
      )}

      {isNight && <Stars radius={320} depth={80} count={isLow ? 800 : 2200} factor={4} fade />}

      <hemisphereLight
        args={[isNight ? "#60a5fa" : "#dbeafe", isNight ? "#0f172a" : "#3f4a3c", hemiIntensity]}
      />

      <directionalLight
        position={[sunX, Math.max(sunY, 18), sunZ]}
        intensity={sunIntensity}
        color={sunColor}
        castShadow={graphics !== "low"}
        shadow-mapSize={graphics === "ultra" ? [2048, 2048] : [1024, 1024]}
        shadow-camera-left={-95}
        shadow-camera-right={95}
        shadow-camera-top={95}
        shadow-camera-bottom={-95}
        shadow-camera-near={10}
        shadow-camera-far={340}
        shadow-bias={-0.0005}
      />

      {/* Lightweight drifting clouds */}
      <group ref={cloudGroupRef} position={[0, 118, 0]}>
        {[
          [-60, 0, -40, 26],
          [40, 8, -75, 32],
          [85, -4, 30, 24],
          [-90, 6, 55, 29],
          [10, 10, 90, 22],
        ].map(([x, y, z, s], i) => (
          <mesh key={i} position={[x, y, z]} scale={[s * 1.4, s * 0.25, s]}>
            <sphereGeometry args={[1, 8, 6]} />
            <meshBasicMaterial
              color={isNight ? "#1e293b" : weather === "rain" ? "#64748b" : "#f8fafc"}
              transparent
              opacity={isNight ? 0.35 : weather === "rain" ? 0.65 : 0.45}
            />
          </mesh>
        ))}
      </group>

      {/* Rain particle volume around player */}
      {weather === "rain" && (
        <points ref={rainRef} geometry={rainGeo} frustumCulled={false}>
          <pointsMaterial color="#cbd5e1" size={0.22} transparent opacity={0.62} />
        </points>
      )}
    </>
  );
}
