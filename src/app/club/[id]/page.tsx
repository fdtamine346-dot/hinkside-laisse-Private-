import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { MapPin, CalendarClock, UserRound, Palette, Users } from "lucide-react";
import { compName, getTeamFull, isFinished } from "@/lib/data";
import { Form, MatchRow, Notice, SectionHead, Stat, StandingsTable } from "@/components/football";
import { Crest, Portrait } from "@/components/media";
import { LocalTime, UpdatedAt } from "@/components/LocalTime";
import { FavBackdrop, FollowClub, SquadGrid } from "@/components/ClubClient";
import { ThinkAIPanel } from "@/components/ThinkAIPanel";
import { ProResources } from "@/components/ProResources";
import type { Match } from "@/lib/types";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const r = await getTeamFull(Number((await params).id));
  return { title: r.ok ? r.data.team.name : "Club" };
}

const TABS = [["apercu", "Vue d'ensemble"], ["effectif", "Effectif"], ["calendrier", "Calendrier"], ["resultats", "Résultats"], ["stats", "Statistiques"], ["transferts", "Transferts"], ["thinkai", "ThinkAI"]] as const;

function teamStats(ms: Match[], id: number) {
  const s = { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, cs: 0, home: { p: 0, pts: 0 }, away: { p: 0, pts: 0 }, byComp: new Map<string, { p: number; w: number; d: number; l: number }>() };
  for (const m of ms.filter(isFinished)) {
    const home = m.home.id === id; const gf = (home ? m.score.home : m.score.away) ?? 0; const ga = (home ? m.score.away : m.score.home) ?? 0;
    const res = gf > ga ? "w" : gf === ga ? "d" : "l"; const pts = res === "w" ? 3 : res === "d" ? 1 : 0;
    s.p++; s[res]++; s.gf += gf; s.ga += ga; if (ga === 0) s.cs++;
    const side = home ? s.home : s.away; side.p++; side.pts += pts;
    const c = s.byComp.get(m.competition.code) ?? { p: 0, w: 0, d: 0, l: 0 }; c.p++; c[res]++; s.byComp.set(m.competition.code, c);
  }
  return s;
}

