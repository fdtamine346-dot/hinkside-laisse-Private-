import {RecordPick} from "@/components/History";
import {preview} from "@/lib/history";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { MapPin, Flag, Clock, ArrowLeftRight, Monitor, PlayCircle } from "lucide-react";
import { compName, getForecast, getMatchFull, getMatchLineups, getPrediction, isFinished } from "@/lib/data";
import { ForecastCard } from "@/components/ForecastCard";
import { likelyScore } from "@/lib/predict/engine";
import * as fd from "@/lib/providers/football-data";
import { Notice, SectionHead, StatusBadge, MatchRow } from "@/components/football";
import { Crest, Portrait } from "@/components/media";
import { LocalTime, UpdatedAt } from "@/components/LocalTime";
import { PitchLineup } from "@/components/Pitch";
import { PredictionCard } from "@/components/PredictionCard";
import { ThinkAIPanel } from "@/components/ThinkAIPanel";
import type { MatchEvent } from "@/lib/types";
import { findHighlight, youtubeSearchUrl } from "@/lib/providers/youtube";
import { ProResources } from "@/components/ProResources";

export const revalidate = 30;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const r = await getMatchFull(Number((await params).id));
  return { title: r.ok ? `${r.data.match.home.shortName} – ${r.data.match.away.shortName}` : "Match" };
}

const EV: Record<MatchEvent["type"], { icon: React.ReactNode; label: string }> = {
  GOAL: { icon: "⚽", label: "But" }, PENALTY: { icon: "⚽", label: "But sur penalty" }, OWN_GOAL: { icon: "⚽", label: "But contre son camp" },
  MISSED_PENALTY: { icon: "✕", label: "Penalty manqué" },
  YELLOW: { icon: <span className="inline-block h-3.5 w-2.5 rounded-sm bg-yellow-400" />, label: "Carton jaune" },
  RED: { icon: <span className="inline-block h-3.5 w-2.5 rounded-sm bg-rose-600" />, label: "Carton rouge" },
  SUB: { icon: <ArrowLeftRight size={14} className="text-accent" />, label: "Remplacement" },
  VAR: { icon: <Monitor size={14} />, label: "VAR" },
};

