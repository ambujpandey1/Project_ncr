"use client";

/**
 * Real OpenStreetMap Noida 3D Layer for PROJECT NCR.
 * Streams real processed 250m x 250m chunks from /api/world/chunk?cx=&cz=
 * (571 real roads, 1,102 real building footprints, 119 real Sector 18 POIs).
 * Preserves © OpenStreetMap contributors (ODbL) attribution.
 */
import { useEffect, useMemo, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { runtime } from "@/game/runtime";
import { useGameStore } from "@/game/store";
import { worldToChunkCoord } from "@/game/world/chunkGenerator";
import { getProceduralTextures } from "@/game/world/textures";

interface OsmRoad {
  name: string;
  highway: string;
  points: [number, number][];
}

interface OsmBuilding {
  name: string;
  height: number;
  footprint: [number, number][];
}

interface OsmPoi {
  name: string;
  x: number;
  z: number;
}

interface OsmChunkPayload {
  chunk: string;
  roads: OsmRoad[];
  buildings: OsmBuilding[];
  pois: OsmPoi[];
}

const osmCache = new Map<string, OsmChunkPayload | null>();
const osmInflight = new Set<string>();

function buildExtrudedShape(footprint: [number, number][], height: number): THREE.ExtrudeGeometry | null {
  if (!footprint || footprint.length < 3) return null;
  try {
    const shape = new THREE.Shape();
    // Local world (x, z) maps into shape (x, -z) before rotating -PI/2 around X
    shape.moveTo(footprint[0][0], -footprint[0][1]);
    for (let i = 1; i < footprint.length; i++) {
      shape.lineTo(footprint[i][0], -footprint[i][1]);
    }
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(4, Math.min(48, height)),
      bevelEnabled: false,
      steps: 1,
    });
    geo.rotateX(-Math.PI / 2);
    return geo;
  } catch {
    return null;
  }
}

function OsmChunkMesh({
  data,
  isNight,
}: {
  data: OsmChunkPayload;
  isNight: boolean;
}) {
  const textures = useMemo(() => getProceduralTextures(), []);

  const buildingGeos = useMemo(() => {
    const list: { key: string; geo: THREE.ExtrudeGeometry; isTall: boolean }[] = [];
    data.buildings.forEach((b, idx) => {
      if (!b.footprint.length) return;
      // Keep the immediate starter spawn pad clear
      const fx = b.footprint[0][0];
      const fz = b.footprint[0][1];
      if (Math.hypot(fx, fz - 12) < 16) return;
      const geo = buildExtrudedShape(b.footprint, b.height);
      if (geo) list.push({ key: `${data.chunk}-ob-${idx}`, geo, isTall: b.height >= 16 });
    });
    return list;
  }, [data]);

  useEffect(() => {
    return () => {
      buildingGeos.forEach((item) => item.geo.dispose());
    };
  }, [buildingGeos]);

  const roadSegments = useMemo(() => {
    const segs: { key: string; x: number; z: number; len: number; rotY: number; width: number }[] = [];
    data.roads.forEach((road, ri) => {
      const width =
        road.highway === "primary" || road.highway === "trunk"
          ? 9
          : road.highway === "secondary"
            ? 7
            : road.highway === "tertiary" || road.highway === "residential"
              ? 5.2
              : 3.4;
      for (let i = 0; i < road.points.length - 1; i++) {
        const [ax, az] = road.points[i];
        const [bx, bz] = road.points[i + 1];
        const len = Math.hypot(bx - ax, bz - az);
        if (len < 1.5 || len > 420) continue;
        segs.push({
          key: `${data.chunk}-or-${ri}-${i}`,
          x: (ax + bx) / 2,
          z: (az + bz) / 2,
          len,
          rotY: Math.atan2(bx - ax, bz - az),
          width,
        });
      }
    });
    return segs;
  }, [data]);

  const glassMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#bae6fd",
        map: textures.buildingGlass,
        roughness: 0.25,
        metalness: 0.52,
        emissive: isNight ? new THREE.Color("#38bdf8") : new THREE.Color("#000000"),
        emissiveIntensity: isNight ? 0.24 : 0,
      }),
    [textures.buildingGlass, isNight]
  );

  const concreteMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#e7ddd0",
        map: textures.buildingConcrete,
        roughness: 0.72,
        metalness: 0.08,
        emissive: isNight ? new THREE.Color("#fbbf24") : new THREE.Color("#000000"),
        emissiveIntensity: isNight ? 0.14 : 0,
      }),
    [textures.buildingConcrete, isNight]
  );

  return (
    <group>
      {/* Real OSM extruded building footprints */}
      {buildingGeos.map((item) => (
        <mesh
          key={item.key}
          geometry={item.geo}
          material={item.isTall ? glassMat : concreteMat}
          receiveShadow
          castShadow={item.isTall}
        />
      ))}

      {/* Real OSM curved street ribbons */}
      {roadSegments.map((seg) => (
        <group key={seg.key} position={[seg.x, 0.055, seg.z]} rotation={[0, seg.rotY, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[seg.width, seg.len + 0.6]} />
            <meshStandardMaterial color="#374151" roughness={0.82} />
          </mesh>
        </group>
      ))}

      {/* Real OSM POI beacons (hospitals, banks, dining, metro points) */}
      {data.pois.slice(0, 10).map((poi, idx) => (
        <mesh key={`${data.chunk}-poi-${idx}`} position={[poi.x, 0.25, poi.z]}>
          <cylinderGeometry args={[0.45, 0.45, 0.5, 8]} />
          <meshBasicMaterial color="#10b981" transparent opacity={0.75} />
        </mesh>
      ))}
    </group>
  );
}

