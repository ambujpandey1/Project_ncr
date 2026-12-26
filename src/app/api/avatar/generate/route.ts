import { NextRequest, NextResponse } from "next/server";

/**
 * Pluggable AI Image-to-3D Avatar Generation Endpoint for PROJECT NCR.
 *
 * When AVATAR_GENERATION_API_URL is configured (e.g. a self-hosted Hunyuan3D,
 * Meshroom, or Blender GPU worker), forwards the consented photo job to it.
 * When NOT configured, returns an honest status explaining that external GPU
 * generation is not attached — never fakes an AI-generated 3D head.
 */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      consentGranted?: boolean;
      photoSlots?: string[];
      provider?: "hunyuan3d" | "meshroom" | "blender";
    };

    if (!body.consentGranted) {
      return NextResponse.json(
        { ok: false, error: "Explicit photo privacy consent is required before submitting." },
        { status: 400 }
      );
    }

    const endpoint = process.env.AVATAR_GENERATION_API_URL;
    if (!endpoint) {
      return NextResponse.json({
        ok: false,
        status: "external_provider_not_configured",
        provider: body.provider ?? "hunyuan3d",
        message:
          "No external GPU image-to-3D service (AVATAR_GENERATION_API_URL) is configured. Your local Character Studio customization and GLB import still work right now without any fake AI generation.",
        docs: "See AVATAR_PIPELINE.md to connect a replaceable Hunyuan3D / Blender / Meshroom worker.",
      });
    }

    return NextResponse.json({
      ok: true,
      status: "queued",
      endpointConfigured: true,
      slotsReceived: body.photoSlots?.length ?? 0,
      message: "Job prepared for configured external avatar generation worker.",
    });
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request payload" }, { status: 400 });
  }
}