export default async function MatchPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const r = await getMatchFull(id);
  if (!r.ok) {
    if (r.reason === "not_found") notFound();
    return <Notice title="Match indisponible" tone="warn">{r.message}</Notice>;
  }
  const { match: m, injuries, stats, enrichedBy } = r.data;
  const [prediction, h2h, highlight] = await Promise.all([
    isFinished(m) ? null : getPrediction(m), fd.getHeadToHead(id),
    isFinished(m) ? findHighlight(m.home.shortName, m.away.shortName, m.utcDate) : null,
  ]);
  const played = m.score.home !== null;
  const lineupOf = (teamId: number) => m.lineups.find((l) => l.teamId === teamId);
  const hasLineups = m.lineups.length > 0;
  const forecast = !isFinished(m) ? await getForecast(m, injuries) : null;
  // Pas encore de compositions officielles : compositions probables ThinkSide (estimation signalée).
  const probable = !hasLineups && !isFinished(m) ? await getMatchLineups(m, injuries) : null;

  return (
    <div className="grid gap-6">
      {/* En-tête du match */}
      <section className="overflow-hidden rounded-[28px] border border-line bg-surface">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line px-5 py-3 text-xs text-muted">
          <Link href={`/competition/${m.competition.code}`} className="flex items-center gap-1.5 font-semibold text-ink"><Crest src={m.competition.emblem} name={m.competition.name} size={18} />{compName(m.competition.code, m.competition.name)}{m.matchday ? ` · Journée ${m.matchday}` : ""}</Link>
          <span className="flex items-center gap-1"><Clock size={13} /><LocalTime iso={m.utcDate} mode="datetime" /></span>
          {m.venue && <span className="flex items-center gap-1"><MapPin size={13} />{m.venue}</span>}
          {m.referee && <span className="flex items-center gap-1"><Flag size={13} />Arbitre : {m.referee}</span>}
        </div>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 px-5 py-8 sm:py-10">
          {(["home", "away"] as const).map((side, i) => (
            <Link key={side} href={`/club/${m[side].id}`} className={`flex flex-col items-center gap-3 text-center ${i ? "order-3" : ""}`}>
              <Crest src={m[side].crest} name={m[side].name} size={88} />
              <span className="font-display text-lg font-bold sm:text-2xl">{m[side].shortName}</span>
            </Link>
          ))}
          <div className="order-2 flex flex-col items-center gap-2">
            {played ? <div className="font-display text-5xl font-bold tabular sm:text-6xl">{m.score.home}<span className="mx-2 text-muted">–</span>{m.score.away}</div>
              : <div className="font-display text-4xl font-bold tabular"><LocalTime iso={m.utcDate} /></div>}
            <StatusBadge m={m} />
            {m.score.halfHome != null && played && <span className="text-xs text-muted tabular">Mi-temps {m.score.halfHome}–{m.score.halfAway}</span>}
            {m.score.duration === "PENALTY_SHOOTOUT" && <span className="text-xs font-semibold tabular">Tirs au but {m.score.penHome}–{m.score.penAway}</span>}
          </div>
        </div>
        <nav className="no-scrollbar flex gap-1 overflow-x-auto border-t border-line px-3 py-2 text-sm font-medium">
          {[["evenements", "Événements"], ["compositions", "Compositions"], ...(stats.length ? [["stats", "Statistiques"]] : []), ["absences", "Absences"], ["prediction", "ThinkPredict"], ["h2h", "Confrontations"], ["thinkai", "ThinkAI"]].map(([a, l]) => (
            <a key={a} href={`#${a}`} className="whitespace-nowrap rounded-full px-3 py-1.5 hover:bg-surface-2">{l}</a>
          ))}
        </nav>
      </section>

      {forecast?.ok&&<RecordPick pick={preview(m,forecast.data)}/>}
      {forecast?.ok && <ForecastCard f={forecast.data} home={m.home} away={m.away} />}

      {isFinished(m) && (highlight ? (
        <section className="card overflow-hidden">
          <div className="flex items-center gap-2 px-5 py-3"><PlayCircle size={18} className="text-rose-600" /><span className="section-title">Résumé du match</span>
            <span className="ml-auto truncate text-xs text-muted">{highlight.channel}</span></div>
          <div className="aspect-video w-full bg-black">
            <iframe className="h-full w-full" src={`https://www.youtube-nocookie.com/embed/${highlight.videoId}`} title={highlight.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen loading="lazy" />
          </div>
        </section>
      ) : (
        <a href={youtubeSearchUrl(`${m.home.shortName} ${m.away.shortName} résumé ${m.utcDate.slice(0, 10)}`)} target="_blank" rel="noopener noreferrer"
          className="card flex items-center gap-4 p-4 transition hover:border-rose-400">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-rose-600 text-white"><PlayCircle size={26} /></span>
          <span className="flex-1"><span className="block font-semibold">Voir le résumé du match sur YouTube</span><span className="text-sm text-muted">Les vidéos du match s&apos;ouvrent directement sur YouTube.</span></span>
        </a>
      ))}

      <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <div className="grid content-start gap-6">
          <section id="evenements" className="card p-5">
            <SectionHead title="Événements" />
            {m.events.length ? (
              <ol className="grid gap-1">
                {m.events.map((e, i) => {
                  const home = e.teamId === m.home.id;
                  return (
                    <li key={i} className={`flex items-center gap-3 rounded-xl px-2 py-2 text-sm ${home ? "" : "flex-row-reverse text-right"}`}>
                      <span className="w-10 shrink-0 text-center font-bold tabular text-muted">{e.minute}{e.extra ? `+${e.extra}` : ""}&apos;</span>
                      <span className="grid w-5 place-items-center">{EV[e.type].icon}</span>
                      <span className="min-w-0"><span className="font-semibold">{e.player ?? EV[e.type].label}</span>
                        {e.related && <span className="block text-xs text-muted">{e.type === "SUB" ? `remplace ${e.related}` : `passe de ${e.related}`}</span>}
                        {e.type !== "GOAL" && e.type !== "SUB" && <span className="block text-xs text-muted">{EV[e.type].label}{e.detail && e.type === "VAR" ? ` · ${e.detail}` : ""}</span>}
                      </span>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="text-sm text-muted">{played ? "Le détail des événements (buteurs, cartons, remplacements) n'est pas fourni par la source actuelle pour ce match." : "Les événements apparaîtront ici dès le coup d'envoi."}</p>
            )}
          </section>

          <section id="compositions">
            <SectionHead title="Compositions" />
            {hasLineups ? (
              <div className="grid gap-4 md:grid-cols-2">
                {[m.home, m.away].map((t) => { const l = lineupOf(t.id); return l ? <PitchLineup key={t.id} lineup={l} team={t} /> : null; })}
              </div>
            ) : probable && (probable.home || probable.away) ? (
              <div className="grid gap-4">
                <Notice title="Compositions probables (estimation ThinkSide)">
                  Les compositions officielles sont publiées environ une heure avant le coup d&apos;envoi et remplaceront automatiquement celles-ci.
                  Estimation à partir de l&apos;effectif actuel, des numéros et des buteurs de la saison{injuries.length ? ", absences connues exclues" : ""}.
                </Notice>
                {prediction?.ok && (
                  <div className="card flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
                    <span className="font-semibold">Prédiction avec ces compositions</span>
                    <span className="tabular">{m.home.shortName} <b>{Math.round(prediction.data.pHome * 100)} %</b> · Nul <b>{Math.round(prediction.data.pDraw * 100)} %</b> · {m.away.shortName} <b>{Math.round(prediction.data.pAway * 100)} %</b></span>
                    <span className="text-muted">Score pronostiqué : <b className="text-ink">{likelyScore(prediction.data.lambdaHome, prediction.data.lambdaAway).home}–{likelyScore(prediction.data.lambdaHome, prediction.data.lambdaAway).away}</b></span>
                  </div>
                )}
                <div className="grid gap-4 md:grid-cols-2">
                  {probable.home && <PitchLineup lineup={probable.home} team={m.home} />}
                  {probable.away && <PitchLineup lineup={probable.away} team={m.away} />}
                </div>
              </div>
            ) : (
              <Notice title="Compositions non disponibles">
                La source actuelle ne fournit ni les compositions de ce match ni un effectif suffisant pour les estimer.
              </Notice>
            )}
          </section>

          {stats.length > 0 && (
            <section id="stats" className="card p-5">
              <SectionHead title="Statistiques du match" />
              <div className="grid gap-3">
                {stats.map((s) => {
                  const h = parseFloat(String(s.home ?? 0)), a = parseFloat(String(s.away ?? 0)); const t = h + a || 1;
                  return (
                    <div key={s.label}>
                      <div className="flex justify-between text-sm"><span className="font-semibold tabular">{s.home ?? 0}</span><span className="text-muted">{s.label}</span><span className="font-semibold tabular">{s.away ?? 0}</span></div>
                      <div className="mt-1 flex h-1.5 gap-1"><div className="flex flex-1 justify-end rounded-full bg-surface-2"><div className="rounded-full bg-accent" style={{ width: `${(h / t) * 100}%` }} /></div><div className="flex-1 rounded-full bg-surface-2"><div className="h-full rounded-full bg-night dark:bg-white" style={{ width: `${(a / t) * 100}%` }} /></div></div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <section id="absences" className="card p-5">
            <SectionHead title="Absences" />
            {injuries.length ? (
              <ul className="grid gap-2 sm:grid-cols-2">
                {injuries.map((i) => (
                  <li key={i.player} className="flex items-center gap-3 rounded-xl bg-surface-2 p-2.5">
                    <Portrait src={i.photo} name={i.player} size={38} />
                    <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{i.player}</span><span className="text-xs text-muted">{i.reason}</span></span>
                    <Crest src={i.team.crest} name={i.team.name} size={18} />
                    <span className={`chip ${i.type === "Missing Fixture" ? "!bg-rose-100 !text-rose-700" : "!bg-amber-100 !text-amber-800"}`}>{i.type === "Missing Fixture" ? "Absent" : "Incertain"}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-muted">Aucune absence communiquée par les sources disponibles{enrichedBy.length ? "" : " (les absences s'activent avec API-Football)"}.</p>}
          </section>
        </div>

        <div className="grid content-start gap-6">
          <section id="prediction">
            {prediction?.ok ? <PredictionCard p={prediction.data} home={m.home} away={m.away} />
              : prediction ? <Notice title="ThinkPredict indisponible pour ce match">{prediction.message}</Notice>
              : <Notice title="Match terminé">Les prédictions sont figées avant le coup d&apos;envoi. L&apos;historique de précision (ThinkHistory) arrive avec la base de données.</Notice>}
          </section>

          <section id="h2h" className="card overflow-hidden">
            <div className="px-4 pt-4"><SectionHead title="Confrontations précédentes" /></div>
            {h2h.ok && h2h.data.length ? <div className="divide-y divide-line">{h2h.data.filter((x) => x.id !== m.id).slice(0, 6).map((x) => <MatchRow key={x.id} m={x} />)}</div>
              : <p className="p-4 text-sm text-muted">{h2h.ok ? "Aucune confrontation récente." : h2h.message}</p>}
          </section>

          <div id="conseils" />
          <ProResources target={{ kind: "match", home: m.home.shortName, away: m.away.shortName, date: m.utcDate.slice(0, 10), finished: isFinished(m) }} />

          <section id="thinkai">
            <ThinkAIPanel
              context={`Page du match id ${m.id} : ${m.home.name} (id ${m.home.id}) – ${m.away.name} (id ${m.away.id}), ${m.competition.name}, ${m.utcDate}, statut ${m.status}.`}
              suggestions={played
                ? [`Qu'est-ce qui a fait la différence dans ce match ?`, `Que change ce résultat au classement ?`]
                : [`Quel duel pourrait décider de ce match ?`, `Pourquoi ThinkPredict voit-il ${m.home.shortName} à ce niveau ?`, `Comment arrivent les deux équipes en forme ?`]}
            />
          </section>
          <UpdatedAt iso={m.source.fetchedAt} provider={[m.source.provider, ...(enrichedBy.length ? ["API-Football"] : [])].join(" + ")} />
        </div>
      </div>
    </div>
  );
}
