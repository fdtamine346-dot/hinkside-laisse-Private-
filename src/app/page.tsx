import { cookies,headers } from "next/headers";
import { zone,localDay } from "@/lib/locale";
import { PlayerBackdrop } from "@/components/PlayerBackdrop";
import Link from "next/link";
import { Trophy, Radio, CalendarDays } from "lucide-react";
import * as fd from "@/lib/providers/football-data";
import { COMPETITION_META, LEAGUE_COMPETITIONS, dataStatus, getMatchesForDay, getPrediction, isFinished, isLive, sortByCompetition, compName } from "@/lib/data";
import { MatchCard, MatchRow, Notice, SectionHead, StandingsTable, StatusBadge } from "@/components/football";
import { Crest, Portrait } from "@/components/media";
import { LocalTime } from "@/components/LocalTime";
import { PredictionCard } from "@/components/PredictionCard";
import { ThinkAIPanel } from "@/components/ThinkAIPanel";
import { MySideHome } from "@/components/MySideHome";
import { SetupNotice } from "@/components/SetupNotice";
import type { Match } from "@/lib/types";

// Rendu à chaque visite ; les données restent mises en cache 30 s à 24 h selon leur type.
export const dynamic = "force-dynamic";

function pickFeatured(ms: Match[]) {
  const now = Date.now();
  const live = sortByCompetition(ms.filter(isLive));
  if (live[0]) return live[0];
  const upcoming = sortByCompetition(ms.filter((m) => !isFinished(m) && new Date(m.utcDate).getTime() > now - 3 * 3600_000));
  const soon = upcoming.filter((m) => new Date(m.utcDate).getTime() - now < 36 * 3600_000);
  return soon[0] ?? upcoming[0] ?? sortByCompetition(ms.filter(isFinished)).at(-1);
}

