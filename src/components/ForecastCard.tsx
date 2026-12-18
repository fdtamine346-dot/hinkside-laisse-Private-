import Link from "next/link";
import { Trophy, Goal, Handshake } from "lucide-react";
import type { Forecast, PlayerOdds } from "@/lib/data";
import type { TeamRef } from "@/lib/types";
import { Crest } from "./media";

const pc = (x: number) => `${Math.round(x * 100)} %`;

/** Pronostic d'un match : gagnant, score, buteurs et passeurs probables (probabilités, jamais des certitudes). */
export function ForecastCard({ f, home, away }: { f: Forecast; home: TeamRef; away: TeamRef }) {
  const best = Math.max(f.pHome, f.pDraw, f.pAway);
  const winner = best === f.pDraw ? null : best === f.pHome ? home : away;
  const team = (id: number) => (id === home.id ? home : away);
  const List = ({ title, icon, items }: { title: string; icon: React.ReactNode; items: PlayerOdds[] }) => (
    <div className="rounded-2xl bg-surface-2 p-4">
      <div className="mb-2 flex items-center gap-2 text-sm font-semibold">{icon}{title}</div>
      {items.length ? (
        <ol className="grid gap-1.5">
          {items.map((p) => (
            <li key={`${p.teamId}-${p.name}`} className="flex items-center gap-2 text-sm">
              <Crest src={team(p.teamId).crest} name={team(p.teamId).name} size={18} />
              {p.id ? <Link href={`/player/${p.id}`} className="min-w-0 flex-1 truncate font-medium hover:text-accent">{p.name}</Link> : <span className="min-w-0 flex-1 truncate font-medium">{p.name}</span>}
              {!p.starter && <span className="chip !py-0 text-[10px]">remplaçant ?</span>}
              <span className="w-12 text-right font-bold tabular">{pc(p.p)}</span>
            </li>
          ))}
        </ol>
      ) : <p className="text-sm text-muted">Pas assez de données cette saison.</p>}
    </div>
  );
  return (
    <section className="card p-5">
      <div className="mb-4 flex items-center gap-2"><Trophy size={18} className="text-accent" /><h2 className="section-title">Pronostic ThinkSide</h2></div>
      <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr_1fr]">
        <div className="rounded-2xl bg-night p-4 text-white">
          <div className="text-[11px] uppercase tracking-[.12em] text-brand">Gagnant probable</div>
          <div className="mt-2 flex items-center gap-3">
            {winner ? <Crest src={winner.crest} name={winner.name} size={44} /> : null}
            <div><div className="font-display text-2xl font-bold">{winner ? winner.shortName : "Match nul"}</div><div className="text-sm text-white/70">{pc(best)} de chances</div></div>
          </div>
          <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-white/10">
            <div className="bg-brand" style={{ width: pc(f.pHome) }} /><div className="bg-white/40" style={{ width: pc(f.pDraw) }} /><div className="bg-white" style={{ width: pc(f.pAway) }} />
          </div>
          <div className="mt-1.5 flex justify-between text-xs text-white/70 tabular"><span>{home.shortName} {pc(f.pHome)}</span><span>Nul {pc(f.pDraw)}</span><span>{away.shortName} {pc(f.pAway)}</span></div>
          <div className="mt-3 text-sm">Score le plus probable : <b className="tabular">{f.topScore.home}–{f.topScore.away}</b></div>
        </div>
        <List title="Buteurs probables" icon={<Goal size={16} className="text-accent" />} items={f.scorers} />
        <List title="Passeurs probables" icon={<Handshake size={16} className="text-accent" />} items={f.assisters} />
      </div>
      <p className="mt-3 text-[11px] text-muted">
        Probabilité de marquer (ou de faire une passe décisive) au moins une fois, calculée à partir des buts attendus de chaque équipe et de la part de chaque joueur dans les buts de son club cette saison
        {f.lineups === "official" ? ", avec les compositions officielles" : f.lineups === "probable" ? ", avec les compositions probables" : ""}. Modèle : {f.method}. Une probabilité n&apos;est jamais une certitude.
      </p>
    </section>
  );
}
