/* PROJECT NCR — Background Chunk Generation Web Worker (prevents main-thread hitches) */
self.onmessage = function (e) {
  const { cx, cz, chunkSize, key, roadLines, expresswayZ, expresswayWidth, mainRoadWidth, playableHalf } =
    e.data;

  function hash(a, b) {
    return (Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ 0x1a2b3c4d) >>> 0;
  }

  function makeRng(seed) {
    let s = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const centerX = cx * chunkSize;
  const centerZ = cz * chunkSize;
  const rng = makeRng(hash(cx, cz));
  const buildings = [];
  const trees = [];
  const lamps = [];

  if (
    Math.abs(centerX) <= playableHalf + chunkSize &&
    Math.abs(centerZ) <= playableHalf + chunkSize
  ) {
    const isNearRoad = (x, z, pad) => {
      for (const r of roadLines) {
        if (Math.abs(x - r) < mainRoadWidth / 2 + pad) return true;
        if (Math.abs(z - r) < mainRoadWidth / 2 + pad) return true;
      }
      return Math.abs(z - expresswayZ) < expresswayWidth / 2 + pad + 4;
    };

    const step = 38;
    const startX = centerX - chunkSize / 2 + 20;
    const endX = centerX + chunkSize / 2 - 16;
    const startZ = centerZ - chunkSize / 2 + 20;
    const endZ = centerZ + chunkSize / 2 - 16;
    let idx = 0;

    for (let x = startX; x <= endX; x += step) {
      for (let z = startZ; z <= endZ; z += step) {
        const px = x + (rng() - 0.5) * 6;
        const pz = z + (rng() - 0.5) * 6;
        const w = 15 + rng() * 14;
        const d = 15 + rng() * 14;
        const pad = Math.max(w, d) / 2 + 3.5;
        if (isNearRoad(px, pz, pad)) continue;

        const style = rng() > 0.58 ? "glass" : rng() > 0.3 ? "concrete" : "market";
        const h = style === "glass" ? 24 + rng() * 34 : style === "market" ? 8 + rng() * 11 : 14 + rng() * 24;
        buildings.push({
          id: `${key}-wb-${idx++}`,
          x: px,
          z: pz,
          w,
          d,
          h,
          style,
          tint: "#e2e8f0",
          hasRoofUnit: rng() > 0.45,
          hasPodium: style === "glass" || rng() > 0.6,
          hasBalconies: style === "concrete" && h > 16,
        });
      }
    }
  }

  self.postMessage({ key, cx, cz, centerX, centerZ, buildings, trees, lamps });
};
