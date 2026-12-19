"use client";
import { useEffect, useState } from "react";
import { PitchLineup } from "@/components/Pitch";
import { Crest } from "@/components/media";
import type { Lineup, TeamRef } from "@/lib/types";

type Data = {
  match: { id: number; home: TeamRef; away: TeamRef };
  home: Lineup | null; away: Lineup | null; official: boolean;
  featured?: { home: Featured | null; away: Featured | null };
  prediction: { pHome: number; pDraw: number; pAway: number; topScore: { home: number; away: number } } | null;
};
type Featured = { id?: number; name: string; goals: number | null };
// Cache court : les compositions officielles tombent ~1 h avant le coup d'envoi, donc on redemande après 5 min.
// Un échec n'est jamais gardé en cache (le prochain affichage réessaie).
const memo = new Map<number, { at: number; task: Promise<Data | null> }>();
const FRESH = 5 * 60 * 1000;
export const load = (id: number) => {
  const hit = memo.get(id);
  if (hit && Date.now() - hit.at < FRESH) return hit.task;
  const task = fetch(`/api/lineup?id=${id}`, { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null)
    .then((x: Data | null) => {
      if (!x) memo.delete(id);
      return x;
    });
  memo.set(id, { at: Date.now(), task });
  return task;
};

/** Données d'un match, avec nouvelle tentative automatique si la source a refusé (limite de requêtes). */
function useMatchData(matchId: number) {
  const [d, setD] = useState<Data | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    setD(undefined);
    const get = (tries: number) =>
      load(matchId).then((x) => {
        if (!live) return;
        setD(x);
        if (!x && tries > 0) timer = setTimeout(() => get(tries - 1), 12000);
      });
    get(3);
    return () => { live = false; if (timer) clearTimeout(timer); };
  }, [matchId]);
  return d;
}

/** Les onze de chaque équipe (officiels ou probables) et la prédiction, à la place du stade. */
export function ArenaLineups({ matchId, nextIds = [] }: { matchId: number; nextIds?: number[] }) {
  const d = useMatchData(matchId);
  useEffect(() => {
    // précharge les matchs voisins après un court délai (évite de saturer la source quand on clique vite)
    const t = setTimeout(() => nextIds.forEach((id) => load(id)), 1500);
    return () => clearTimeout(t);
  }, [nextIds.join(",")]); // eslint-disable-line react-hooks/exhaustive-deps

  if (d === undefined) return <div className="grid gap-4 md:grid-cols-2">{[0, 1].map((i) => <div key={i} className="aspect-[4/3] animate-pulse rounded-[18px] bg-surface-2" />)}</div>;
  if (!d || (!d.home && !d.away)) return <p className="rounded-2xl border border-line p-4 text-sm text-muted">Compositions indisponibles pour ce match.</p>;
  const pc = (x: number) => `${Math.round(x * 100)} %`;
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-semibold">{d.official ? "Compositions officielles" : "Compositions probables · estimation ThinkSide"}</span>
        {d.prediction && (
          <span className="tabular text-muted">Prédiction : {d.match.home.shortName} <b className="text-ink">{pc(d.prediction.pHome)}</b> · Nul <b className="text-ink">{pc(d.prediction.pDraw)}</b> · {d.match.away.shortName} <b className="text-ink">{pc(d.prediction.pAway)}</b> · score pronostiqué <b className="text-ink">{d.prediction.topScore.home}–{d.prediction.topScore.away}</b></span>
        )}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {d.home && <PitchLineup compact lineup={d.home} team={d.match.home} />}
        {d.away && <PitchLineup compact lineup={d.away} team={d.match.away} />}
      </div>
    </div>
  );
}

const photos = new Map<string, Promise<string | undefined>>();
function photoOf(name: string, club: string) {
  const k = name + "|" + club;
  if (!photos.has(k)) photos.set(k, fetch(`/api/photo?name=${encodeURIComponent(name)}&club=${encodeURIComponent(club)}`)
    .then((r) => (r.ok ? r.json() : null)).then((j) => (j?.photo?.url as string | undefined))
    .catch(() => { photos.delete(k); return undefined; }));
  return photos.get(k)!;
}

function Star({ p, team, crest }: { p: Featured | null; team: string; crest?: string }) {
  // La photo est rattachée au joueur demandé : une réponse en retard (ancien match) est ignorée.
  const want = p ? p.name + "|" + team : "";
  const [got, setGot] = useState<{ key: string; src?: string }>({ key: "" });
  const [failed, setFailed] = useState<string>();
  useEffect(() => {
    if (!p) return;
    let live = true;
    photoOf(p.name, team).then((src) => { if (live) setGot({ key: want, src }); });
    return () => { live = false; };
  }, [want]); // eslint-disable-line react-hooks/exhaustive-deps
  const src = got.key === want && got.src !== failed ? got.src : undefined;
  return (
    <div className="flex w-[150px] flex-col items-center gap-2 text-center sm:w-[180px]">
      <div className="relative h-[150px] w-[150px] overflow-hidden rounded-full bg-white/10 ring-2 ring-white/20 sm:h-[180px] sm:w-[180px]">
        {src
          // eslint-disable-next-line @next/next/no-img-element
          ? <img key={src} src={src} alt="" onError={() => setFailed(src)} className="h-full w-full object-cover object-top" />
          : <div className="grid h-full w-full place-items-center"><Crest key={crest} src={crest} name={team} size={110} /></div>}
        {src && <span className="absolute bottom-2 right-2 rounded-full bg-white p-1"><Crest key={crest} src={crest} name={team} size={30} /></span>}
      </div>
      <div className="font-semibold leading-tight text-white">{p?.name ?? team}</div>
      {p?.goals != null && <div className="text-xs text-white/60">{p.goals} but{p.goals > 1 ? "s" : ""} cette saison</div>}
    </div>
  );
}

/** En-tête de Parier : un joueur de chaque équipe (photo libre de droits si disponible, sinon écusson). */
export function ArenaDuel({ matchId, home, away, crests }: { matchId: number; home: string; away: string; crests: (string | undefined)[] }) {
  const d = useMatchData(matchId);
  return (
    <div className="flex items-start justify-center gap-4 sm:gap-8">
      <Star key={matchId + "h"} p={d?.featured?.home ?? null} team={home} crest={crests[0]} />
      <span className="mt-16 font-display text-2xl font-bold italic text-white/80 sm:mt-20">VS</span>
      <Star key={matchId + "a"} p={d?.featured?.away ?? null} team={away} crest={crests[1]} />
    </div>
  );
}