export default async function Home({searchParams}:{searchParams:Promise<{league?:string}>}) {
  const status = dataStatus();
  if (!status.footballData) return <SetupNotice />;

  const jar=await cookies();
  const id=(await headers()).get("x-think-user")==="1"?Number(jar.get("ts-club")?.value):0;
  const fav=Number.isSafeInteger(id)&&id>0?id:0;
  const matchesJob=getMatchesForDay(0);
  const team=fav?await fd.getTeam(fav):null;
  const recent=team?.ok?team.data.competitions.find(c=>LEAGUE_COMPETITIONS.has(c.code))?.code:undefined;
  const calendar=fav&&!recent?await matchesJob:null;
  const primary=recent??(calendar?.ok?calendar.data.find(m=>[m.home.id,m.away.id].includes(fav)&&LEAGUE_COMPETITIONS.has(m.competition.code))?.competition.code:undefined);
  const chosen=(await searchParams).league;
  const league=chosen&&LEAGUE_COMPETITIONS.has(chosen)?chosen:primary||"PL";
  const codes=[...new Set([primary||"PL","FL1","PL","PD","SA","BL1","PPL","DED","BSA","ELC"])];
  const [mr,table,scorers]=await Promise.all([matchesJob,fd.getStandings(league),fd.getAllScorers(league)]);
  const matches = mr.ok ? mr.data : [];
  const tz=zone((await cookies()).get("ts-zone")?.value);
  const today = localDay(new Date(),tz);
  const todays = sortByCompetition(matches.filter((m) => localDay(new Date(m.utcDate),tz) === today));
  const live = matches.filter(isLive);
  const results = matches.filter(isFinished).sort((a, b) => b.utcDate.localeCompare(a.utcDate)).slice(0, 8);
  const favoriteGames=matches.filter(m=>[m.home.id,m.away.id].includes(fav));
  const featured = pickFeatured(favoriteGames.filter(m=>!isFinished(m))) ?? pickFeatured(matches);
  const prediction = featured && !isFinished(featured) ? await getPrediction(featured) : null;
  const bigUpcoming = sortByCompetition(matches.filter((m) => !isFinished(m) && !isLive(m) && m.id !== featured?.id))
    .filter((m) => ["CL", "PL", "PD", "SA", "BL1", "FL1"].includes(m.competition.code)).slice(0, 8);
  const popularClubs=table.ok?table.data.total.slice(0,6):[];
  const leaguePanel=(
      <section id="championnats" className="grid min-w-0 gap-4">
        <div className="flex flex-wrap gap-2">{codes.map(c=><Link key={c} className={`chip ${c===league?"!bg-brand !text-night":""}`} href={`/?league=${c}#championnats`}>{compName(c)}</Link>)}</div>
        <div className="grid items-start gap-5 lg:grid-cols-[1.3fr_1fr]">
        <div className="card overflow-hidden">
          <div className="px-4 pt-4"><SectionHead title={compName(league)} href={"/competition/"+league} cta="Classement" /></div>
          {table.ok&&table.data.total.length?<StandingsTable rows={table.data.total} highlight={[fav]} />:<p className="p-4 text-sm">{table.ok?"Classement indisponible":table.message}</p>}
        </div>
        <div className="card p-4">
          <SectionHead title="Meilleurs buteurs" kicker={compName(league)} href={"/competition/"+league} cta="Tout voir" />
          <div className="grid gap-5">
            {[{r:scorers,code:league}].map(({ r, code }) => (
              <div key={code}>
                <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted"><Trophy size={12} />{compName(code)}</div>
                {r.ok ? r.data.slice(0, 12).map((s, i) => (
                  <Link key={s.player.id} href={`/player/${s.player.id}`} className="flex items-center gap-3 rounded-xl px-1 py-1.5 hover:bg-surface-2">
                    <span className="w-4 text-sm font-bold text-muted tabular">{i + 1}</span>
                    <Portrait name={s.player.name} size={34} />
                    <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{s.player.name}</span><span className="flex items-center gap-1 text-xs text-muted"><Crest src={s.team.crest} name={s.team.name} size={13} />{s.team.shortName}</span></span>
                    <span className="text-right tabular"><span className="font-display text-lg font-bold">{s.goals}</span>{s.assists != null && <span className="block text-[11px] text-muted">{s.assists} p.d.</span>}</span>
                  </Link>
                )) : <div className="text-sm text-muted">{r.message}</div>}
              </div>
            ))}
          </div>
        </div>
        </div>
      </section>

  );
  const major=Object.entries({524:"PSG",516:"Marseille",57:"Arsenal",64:"Liverpool",65:"Man City",66:"Man United",61:"Chelsea",86:"Real Madrid",81:"Barcelone",78:"Atlético",5:"Bayern",4:"Dortmund",108:"Inter",109:"Juventus",113:"Milan"}).sort(([a],[b])=>Number(b=== "524")-Number(a==="524"));
  const known=new Map(matches.flatMap(m=>[m.home,m.away]).map(t=>[t.id,t]));

  return (
    <div className="grid gap-10">
      <PlayerBackdrop />
      {fav?<MySideHome />:<section className="grid gap-3">
        <div className="flex flex-wrap gap-2">{["CL",...codes.slice(0,5)].map(c=><Link key={c} className="chip" href={"/competition/"+c}><Crest size={20} name={compName(c)} src={`https://crests.football-data.org/${c}.png`}/>{compName(c)}</Link>)}</div>
        <div className="flex gap-3 overflow-x-auto pb-2">{major.map(([id,name])=>known.get(+id)??{id:+id,name,shortName:name,crest:"https://crests.football-data.org/"+id+".png"}).map(t=><Link key={t.id} href={"/club/"+t.id} className="grid shrink-0 justify-items-center gap-1 text-xs font-semibold"><Crest src={t.crest} name={t.name} size={36}/>{t.shortName}</Link>)}</div>
      </section>}
      <Link href="/plus" className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-night px-5 py-3 text-sm text-white"><strong className="text-brand">ThinkSide Plus · 9,99 € / mois</strong><span>Découvrir le programme des abonnés →</span></Link>
      {!mr.ok && <Notice title="Données de match momentanément indisponibles" tone="warn">{mr.message}</Notice>}

      {!!fav&&leaguePanel}
      {/* ---------- Bandeau principal ---------- */}
      <section className="relative mx-auto grid w-full gap-4 md:w-[90%] md:grid-cols-[1.6fr_1fr]">
        {featured ? (
          <Link href={`/match/${featured.id}`} className="group relative overflow-hidden rounded-[28px] bg-night p-6 text-white sm:p-8">
            <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-brand/25 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-32 left-10 h-72 w-72 rounded-full bg-brand-deep/40 blur-3xl" />
            <div className="relative flex items-center gap-2 text-xs font-semibold uppercase tracking-[.14em] text-brand">
              <Crest src={featured.competition.emblem} name={featured.competition.name} size={18} className="rounded bg-white p-0.5" />
              {compName(featured.competition.code, featured.competition.name)}{featured.matchday ? ` · J${featured.matchday}` : ""}
              <span className="ml-auto normal-case tracking-normal"><StatusBadge m={featured} /></span>
            </div>
            <div className="relative mt-8 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
              {(["home", "away"] as const).map((side, i) => (
                <div key={side} className={`flex flex-col items-center gap-3 text-center ${i === 1 ? "order-3" : ""}`}>
                  <span className="grid h-24 w-24 place-items-center rounded-3xl bg-white/95 p-3 sm:h-32 sm:w-32"><Crest src={featured[side].crest} name={featured[side].name} size={88} /></span>
                  <span className="font-display text-lg font-bold sm:text-2xl">{featured[side].shortName}</span>
                </div>
              ))}
              <div className="order-2 text-center">
                {featured.score.home !== null ? (
                  <div className="font-display text-5xl font-bold tabular sm:text-6xl">{featured.score.home}<span className="mx-2 text-white/40">–</span>{featured.score.away}</div>
                ) : (
                  <div><div className="font-display text-4xl font-bold tabular"><LocalTime iso={featured.utcDate} /></div><div className="mt-1 text-sm capitalize text-white/60"><LocalTime iso={featured.utcDate} mode="day" /></div></div>
                )}
              </div>
            </div>
            {prediction?.ok && (
              <div className="relative mt-8">
                <div className="mb-1.5 flex justify-between text-xs text-white/70"><span>ThinkPredict</span><span>{Math.round(prediction.data.pHome * 100)} % · {Math.round(prediction.data.pDraw * 100)} % · {Math.round(prediction.data.pAway * 100)} %</span></div>
                <div className="flex h-2 overflow-hidden rounded-full bg-white/10">
                  <div className="bg-brand" style={{ width: `${prediction.data.pHome * 100}%` }} /><div className="bg-white/40" style={{ width: `${prediction.data.pDraw * 100}%` }} /><div className="bg-white" style={{ width: `${prediction.data.pAway * 100}%` }} />
                </div>
              </div>
            )}
            <div className="relative mt-6 text-sm font-semibold text-brand group-hover:underline">Ouvrir le centre de match →</div>
          </Link>
        ) : (
          <div className="card grid place-items-center p-10 text-center text-muted">Aucun match programmé dans les compétitions couvertes ces prochains jours.</div>
        )}

        <div className="card flex flex-col overflow-hidden">
          <div className="flex items-center gap-2 border-b border-line px-4 py-3">
            {live.length ? <><span className="live-dot" /><span className="font-semibold">{live.length} match{live.length > 1 ? "s" : ""} en direct</span></>
              : <><CalendarDays size={16} className="text-accent" /><span className="font-semibold">Aujourd&apos;hui</span></>}
            <Link href="/live" className="ml-auto text-sm font-semibold text-accent">ThinkLive</Link>
          </div>
          <div className="flex-1 divide-y divide-line overflow-y-auto">
            {(live.length ? live : todays).slice(0, 8).map((m) => <MatchRow key={m.id} m={m} />)}
            {!live.length && !todays.length && <div className="p-6 text-sm text-muted">Pas de match aujourd&apos;hui dans les compétitions couvertes. Consultez le calendrier dans ThinkLive.</div>}
          </div>
        </div>
      </section>

      {!fav&&<>{leaguePanel}<MySideHome /></>}

      {bigUpcoming.length > 0 && (
        <section>
          <SectionHead kicker="À ne pas manquer" title="Prochains grands matchs" href="/live" cta="Calendrier" />
          <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-2">{bigUpcoming.map((m) => <MatchCard key={m.id} m={m} label={compName(m.competition.code)} />)}</div>
        </section>
      )}

        <div className="card overflow-hidden">
          <div className="px-4 pt-4"><SectionHead title="Derniers résultats" href="/live?day=-1" /></div>
          <div className="divide-y divide-line">{results.map((m) => <MatchRow key={m.id} m={m} />)}</div>
          {!results.length && <div className="p-4 text-sm text-muted">Aucun résultat récent.</div>}
        </div>
      <section className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        {prediction?.ok && featured ? <PredictionCard p={prediction.data} home={featured.home} away={featured.away} compact /> : null}
        <ThinkAIPanel
          context={featured ? `Accueil. Match à la une : ${featured.home.name} – ${featured.away.name} (id ${featured.id}), ${featured.competition.name}.` : "Accueil"}
          suggestions={[
            featured ? `Quelles sont les clés de ${featured.home.shortName} – ${featured.away.shortName} ?` : "Quels sont les matchs importants cette semaine ?",
            `Quelle équipe de ${compName(league)} est la plus en forme ?`,
            "Pourquoi les probabilités d'un match changent-elles ?",
          ]}
        />
      </section>

      <section>
        <SectionHead kicker="Couverture" title="Compétitions" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {Object.entries(COMPETITION_META).filter(([c]) => !["EC", "WC"].includes(c)).slice(0, 12).map(([code, m]) => (
            <Link key={code} href={`/competition/${code}`} className="card flex items-center gap-3 p-3.5 transition hover:border-accent">
              <Crest src={`https://crests.football-data.org/${code}.png`} name={m.name} size={30} />
              <span className="min-w-0"><span className="block truncate text-sm font-semibold">{m.name}</span><span className="text-xs text-muted">{m.country}</span></span>
            </Link>
          ))}
        </div>
      </section>

      {popularClubs.length > 0 && (
        <section>
          <SectionHead kicker="Clubs" title="En haut des classements" />
          <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4">
            {popularClubs.map((r) => (
              <Link key={r.team.id} href={`/club/${r.team.id}`} className="card flex w-36 shrink-0 flex-col items-center gap-2 p-4 text-center transition hover:-translate-y-0.5">
                <Crest src={r.team.crest} name={r.team.name} size={52} />
                <span className="line-clamp-1 text-sm font-semibold">{r.team.shortName}</span>
                <span className="text-xs text-muted tabular">{r.position}ᵉ · {r.points} pts</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <p className="flex items-center gap-1.5 text-[11px] text-muted"><Radio size={12} />Données : football-data.org{status.apiFootball ? " et API-Football" : ""}. Scores rafraîchis toutes les 30 à 60 secondes. Heures affichées dans votre fuseau horaire.</p>
    </div>
  );
}
