#!/usr/bin/env python3
"""
PROJECT NCR — Fetch Real OpenStreetMap Data for Noida Sector 62 & Sector 63
Downloads real roads, building footprints, and POIs from the free public Overpass API
and saves lightweight chunk JSONs in public/world/s62_chunks/.
Attribution: © OpenStreetMap contributors (ODbL).
"""
import json
import math
import os
import urllib.parse
import urllib.request
from collections import defaultdict

ORIGIN_LAT = 28.6265  # Between Noida Sector 62 IT Park & Sector 63
ORIGIN_LON = 77.3725
CHUNK_SIZE = 250.0
METERS_PER_DEG_LAT = 110820.0
METERS_PER_DEG_LON = 111320.0 * math.cos(math.radians(ORIGIN_LAT))


def lat_lon_to_local(lat: float, lon: float) -> tuple[float, float]:
    x = (lon - ORIGIN_LON) * METERS_PER_DEG_LON
    z = -(lat - ORIGIN_LAT) * METERS_PER_DEG_LAT
    return round(x, 2), round(z, 2)


def chunk_key(x: float, z: float) -> str:
    return f"{math.floor((x + CHUNK_SIZE / 2.0) / CHUNK_SIZE)},{math.floor((z + CHUNK_SIZE / 2.0) / CHUNK_SIZE)}"


def main() -> None:
    out_dir = "public/world/s62_chunks"
    os.makedirs(out_dir, exist_ok=True)
    # Bounding box covering Sector 62 IT Park, Electronic City Metro & Sector 63 Tech Zone
    query = """
    [out:json][timeout:30];
    (
      way["highway"](28.6185,77.3595,28.6345,77.3855);
      way["building"](28.6185,77.3595,28.6345,77.3855);
      node["name"]["amenity"](28.6185,77.3595,28.6345,77.3855);
      node["name"]["railway"="station"](28.6185,77.3595,28.6345,77.3855);
    );
    (._;>;);
    out body;
    """
    req = urllib.request.Request(
        "https://overpass-api.de/api/interpreter",
        data=urllib.parse.urlencode({"data": query}).encode("utf-8"),
        headers={"User-Agent": "PROJECT-NCR-S62-Importer/0.5"},
    )
    with urllib.request.urlopen(req, timeout=35) as resp:
        data = json.loads(resp.read().decode("utf-8"))

    nodes: dict[int, tuple[float, float]] = {}
    chunks: dict[str, dict] = defaultdict(lambda: {"roads": [], "buildings": [], "pois": []})

    for el in data.get("elements", []):
        if el.get("type") == "node":
            nodes[el["id"]] = (el["lat"], el["lon"])
            tags = el.get("tags", {})
            if "name" in tags and any(k in tags for k in ("amenity", "railway")):
                x, z = lat_lon_to_local(el["lat"], el["lon"])
                chunks[chunk_key(x, z)]["pois"].append({
                    "name": tags["name"],
                    "x": x,
                    "z": z,
                    "tags": {k: tags[k] for k in ("amenity", "railway") if k in tags},
                })

    total_roads = 0
    total_buildings = 0
    for el in data.get("elements", []):
        if el.get("type") != "way":
            continue
        tags = el.get("tags", {})
        coords = [lat_lon_to_local(*nodes[nid]) for nid in el.get("nodes", []) if nid in nodes]
        if len(coords) < 2:
            continue
        key = chunk_key(coords[0][0], coords[0][1])
        if "highway" in tags:
            chunks[key]["roads"].append({"name": tags.get("name", ""), "highway": tags["highway"], "points": coords})
            total_roads += 1
        elif "building" in tags and len(coords) >= 3:
            lvl = tags.get("building:levels", "5")
            try:
                levels = float(lvl)
            except ValueError:
                levels = 5.0
            chunks[key]["buildings"].append({"name": tags.get("name", ""), "height": round(levels * 3.4, 1), "footprint": coords})
            total_buildings += 1

    # Save a compact combined Sector 62 & 63 manifest for instant streaming
    all_roads = []
    all_buildings = []
    all_pois = []
    for k, payload in chunks.items():
        all_roads.extend(payload["roads"])
        all_buildings.extend(payload["buildings"])
        all_pois.extend(payload["pois"])
        with open(os.path.join(out_dir, f"chunk_{k.replace(',', '_')}.json"), "w", encoding="utf-8") as f:
            json.dump({"game": "PROJECT NCR", "district": "Sector 62 & 63", "chunk": k, "attribution": "© OpenStreetMap contributors (ODbL)", **payload}, f)

    print(f"[PROJECT NCR] Sector 62 & 63: {len(chunks)} chunks | {total_roads} roads | {total_buildings} buildings | {len(all_pois)} POIs")
    print("SAMPLE_POIS:", [p["name"] for p in all_pois[:14]])


if __name__ == "__main__":
    main()
