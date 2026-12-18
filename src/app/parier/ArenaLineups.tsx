"use client";
import { useEffect, useState } from "react";
import { PitchLineup } from "@/components/Pitch";
import type { Lineup, TeamRef } from "@/lib/types";

type Data = {
  match: { id: number; home: TeamRef; away: TeamRef };
  home: Lineup | null; away: Lineup | null; official: boolean;
  prediction: { pHome: number; pDraw: number; pAway: number; topScore: { home: number; away: number } } | null;
};
const memo = new Map<number, Promise<Data | null>>();
const load = (id: number) => {
  if (!memo.has(id)) memo.set(id, fetch(`/api/lineup?id=${id}`).then((r) => (r.ok ? r.json() : null)).catch(() => null));
  return memo.get(id)!;
};

/** Les onze de chaque équipe (officiels ou probables) et la prédiction, à la place du stade. */
export function ArenaLineups({ matchId, nextIds = [] }: { matchId: number; nextIds?: number[] }) {
  const [d, setD] = useState<Data | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    setD(undefined);
    load(matchId).then((x) => live && setD(x));
    nextIds.forEach((id) => load(id)); // précharge les matchs voisins : changement de match instantané
    return () => { live = false; };
  }, [matchId, nextIds.join(",")]); // eslint-disable-line react-hooks/exhaustive-deps

  if (d === undefined) return <div className="grid gap-4 md:grid-cols-2">{[0, 1].map((i) => <div key={i} className="aspect-[4/3] animate-pulse rounded-[18px] bg-surface-2" />)}</div>;
  if (!d || (!d.home && !d.away)) return <p className="rounded-2xl border border-line p-4 text-sm text-muted">Compositions indisponibles pour ce match.</p>;
  const pc = (x: number) => `${Math.round(x * 100)} %`;
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-semibold">{d.official ? "Compositions officielles" : "Compositions probables · estimation ThinkSide"}</span>
        {d.prediction && (
          <span className="tabular text-muted">Prédiction : {d.match.home.shortName} <b className="text-ink">{pc(d.prediction.pHome)}</b> · Nul <b className="text-ink">{pc(d.prediction.pDraw)}</b> · {d.match.away.shortName} <b className="text-ink">{pc(d.prediction.pAway)}</b> · score probable <b className="text-ink">{d.prediction.topScore.home}–{d.prediction.topScore.away}</b></span>
        )}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {d.home && <PitchLineup compact lineup={d.home} team={d.match.home} />}
        {d.away && <PitchLineup compact lineup={d.away} team={d.match.away} />}
      </div>
    </div>
  );
}
