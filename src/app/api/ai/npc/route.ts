import { NextRequest, NextResponse } from "next/server";

const FALLBACK_LINES: Record<string, string[]> = {
  chaiwala: [
    "Bhaiya cutting chai loge ya masala? Sector 18 mein garam chai se hi din banta hai!",
    "Aaj Atta Market mein bheed full hai — auto sambhal ke le jaana!",
  ],
  auto: [
    "Sector 18 Metro se DLF Mall? Meter se chalenge bhaiya, seedhe baitho!",
    "Expressway pe abhi signal khula hai, Jaldi nikal jaoge!",
  ],
  techie: [
    "Sprint deploy chal raha hai Sector 62 mein — pehle ek coffee toh banti hai!",
    "Electronic City Metro se Seedha H-Block 5 minute lagta hai.",
  ],
  police: [
    "Traffic rules follow karo, helmet aur seatbelt zaroori hai Noida mein.",
    "Koi crime mat karna — PCR patrol Sector 18 se Sector 62 tak active hai!",
  ],
};

/**
 * Server-side Gemini NPC Dialogue Route for PROJECT NCR.
 * Keeps GEMINI_API_KEY strictly on the server (never exposed to browser code).
 */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      persona?: "chaiwala" | "auto" | "techie" | "police";
      message?: string;
      landmark?: string;
    };

    const persona = body.persona && FALLBACK_LINES[body.persona] ? body.persona : "chaiwala";
    const message = (body.message ?? "").trim().slice(0, 220) || "Hello bhaiya!";
    const landmark = (body.landmark ?? "Sector 18, Noida").slice(0, 60);
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      const pool = FALLBACK_LINES[persona];
      return NextResponse.json({
        ok: true,
        source: "local-fallback",
        reply: pool[Math.floor(Math.random() * pool.length)],
      });
    }

    const roleDesc =
      persona === "chaiwala"
        ? "a friendly chai-wala running Sharma Chai Thela near Atta Market, Noida"
        : persona === "auto"
          ? "a witty green auto-rickshaw driver near Noida Sector 18 Metro"
          : persona === "techie"
            ? "a friendly software engineer working in Noida Sector 62 IT Park"
            : "a firm but fair Noida Traffic Police officer near Sector 20";

    const systemPrompt = `You are ${roleDesc} inside the open-world 3D game PROJECT NCR (currently near ${landmark}). Reply in natural short Hinglish (max 2 concise sentences), fun, street-smart, realistic, safe-for-all-ages.`;

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;

    const resp = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: `${systemPrompt}\n\nPlayer: ${message}` }] }],
        generationConfig: { maxOutputTokens: 90, temperature: 0.8 },
      }),
    });

    if (!resp.ok) {
      const pool = FALLBACK_LINES[persona];
      return NextResponse.json({
        ok: true,
        source: "fallback-api-status",
        statusCode: resp.status,
        reply: pool[Math.floor(Math.random() * pool.length)],
      });
    }

    const data = (await resp.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!reply) {
      const pool = FALLBACK_LINES[persona];
      return NextResponse.json({
        ok: true,
        source: "fallback-empty",
        reply: pool[0],
      });
    }

    return NextResponse.json({
      ok: true,
      source: "gemini-live",
      reply,
    });
  } catch {
    return NextResponse.json({
      ok: true,
      source: "fallback-error",
      reply: "Arre bhaiya network thoda slow hai — chai piyo aur Noida ghoomo!",
    });
  }
}
