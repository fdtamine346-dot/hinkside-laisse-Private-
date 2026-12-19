import { NextResponse } from "next/server";
import * as fd from "@/lib/providers/football-data";
import { getMatchLineups, getPrediction, isFinished } from "@/lib/data";
import { likelyScore } from "@/lib/predict/engine";

// Compositions (officielles ou probables) + prédiction d'un match : /api/lineup?id=123
export async function GET(req: Request) {
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: "id invalide" }, { status: 400 });
  const m = await fd.getMatch(id);
  if (!m.ok) return NextResponse.json({ error: m.message }, { status: 502 });
  const [lineups, prediction] = await Promise.all([getMatchLineups(m.data), isFinished(m.data) ? null : getPrediction(m.data)]);
  return NextResponse.json({
    match: { id, home: m.data.home, away: m.data.away },
    ...lineups,
    prediction: prediction?.ok ? { pHome: prediction.data.pHome, pDraw: prediction.data.pDraw, pAway: prediction.data.pAway, topScore: likelyScore(prediction.data.lambdaHome, prediction.data.lambdaAway) } : null,
  }, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600" } });
}
