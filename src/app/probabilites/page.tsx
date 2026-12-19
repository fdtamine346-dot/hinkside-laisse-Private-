import Link from "next/link";
import type { Metadata } from "next";
import { ChevronRight, Percent, Sparkles } from "lucide-react";
import { compName, getMatchesForDay } from "@/lib/data";
import { afficheScore, AFFICHE_MIN, orderGames } from "@/app/parier/affiches";
import { Notice } from "@/components/football";
import { Crest } from "@/components/media";
import { LocalTime } from "@/components/LocalTime";
import type { Match } from "@/lib/types";

export const metadata: Metadata = { title: "Probabilités" };
export const revalidate = 300;

function Row({ m }: { m: Match }) {
  return (
    <Link href={`/probabilites/${m.id}`} className="group flex items-center gap-3 rounded-2xl px-3 py-3 transition hover:bg-surface-2">
      <div className="w-16 shrink-0 text-xs text-muted tabular"><LocalTime iso={m.utcDate} mode="date" /><br /><LocalTime iso={m.utcDate} /></div>
      <div className="grid min-w-0 flex-1 gap-1.5">
        <div className="flex items-center gap-2 font-semibold"><Crest src={m.home.crest} name={m.home.name} size={22} /><span className="truncate">{m.home.shortName}</span></div>
        <div className="flex items-center gap-2 font-semibold"><Crest src={m.away.crest} name={m.away.name} size={22} /><span className="truncate">{m.away.shortName}</span></div>
      </div>
      <span className="hidden text-xs text-muted sm:block">{compName(m.competition.code, m.competition.name)}</span>
      <span className="flex items-center gap-1 rounded-full bg-surface-2 px-3 py-1.5 text-xs font-semibold text-accent group-hover:bg-brand group-hover:text-night">
        <Percent size={13} />Voir<ChevronRight size={14} />
      </span>
    </Link>
  );
}

/** Onglet Probabilités : tous les matchs à venir, les grandes affiches d'abord. */
export default async function Probabilites() {
  const result = await getMatchesForDay(0);
  const now = Date.now();
  const upcoming = result.ok
    ? result.data.filter((m) => ["SCHEDULED", "TIMED"].includes(m.status) && Date.parse(m.utcDate) > now && m.home.name && m.away.name)
    : [];
  const ordered = orderGames(upcoming.map((m) => ({ m, date: m.utcDate, fame: afficheScore(m.home.id, m.away.id, m.competition.code) })));
  const big = ordered.filter((g) => g.fame >= AFFICHE_MIN).map((g) => g.m);
  const rest = ordered.filter((g) => g.fame < AFFICHE_MIN).map((g) => g.m);
  const byComp = new Map<string, Match[]>();
  for (const m of rest) byComp.set(m.competition.code, [...(byComp.get(m.competition.code) ?? []), m]);

  return (
    <div className="grid gap-6">
      <section className="relative overflow-hidden rounded-[28px] bg-night px-6 py-10 text-white sm:px-10">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-brand/25 blur-3xl" />
        <div className="relative max-w-2xl">
          <div className="text-[11px] font-bold uppercase tracking-[.16em] text-brand">ThinkPredict · gratuit</div>
          <h1 className="mt-2 font-display text-4xl font-bold sm:text-5xl">Probabilités</h1>
          <p className="mt-3 text-white/70">
            Choisis un match : chances de victoire, nombre de buts, scores exacts, mi-temps et probabilité de marquer de chaque joueur.
            Tout est calculé par le modèle ThinkSide à partir des statistiques réelles de la saison.
          </p>
          <Link href="/plus" className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-brand px-4 py-2 text-sm font-semibold text-night">
            <Sparkles size={15} />Avis de pros avec ThinkSide Plus
          </Link>
        </div>
      </section>

      {!result.ok && <Notice title="Matchs indisponibles" tone="warn">{result.message}</Notice>}
      {result.ok && !upcoming.length && <Notice title="Aucun match à venir">Reviens bientôt : les prochains matchs apparaîtront ici.</Notice>}

      {big.length > 0 && (
        <section className="card p-3 sm:p-4">
          <div className="px-3 pb-2 pt-1 text-[11px] font-bold uppercase tracking-[.14em] text-accent">Les grandes affiches</div>
          <div className="grid divide-y divide-line">{big.map((m) => <Row key={m.id} m={m} />)}</div>
        </section>
      )}
      {[...byComp.entries()].map(([code, list]) => (
        <section key={code} className="card p-3 sm:p-4">
          <div className="flex items-center gap-2 px-3 pb-2 pt-1 text-sm font-semibold">
            <Crest src={list[0].competition.emblem} name={list[0].competition.name} size={20} />{compName(code, list[0].competition.name)}
          </div>
          <div className="grid divide-y divide-line">{list.map((m) => <Row key={m.id} m={m} />)}</div>
        </section>
      ))}
      <p className="text-xs text-muted">Les probabilités sont des estimations statistiques, jamais des certitudes.</p>
    </div>
  );
}
