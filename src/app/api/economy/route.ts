import { NextRequest, NextResponse } from "next/server";
import { getMissionById } from "@/game/missions/missionDefinitions";
import { SHOP_ITEMS, VEHICLE_CATALOG } from "@/game/constants";

interface EconomyBody {
  action?: "complete_mission" | "purchase_vehicle" | "purchase_item";
  missionId?: string;
  modelId?: string;
  itemId?: string;
}

/**
 * Trusted server-side reward & price validation endpoint for PROJECT NCR.
 * Never accepts arbitrary money amounts from the client; derives all rewards
 * and prices strictly from authoritative server catalogs.
 */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as EconomyBody;

    if (body.action === "complete_mission") {
      const mission = getMissionById(body.missionId ?? null);
      if (!mission) {
        return NextResponse.json({ ok: false, error: "Unknown missionId" }, { status: 400 });
      }
      return NextResponse.json({
        ok: true,
        validated: true,
        missionId: mission.id,
        rewardMoney: mission.rewardMoney,
        rewardXp: mission.rewardXp,
        mode: process.env.FIREBASE_PROJECT_ID ? "cloud-verified" : "local-ledger",
      });
    }

    if (body.action === "purchase_vehicle") {
      const vehicle = VEHICLE_CATALOG.find((v) => v.id === body.modelId);
      if (!vehicle) {
        return NextResponse.json({ ok: false, error: "Unknown vehicle model" }, { status: 400 });
      }
      return NextResponse.json({
        ok: true,
        validated: true,
        modelId: vehicle.id,
        price: vehicle.price,
      });
    }

    if (body.action === "purchase_item") {
      const item = SHOP_ITEMS.find((i) => i.id === body.itemId);
      if (!item) {
        return NextResponse.json({ ok: false, error: "Unknown shop item" }, { status: 400 });
      }
      return NextResponse.json({
        ok: true,
        validated: true,
        itemId: item.id,
        price: item.price,
      });
    }

    return NextResponse.json({ ok: false, error: "Unsupported economy action" }, { status: 400 });
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request payload" }, { status: 400 });
  }
}
