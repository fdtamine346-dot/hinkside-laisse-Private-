import { NextResponse } from "next/server";
import { z } from "zod";
import { askThinkAI } from "@/lib/ai/thinkai";

// Limitation simple par adresse IP (par instance). En production : Upstash Redis (voir README).
const WINDOW = 60 * 60_000;
const LIMIT = Number(process.env.THINKAI_FREE_PER_HOUR || 15);
const hits = new Map<string, number[]>();

const Body = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(2000) })).min(1).max(20),
  context: z.string().max(400).optional(),
});

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW);
  if (list.length >= LIMIT) {
    return NextResponse.json({ ok: false, message: `Limite gratuite atteinte (${LIMIT} questions par heure). ThinkSide Plus augmentera cette limite.` }, { status: 429 });
  }
  list.push(now); hits.set(ip, list);

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, message: "Requête invalide." }, { status: 400 });
  try {
    const r = await askThinkAI(parsed.data.messages, parsed.data.context);
    return NextResponse.json(r, { status: r.ok ? 200 : 503 });
  } catch (e) {
    console.error("[thinkai]", e);
    return NextResponse.json({ ok: false, message: "ThinkAI est momentanément indisponible." }, { status: 502 });
  }
}