export function OsmOverlayLayer() {
  const showOsm = useGameStore((s) => s.settings.showRealOsmOverlay);
  const activeDistrict = useGameStore((s) => s.activeDistrict);
  const graphics = useGameStore((s) => s.settings.graphics);
  const timeOfDay = useGameStore((s) => s.settings.timeOfDay);
  const isNight = timeOfDay < 5.7 || timeOfDay > 19.3;

  const [centerChunk, setCenterChunk] = useState({ cx: 0, cz: 0 });
  const [loadedVersion, setLoadedVersion] = useState(0);

  const radius = graphics === "low" ? 1 : 2;
  const zOffset = activeDistrict === "s62" ? -490 : 0;

  useFrame(() => {
    const cx = worldToChunkCoord(runtime.playerPos.x);
    const cz = worldToChunkCoord(runtime.playerPos.z - zOffset);
    if (cx !== centerChunk.cx || cz !== centerChunk.cz) {
      setCenterChunk({ cx, cz });
    }
  });

  useEffect(() => {
    if (!showOsm) return;
    for (let dx = -radius; dx <= radius; dx++) {
      for (let dz = -radius; dz <= radius; dz++) {
        const cx = centerChunk.cx + dx;
        const cz = centerChunk.cz + dz;
        const cacheKey = `${activeDistrict}:${cx},${cz}`;
        if (osmCache.has(cacheKey) || osmInflight.has(cacheKey)) continue;
        osmInflight.add(cacheKey);

        fetch(`/api/world/chunk?district=${activeDistrict}&cx=${cx}&cz=${cz}`)
          .then((r) => r.json())
          .then((json: { source?: string; chunk?: OsmChunkPayload }) => {
            if (json.source === "osm-processed" && json.chunk) {
              osmCache.set(cacheKey, json.chunk);
              setLoadedVersion((v) => v + 1);
            } else {
              osmCache.set(cacheKey, null);
            }
          })
          .catch(() => {
            osmCache.set(cacheKey, null);
          })
          .finally(() => {
            osmInflight.delete(cacheKey);
          });
      }
    }
  }, [activeDistrict, centerChunk.cx, centerChunk.cz, radius, showOsm]);

  const activeOsmChunks = useMemo(() => {
    if (!showOsm) return [];
    const list: OsmChunkPayload[] = [];
    void loadedVersion;
    for (let dx = -radius; dx <= radius; dx++) {
      for (let dz = -radius; dz <= radius; dz++) {
        const key = `${activeDistrict}:${centerChunk.cx + dx},${centerChunk.cz + dz}`;
        const cached = osmCache.get(key);
        if (cached) list.push(cached);
      }
    }
    return list;
  }, [activeDistrict, centerChunk.cx, centerChunk.cz, radius, showOsm, loadedVersion]);

  if (!showOsm) return null;

  return (
    <group name={`osm-real-${activeDistrict}`} position={[0, 0, zOffset]}>
      {activeOsmChunks.map((chunk) => (
        <OsmChunkMesh key={`${activeDistrict}-${chunk.chunk}`} data={chunk} isNight={isNight} />
      ))}
    </group>
  );
}
