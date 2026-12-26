/**
 * Road-snapped A* GPS pathfinder for the Noida Sector 18 core road network.
 * Computes realistic street-following waypoints instead of straight lines.
 */
import { ROAD_GRID_LINES, EXPRESSWAY_Z } from "../world/noidaData";

export interface RoutePoint {
  x: number;
  z: number;
}

const NODE_COORDS_X = [...ROAD_GRID_LINES];
const NODE_COORDS_Z = [...ROAD_GRID_LINES, EXPRESSWAY_Z].sort((a, b) => a - b);

function nearest(val: number, list: number[]): number {
  let best = list[0];
  let bestD = Infinity;
  for (const v of list) {
    const d = Math.abs(val - v);
    if (d < bestD) {
      bestD = d;
      best = v;
    }
  }
  return best;
}

/**
 * Computes an A* shortest path along the Noida road grid from (sx, sz) to (tx, tz).
 */
export function computeRoadRoute(sx: number, sz: number, tx: number, tz: number): RoutePoint[] {
  const startX = nearest(sx, NODE_COORDS_X);
  const startZ = nearest(sz, NODE_COORDS_Z);
  const endX = nearest(tx, NODE_COORDS_X);
  const endZ = nearest(tz, NODE_COORDS_Z);

  const key = (x: number, z: number) => `${x},${z}`;
  const startKey = key(startX, startZ);
  const endKey = key(endX, endZ);

  if (startKey === endKey) {
    return [
      { x: sx, z: sz },
      { x: tx, z: tz },
    ];
  }

  const open = new Set<string>([startKey]);
  const cameFrom = new Map<string, string>();
  const gScore = new Map<string, number>([[startKey, 0]]);
  const fScore = new Map<string, number>([
    [startKey, Math.abs(endX - startX) + Math.abs(endZ - startZ)],
  ]);

  const parse = (k: string): [number, number] => {
    const [xs, zs] = k.split(",");
    return [Number(xs), Number(zs)];
  };

  while (open.size > 0) {
    let current = "";
    let lowestF = Infinity;
    for (const k of open) {
      const f = fScore.get(k) ?? Infinity;
      if (f < lowestF) {
        lowestF = f;
        current = k;
      }
    }

    if (current === endKey) {
      const path: RoutePoint[] = [{ x: tx, z: tz }];
      let cur: string | undefined = current;
      while (cur) {
        const [cx, cz] = parse(cur);
        path.push({ x: cx, z: cz });
        cur = cameFrom.get(cur);
      }
      path.push({ x: sx, z: sz });
      path.reverse();
      return path;
    }

    open.delete(current);
    const [cx, cz] = parse(current);
    const ix = NODE_COORDS_X.indexOf(cx);
    const iz = NODE_COORDS_Z.indexOf(cz);

    const neighbors: [number, number][] = [];
    if (ix > 0) neighbors.push([NODE_COORDS_X[ix - 1], cz]);
    if (ix < NODE_COORDS_X.length - 1) neighbors.push([NODE_COORDS_X[ix + 1], cz]);
    if (iz > 0) neighbors.push([cx, NODE_COORDS_Z[iz - 1]]);
    if (iz < NODE_COORDS_Z.length - 1) neighbors.push([cx, NODE_COORDS_Z[iz + 1]]);

    for (const [nx, nz] of neighbors) {
      const nk = key(nx, nz);
      // Slight speed preference for the Noida Expressway corridor
      const baseDist = Math.abs(nx - cx) + Math.abs(nz - cz);
      const stepCost = nz === EXPRESSWAY_Z && cz === EXPRESSWAY_Z ? baseDist * 0.65 : baseDist;
      const tentativeG = (gScore.get(current) ?? Infinity) + stepCost;
      if (tentativeG < (gScore.get(nk) ?? Infinity)) {
        cameFrom.set(nk, current);
        gScore.set(nk, tentativeG);
        fScore.set(nk, tentativeG + Math.abs(endX - nx) + Math.abs(endZ - nz));
        open.add(nk);
      }
    }
  }

  return [
    { x: sx, z: sz },
    { x: tx, z: tz },
  ];
}
