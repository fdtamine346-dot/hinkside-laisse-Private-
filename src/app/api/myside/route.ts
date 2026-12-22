import { NextResponse } from "next/server";
import * as fd from "@/lib/providers/football-data";

// Résumé personnalisé pour les clubs suivis (MySide). Max 3 clubs par appel.
export async function GET(req: Request) {
  const ids = (new URL(req.url).searchParams.get("teams") || "").split(",").map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 3);
  const out = await Promise.all(ids.map(async (id) => {
    const [t, m] = await Promise.all([fd.getTeam(id), fd.getTeamMatches(id)]);
    if (!t.ok) return { id, error: t.message };
    const ms = m.ok ? [...m.data].sort((a,b)=>a.utcDate.localeCompare(b.utcDate)) : [];
    return {
      id,
      team: { id: t.data.id, name: t.data.name, shortName: t.data.shortName, crest: t.data.crest, venue: t.data.venue, coach: t.data.coach?.name },
      squad: t.data.squad.slice(0, 40).map((p) => ({ id: p.id, name: p.name, position: p.position })),
      last: ms.filter((x) => x.status === "FINISHED").slice(-3).reverse(),
      next: ms.filter((x) => ["SCHEDULED", "TIMED", "IN_PLAY", "PAUSED"].includes(x.status)).slice(0, 3),
    };
  }));
  return NextResponse.json({ clubs: out });
}
