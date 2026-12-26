import { NextResponse } from "next/server";
import { GAME_NAME, GAME_REGION, GAME_VERSION } from "@/game/constants";

export async function GET() {
  const firebaseReady = Boolean(
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY && process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
  );

  return NextResponse.json({
    ok: true,
    game: GAME_NAME,
    region: GAME_REGION,
    version: GAME_VERSION,
    firebaseConfigured: firebaseReady,
    timestamp: new Date().toISOString(),
  });
}
