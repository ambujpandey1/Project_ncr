#!/usr/bin/env python3
"""
PROJECT NCR — Offline OpenStreetMap Noida Data Processor
---------------------------------------------------------
Converts exported OpenStreetMap (.osm / GeoJSON) data for Noida, UP, India
into local-tangent-plane 250m x 250m chunk JSON files compatible with
src/game/world/chunkGenerator.ts.

Usage (free, no paid APIs required):
  1. Download a Noida bounding box from https://www.openstreetmap.org/export
     or Overpass API (https://overpass-api.de/) covering:
       lat 28.43..28.63, lon 77.29..77.49
  2. Run:
       python scripts/process_osm_noida.py --input noida.json --out public/world/chunks

Attribution: Output preserves © OpenStreetMap contributors (ODbL).
"""

import argparse
import json
import math
import os
import urllib.parse
import urllib.request
from collections import defaultdict

ORIGIN_LAT = 28.5708  # Noida Sector 18
ORIGIN_LON = 77.3260
CHUNK_SIZE = 250.0

METERS_PER_DEG_LAT = 110820.0
METERS_PER_DEG_LON = 111320.0 * math.cos(math.radians(ORIGIN_LAT))


def lat_lon_to_local(lat: float, lon: float) -> tuple[float, float]:
    x = (lon - ORIGIN_LON) * METERS_PER_DEG_LON
    z = -(lat - ORIGIN_LAT) * METERS_PER_DEG_LAT
    return round(x, 2), round(z, 2)


def chunk_key(x: float, z: float) -> str:
    cx = math.floor((x + CHUNK_SIZE / 2.0) / CHUNK_SIZE)
    cz = math.floor((z + CHUNK_SIZE / 2.0) / CHUNK_SIZE)
    return f"{cx},{cz}"


def process_overpass_json(input_path: str, out_dir: str) -> None:
    with open(input_path, "r", encoding="utf-8-sig") as f:
        data = json.load(f)

    nodes: dict[int, tuple[float, float]] = {}
    chunks: dict[str, dict] = defaultdict(lambda: {"roads": [], "buildings": [], "pois": []})

    for el in data.get("elements", []):
        if el.get("type") == "node":
            nodes[el["id"]] = (el["lat"], el["lon"])
            tags = el.get("tags", {})
            if "name" in tags and any(k in tags for k in ("amenity", "shop", "railway", "leisure")):
                x, z = lat_lon_to_local(el["lat"], el["lon"])
                chunks[chunk_key(x, z)]["pois"].append({
                    "name": tags["name"],
                    "x": x,
                    "z": z,
                    "tags": {k: tags[k] for k in ("amenity", "shop", "railway", "leisure") if k in tags},
                })

    for el in data.get("elements", []):
        if el.get("type") != "way":
            continue
        tags = el.get("tags", {})
        coords = [lat_lon_to_local(*nodes[nid]) for nid in el.get("nodes", []) if nid in nodes]
        if len(coords) < 2:
            continue
        cx, cz = coords[0]
        key = chunk_key(cx, cz)
        if "highway" in tags:
            chunks[key]["roads"].append({
                "name": tags.get("name", ""),
                "highway": tags["highway"],
                "points": coords,
            })
        elif "building" in tags and len(coords) >= 3:
            levels = float(tags.get("building:levels", 4)) if str(tags.get("building:levels", "")).isdigit() else 4.0
            chunks[key]["buildings"].append({
                "name": tags.get("name", ""),
                "height": round(levels * 3.2, 1),
                "footprint": coords,
            })

    os.makedirs(out_dir, exist_ok=True)
    for key, payload in chunks.items():
        path = os.path.join(out_dir, f"chunk_{key.replace(',', '_')}.json")
        with open(path, "w", encoding="utf-8") as out:
            json.dump(
                {
                    "game": "PROJECT NCR",
                    "chunk": key,
                    "chunkSize": CHUNK_SIZE,
                    "origin": {"lat": ORIGIN_LAT, "lon": ORIGIN_LON},
                    "attribution": "© OpenStreetMap contributors (ODbL)",
                    **payload,
                },
                out,
            )

    print(f"[PROJECT NCR] Generated {len(chunks)} chunks in {out_dir}")


def fetch_overpass_sector18(out_json_path: str, radius_m: int = 850) -> None:
    """Downloads real Sector 18 / DLF Mall / Atta Market data from free Overpass API."""
    query = f"""
    [out:json][timeout:25];
    (
      way["highway"](around:{radius_m},{ORIGIN_LAT},{ORIGIN_LON});
      way["building"](around:{radius_m},{ORIGIN_LAT},{ORIGIN_LON});
      node["name"]["amenity"](around:{radius_m},{ORIGIN_LAT},{ORIGIN_LON});
      node["name"]["railway"="station"](around:{radius_m},{ORIGIN_LAT},{ORIGIN_LON});
    );
    (._;>;);
    out body;
    """
    url = "https://overpass-api.de/api/interpreter"
    data = urllib.parse.urlencode({"data": query}).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers={"User-Agent": "PROJECT-NCR-OSM-Importer/0.4"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        raw = resp.read().decode("utf-8")
    with open(out_json_path, "w", encoding="utf-8") as f:
        f.write(raw)
    print(f"[PROJECT NCR] Downloaded real OSM Noida extract to {out_json_path}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Convert Noida OSM JSON to PROJECT NCR chunks.")
    parser.add_argument("--input", help="Path to Overpass API JSON export")
    parser.add_argument("--fetch-overpass", action="store_true", help="Fetch Sector 18 from free Overpass API")
    parser.add_argument("--radius", type=int, default=850, help="Overpass fetch radius in meters")
    parser.add_argument("--out", default="public/world/chunks", help="Output directory")
    args = parser.parse_args()
    if args.fetch_overpass:
        os.makedirs(args.out, exist_ok=True)
        extracted = os.path.join(args.out, "_noida_raw.json")
        fetch_overpass_sector18(extracted, args.radius)
        process_overpass_json(extracted, args.out)
    elif args.input:
        process_overpass_json(args.input, args.out)
    else:
        parser.error("Provide --input <file.json> or --fetch-overpass")