export default async function ClubPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const tab = (await searchParams).tab ?? "apercu";
  const r = await getTeamFull(id);
  if (!r.ok) { if (r.reason === "not_found") notFound(); return <Notice title="Club indisponible" tone="warn">{r.message}</Notice>; }
  const { team: t, matches, matchesError, transfers, injuries, league, standings } = r.data;
  const finished = matches.filter(isFinished);
  const upcoming = matches.filter((m) => !isFinished(m) && m.status !== "CANCELLED");
  const next = upcoming[0];
  const row = standings?.total.find((x) => x.team.id === id);
  const st = teamStats(matches, id);
  const coachName = t.coach?.name;

  return (
    <div className="grid gap-6">
      <header className="relative overflow-hidden rounded-[28px] bg-night text-white">
        <div className="pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full bg-brand/20 blur-3xl" />
        <FavBackdrop teamId={id} squad={t.squad} />
        <div className="relative grid gap-6 p-6 sm:p-8 lg:grid-cols-[auto_1fr]">
          <span className="grid h-28 w-28 place-items-center rounded-[28px] bg-white p-4 sm:h-36 sm:w-36"><Crest src={t.crest} name={t.name} size={110} /></span>
          <div className="flex flex-col justify-center gap-3">
            <div className="text-xs font-semibold uppercase tracking-[.14em] text-brand">{league ? compName(league.code, league.name) : t.area}{t.area ? ` · ${t.area}` : ""}</div>
            <h1 className="font-display text-3xl font-bold sm:text-5xl">{t.name}</h1>
            <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-white/75">
              {t.venue && <span className="flex items-center gap-1.5"><MapPin size={14} />{t.venue}</span>}
              {t.founded && <span className="flex items-center gap-1.5"><CalendarClock size={14} />Fondé en {t.founded}</span>}
              {coachName && <span className="flex items-center gap-1.5"><UserRound size={14} />{coachName}</span>}
              {t.clubColors && <span className="flex items-center gap-1.5"><Palette size={14} />{t.clubColors}</span>}
              <span className="flex items-center gap-1.5"><Users size={14} />{t.squad.length} joueurs</span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-4">
              <FollowClub id={t.id} name={t.shortName} crest={t.crest} />
              {row && <span className="text-sm"><b className="font-display text-xl">{row.position}ᵉ</b> <span className="text-white/60">· {row.points} pts</span></span>}
              {row?.form && <Form form={row.form} />}
            </div>
          </div>
        </div>
        <nav className="no-scrollbar relative flex gap-1 overflow-x-auto border-t border-white/10 px-4 py-2">
          {TABS.map(([k, l]) => (
            <Link key={k} href={`?tab=${k}`} scroll={false} className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium ${tab === k ? "bg-brand text-night" : "text-white/75 hover:bg-white/10"}`}>{l}</Link>
          ))}
        </nav>
      </header>

      {matchesError && <Notice title="Calendrier partiellement indisponible">{matchesError}</Notice>}

      {tab === "apercu" && (
        <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
          <div className="grid content-start gap-6">
            {next && (
              <Link href={`/match/${next.id}`} className="card flex flex-wrap items-center gap-4 p-5 hover:border-accent">
                <div className="w-full text-[11px] font-bold uppercase tracking-[.14em] text-accent">Prochain match · {compName(next.competition.code, next.competition.name)}</div>
                <Crest src={next.home.crest} name={next.home.name} size={48} />
                <div className="flex-1"><div className="font-display text-xl font-bold">{next.home.shortName} – {next.away.shortName}</div><div className="text-sm capitalize text-muted"><LocalTime iso={next.utcDate} mode="datetime" /></div></div>
                <Crest src={next.away.crest} name={next.away.name} size={48} />
              </Link>
            )}
            <div className="card overflow-hidden"><div className="px-4 pt-4"><SectionHead title="Derniers résultats" href="?tab=resultats" /></div><div className="divide-y divide-line">{finished.slice(-5).reverse().map((m) => <MatchRow key={m.id} m={m} highlight={id} />)}</div>{!finished.length && <p className="p-4 text-sm text-muted">Aucun résultat cette saison.</p>}</div>
            {injuries.length > 0 && (
              <div className="card p-4"><SectionHead title="Blessures et indisponibilités" kicker="Communiquées par la source" />
                <ul className="grid gap-2 sm:grid-cols-2">{injuries.map((i) => <li key={i.player} className="flex items-center gap-3 rounded-xl bg-surface-2 p-2.5"><Portrait src={i.photo} name={i.player} size={36} /><span className="min-w-0"><span className="block truncate text-sm font-semibold">{i.player}</span><span className="text-xs text-muted">{i.reason}{i.date ? <> · <LocalTime iso={i.date} mode="date" /></> : null}</span></span></li>)}</ul>
              </div>
            )}
          </div>
          <div className="grid content-start gap-6">
            <ProResources target={{ kind: "team", name: t.name, website: t.website }} />
            {standings && <div className="card overflow-hidden"><div className="px-4 pt-4"><SectionHead title={compName(standings.competition.code, standings.competition.name)} href={`/competition/${standings.competition.code}`} cta="Classement" /></div><StandingsTable rows={standings.total.slice(Math.max(0, (row?.position ?? 1) - 4), Math.max(0, (row?.position ?? 1) - 4) + 7)} highlight={[id]} compact /></div>}
            <div className="card p-4">
              <SectionHead title="Effectif" href="?tab=effectif" />
              <div className="flex flex-wrap gap-2">{t.squad.slice(0, 12).map((p) => <Link key={p.id} href={`/player/${p.id}`} title={p.name}><Portrait src={p.photo} name={p.name} size={44} /></Link>)}</div>
            </div>
          </div>
        </div>
      )}

      {tab === "effectif" && (t.squad.length ? <SquadGrid squad={t.squad} /> : <Notice title="Effectif non publié par la source pour ce club." />)}

      {tab === "calendrier" && <div className="card overflow-hidden"><div className="divide-y divide-line">{upcoming.map((m) => <div key={m.id} className="flex items-center"><span className="hidden w-40 shrink-0 pl-4 text-xs capitalize text-muted sm:block"><LocalTime iso={m.utcDate} mode="day" /></span><div className="flex-1"><MatchRow m={m} highlight={id} /></div></div>)}</div>{!upcoming.length && <p className="p-6 text-sm text-muted">Aucun match programmé.</p>}</div>}

      {tab === "resultats" && <div className="card overflow-hidden"><div className="divide-y divide-line">{[...finished].reverse().map((m) => <div key={m.id} className="flex items-center"><span className="hidden w-40 shrink-0 pl-4 text-xs text-muted sm:block">{compName(m.competition.code)} · <LocalTime iso={m.utcDate} mode="date" /></span><div className="flex-1"><MatchRow m={m} highlight={id} /></div></div>)}</div>{!finished.length && <p className="p-6 text-sm text-muted">Aucun résultat.</p>}</div>}

      {tab === "stats" && (
        <div className="grid gap-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            <Stat label="Matchs" value={st.p} /><Stat label="Victoires" value={st.w} /><Stat label="Nuls" value={st.d} /><Stat label="Défaites" value={st.l} />
            <Stat label="Buts marqués" value={st.gf} sub={st.p ? `${(st.gf / st.p).toFixed(2)} / match` : undefined} /><Stat label="Buts encaissés" value={st.ga} sub={st.p ? `${(st.ga / st.p).toFixed(2)} / match` : undefined} />
            <Stat label="Clean sheets" value={st.cs} /><Stat label="Points / match" value={st.p ? ((st.w * 3 + st.d) / st.p).toFixed(2) : "—"} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="card p-4"><SectionHead title="Domicile / extérieur" /><div className="grid grid-cols-2 gap-3"><Stat label="Domicile" value={st.home.p ? (st.home.pts / st.home.p).toFixed(2) : "—"} sub={`pts/match · ${st.home.p} m.`} /><Stat label="Extérieur" value={st.away.p ? (st.away.pts / st.away.p).toFixed(2) : "—"} sub={`pts/match · ${st.away.p} m.`} /></div></div>
            <div className="card p-4"><SectionHead title="Par compétition" /><table className="w-full text-sm tabular"><tbody>{[...st.byComp.entries()].map(([c, v]) => <tr key={c} className="border-t border-line/60 first:border-0"><td className="py-2 font-medium">{compName(c)}</td><td className="text-right text-muted">{v.p} m. · {v.w} V · {v.d} N · {v.l} D</td></tr>)}</tbody></table></div>
          </div>
          <p className="text-[11px] text-muted">Calculé par ThinkSide à partir des résultats officiels de la saison (football-data.org). Possession, tirs et xG par équipe s&apos;ajoutent avec API-Football.</p>
        </div>
      )}

      {tab === "transferts" && (transfers.length ? (
        <div className="card overflow-hidden"><table className="w-full text-sm"><thead className="text-[11px] uppercase text-muted"><tr className="border-b border-line"><th className="py-2 pl-4 text-left font-semibold">Joueur</th><th className="text-left font-semibold">Mouvement</th><th className="text-left font-semibold">Type</th><th className="pr-4 text-right font-semibold">Date</th></tr></thead>
          <tbody>{transfers.map((x, i) => { const inc = x.to.id === id; return (
            <tr key={i} className="border-b border-line/60 last:border-0"><td className="py-2.5 pl-4 font-semibold">{x.player}</td><td><span className="flex items-center gap-1.5"><span className={`chip ${inc ? "!bg-brand/20 !text-brand-deep" : "!bg-rose-100 !text-rose-700"}`}>{inc ? "Arrivée" : "Départ"}</span><Crest src={(inc ? x.from : x.to).crest} name={(inc ? x.from : x.to).name} size={18} />{(inc ? x.from : x.to).name}</span></td><td className="text-muted">{x.type}</td><td className="pr-4 text-right text-muted tabular"><LocalTime iso={x.date} mode="date" /></td></tr>); })}</tbody></table>
          <p className="px-4 py-3 text-[11px] text-muted">Transferts officialisés · Source : API-Football. Les rumeurs ne sont pas mélangées aux transferts confirmés.</p></div>
      ) : <Notice title="Transferts non disponibles avec la source actuelle">L&apos;historique des transferts confirmés s&apos;active avec API-Football (voir README). ThinkSide n&apos;affiche pas de rumeurs non sourcées.</Notice>)}

      {tab === "thinkai" && <ThinkAIPanel big context={`Page du club ${t.name} (id ${t.id}).`} suggestions={[`Comment se porte ${t.shortName} en ce moment ?`, `Quelles sont les forces et faiblesses de ${t.shortName} ?`, `Qui sont les joueurs clés de ${t.shortName} ?`]} />}

      <UpdatedAt iso={t.source.fetchedAt} provider={t.source.provider} />
    </div>
  );
}
