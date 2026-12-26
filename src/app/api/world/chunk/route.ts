import { promises as fs } from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { generateChunk } from "@/game/world/chunkGenerator";
import { CHUNK_SIZE } from "@/game/constants";

/**
 * Serves chunk geometry for PROJECT NCR.
 * If a processed OpenStreetMap chunk JSON exists in public/world/chunks/chunk_<cx>_<cz>.json,
 * it returns that real-layout data; otherwise it seamlessly returns the deterministic procedural chunk.
 */
export async function GET(req: NextRequest) {
  const cx = Number(req.nextUrl.searchParams.get("cx") ?? 0);
  const cz = Number(req.nextUrl.searchParams.get("cz") ?? 0);

  if (!Number.isInteger(cx) || !Number.isInteger(cz) || Math.abs(cx) > 20 || Math.abs(cz) > 20) {
    return NextResponse.json({ ok: false, error: "Chunk coordinates out of bounds" }, { status: 400 });
  }

  const osmFile = path.join(process.cwd(), "public", "world", "chunks", `chunk_${cx}_${cz}.json`);
  try {
    const raw = await fs.readFile(osmFile, "utf-8");
    const osmChunk = JSON.parse(raw);
    return NextResponse.json({
      ok: true,
      chunkSize: CHUNK_SIZE,
      source: "osm-processed",
      attribution: "© OpenStreetMap contributors (ODbL)",
      chunk: osmChunk,
    });
  } catch {
    const chunk = generateChunk(cx, cz);
    return NextResponse.json({
      ok: true,
      chunkSize: CHUNK_SIZE,
      source: "procedural-noida-core",
      attribution: "© OpenStreetMap contributors (landmark coordinates)",
      chunk,
    });
  }
}
