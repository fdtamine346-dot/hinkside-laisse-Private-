import { member } from "@/lib/account";
import { NextResponse } from "next/server";
import { z } from "zod";
import { askThinkAI } from "@/lib/ai/thinkai";

// Limitation simple par adresse IP (par instance). En production : Upstash Redis (voir README).
const WINDOW = 24 * 60 * 60_000;

const hits = new Map<string, number[]>();

const Body = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(2000) })).min(1).max(20),
  context: z.string().max(400).optional(),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, message: "Requête invalide." }, { status: 400 });
  const id=await member();
  const limit=id?15:3;
  const key=id?"account:"+id:"guest:"+(req.headers.get("x-forwarded-for")?.split(",")[0].trim()||"local");
  const now=Date.now();
  if(hits.size>1000)for(const [k,v] of hits)if(!v.length||now-v[v.length-1]>=WINDOW)hits.delete(k);
  const list=(hits.get(key)||[]).filter(t=>now-t<WINDOW);
  if(list.length>=limit)return NextResponse.json({ok:false,login:!id,message:id?"Limite de 15 questions sur 24 h atteinte.":"Connecte-toi pour poser 15 questions par jour."},{status:429});
  list.push(now);hits.set(key,list);
  let answered=false;
  try {
    const r = await askThinkAI(parsed.data.messages, parsed.data.context);
    answered=r.ok;
    return NextResponse.json(r, { status: r.ok ? 200 : 503 });
  } catch (e) {
    console.error("[thinkai]", e);
    return NextResponse.json({ ok: false, message: "ThinkAI est momentanément indisponible." }, { status: 502 });
  } finally {
    if(!answered){
      const values=hits.get(key);
      const at=values?.indexOf(now)??-1;
      if(values && at>=0)values.splice(at,1);
    }
  }
}
