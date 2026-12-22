import {byVenue} from "@/lib/venue";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import * as fd from "@/lib/providers/football-data";
import { COMPETITION_META, compName, dataStatus, isFinished } from "@/lib/data";
import { MatchRow, Notice, SectionHead, StandingsTable } from "@/components/football";
import { Crest, Portrait } from "@/components/media";
import { UpdatedAt } from "@/components/LocalTime";
import { SetupNotice } from "@/components/SetupNotice";
import { ThinkAIPanel } from "@/components/ThinkAIPanel";

export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  return { title: compName((await params).code) };
}

export default async function CompetitionPage({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ view?: string; sort?:string }> }) {
  const code = (await params).code.toUpperCase();
  if (!COMPETITION_META[code]) notFound();
  if (!dataStatus().footballData) return <SetupNotice />;
  const view = (await searchParams).view === "home" ? "home" : (await searchParams).view === "away" ? "away" : "total";
  const [st, sc, ms] = await Promise.all([fd.getStandings(code), fd.getAllScorers(code), fd.getCompetitionMatches(code)]);
  const matches = ms.ok ? ms.data : [];
  const split=st.ok&&view!=="total"&&st.data[view].length!==st.data.total.length;
  const rows=!st.ok?[]:split?byVenue(st.data.total,matches,view):st.data[view];
  const assists=(await searchParams).sort==="assists";
  const players=sc.ok?[...sc.data].sort((a,b)=>assists?(b.assists??-1)-(a.assists??-1):b.goals-a.goals):[];
  const recent = matches.filter(isFinished).slice(-8).reverse();
  const upcoming = matches.filter((m) => !isFinished(m)).slice(0, 8);
  const meta = COMPETITION_META[code];

  return (
    <div className="grid gap-6">
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
        {Object.entries(COMPETITION_META).map(([c, m]) => (
          <Link key={c} href={`/competition/${c}`} className={`chip whitespace-nowrap !px-3 !py-1.5 ${c === code ? "!bg-night !text-white dark:!bg-brand dark:!text-night" : ""}`}>{m.name}</Link>
        ))}
      </div>

      <header className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-brand-deep to-night p-6 text-white sm:p-8">
        <div className="flex items-center gap-5">
          <span className="grid h-20 w-20 place-items-center rounded-3xl bg-white p-3"><Crest src={st.ok ? st.data.competition.emblem : undefined} name={meta.name} size={60} /></span>
          <div>
            <div className="text-xs font-semibold uppercase tracking-[.14em] text-brand">{meta.country}{st.ok && st.data.season ? ` · Saison ${st.data.season}` : ""}</div>
            <h1 className="font-display text-3xl font-bold sm:text-4xl">{meta.name}</h1>
          </div>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <section className="card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between px-4 pt-4">
            <SectionHead title="Classement" />
            {!st.ok || !st.data.groups ? (
              <div className="mb-3 flex gap-1 rounded-full bg-surface-2 p-1 text-xs font-semibold">
                {[["total", "Général"], ["home", "Domicile"], ["away", "Extérieur"]].map(([v, l]) => (
                  <Link key={v} href={`?view=${v}&sort=${assists?"assists":"goals"}`} scroll={false} className={`rounded-full px-3 py-1 ${view === v ? "bg-surface shadow-sm" : "text-muted"}`}>{l}</Link>
                ))}
              </div>
            ) : null}
          </div>
          {!st.ok ? <div className="p-4"><Notice title="Classement indisponible">{st.message}</Notice></div>
            : st.data.groups ? (
              <div className="grid gap-4 p-2">{st.data.groups.map((g) => <div key={g.name}><div className="px-4 py-2 text-sm font-semibold">{g.name}</div><StandingsTable rows={g.rows} compact zones={false} /></div>)}</div>
            ) : st.data.total.length ? rows.length ? <>{split&&<p className="px-4 pb-2 text-xs text-muted">Calculé sur les matchs terminés · points, différence de buts, buts marqués.</p>}<StandingsTable rows={rows} zones={view==="total"&&code!=="CL"} /></> : <p className="p-4">Résultats incomplets pour ce classement.</p> : <p className="p-4 text-sm text-muted">Le classement sera publié après les premiers matchs.</p>}
          {st.ok && <div className="px-4 py-3"><UpdatedAt iso={st.data.source.fetchedAt} provider={st.data.source.provider} /></div>}
        </section>

        <div className="grid content-start gap-6">
          <section className="card p-4">
            <SectionHead title="Buteurs et passeurs" />
            {sc.ok && sc.data.length ? (
              <div><div className="mb-3 flex gap-2">{["goals","assists"].map(k=><Link key={k} scroll={false} href={`?view=${view}&sort=${k}`} className={`chip ${assists===(k==="assists")?"!bg-brand !text-night":""}`}>{k==="goals"?"Buteurs":"Passeurs"}</Link>)}</div>
              <p className="mb-2 text-xs text-muted">{players.length} joueurs · Données du classement des buteurs. Certains passeurs sans but peuvent manquer.{!sc.complete&&" Liste partielle."}</p>
              <div className="max-h-[68vh] overflow-auto"><table className="w-full text-sm tabular">
                <thead className="sticky top-0 bg-surface text-[11px] uppercase text-muted"><tr><th className="text-left font-semibold">Joueur</th><th className="font-semibold">MJ</th><th className="font-semibold">B</th><th className="font-semibold">PD</th></tr></thead>
                <tbody>
                  {players.map((s,i) => (
                    <tr key={s.player.id+"-"+s.team.id} className="border-t border-line/60">
                      <td className="py-1.5"><Link href={`/player/${s.player.id}`} className="flex items-center gap-2 hover:text-accent"><small>{i+1}</small><Portrait name={s.player.name} size={28} /><span className="min-w-0"><span className="block truncate font-semibold">{s.player.name}</span><span className="flex items-center gap-1 text-xs text-muted"><Crest src={s.team.crest} name={s.team.name} size={12} />{s.team.shortName}</span></span></Link></td>
                      <td className="text-center text-muted">{s.played ?? "—"}</td><td className="text-center font-bold">{s.goals}</td><td className="text-center">{s.assists ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table></div></div>
            ) : <p className="text-sm text-muted">{sc.ok ? "Pas encore de buteur cette saison." : sc.message}</p>}
          </section>
          <ThinkAIPanel context={`Page de la compétition ${meta.name} (code ${code}).`} suggestions={[`Qui est le mieux placé pour gagner ${meta.name} ?`, `Quelle équipe surprend le plus cette saison ?`]} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card overflow-hidden"><div className="px-4 pt-4"><SectionHead title="À venir" /></div><div className="divide-y divide-line">{upcoming.map((m) => <MatchRow key={m.id} m={m} />)}</div>{!upcoming.length && <p className="p-4 text-sm text-muted">Aucun match programmé.</p>}</section>
        <section className="card overflow-hidden"><div className="px-4 pt-4"><SectionHead title="Derniers résultats" /></div><div className="divide-y divide-line">{recent.map((m) => <MatchRow key={m.id} m={m} />)}</div>{!recent.length && <p className="p-4 text-sm text-muted">Aucun résultat.</p>}</section>
      </div>
    </div>
  );
}
