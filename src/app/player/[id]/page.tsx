import { cookies } from "next/headers";
import { language, zone } from "@/lib/locale";
import { metricsFor, rating } from "@/lib/performance";
import { Suspense } from "react";
import { AvailabilityPress, PlayerPress } from "@/components/PlayerPress";
import { recentForm, seasonTotals, seasonWindow } from "@/lib/player-season";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Cake, Flag, Ruler, Shirt, FileSignature, Building2, Goal, Handshake, Timer, ShieldAlert, HeartPulse, Info, ChevronDown } from "lucide-react";
import * as fd from "@/lib/providers/football-data";
import * as af from "@/lib/providers/api-football";
import { LEAGUE_COMPETITIONS, compName, isFinished } from "@/lib/data";
import { MatchRow, Notice, SectionHead } from "@/components/football";
import { Crest, Portrait } from "@/components/media";
import { LocalTime, UpdatedAt } from "@/components/LocalTime";
import { FollowPlayer } from "@/components/FollowPlayer";
import { ThinkAIPanel } from "@/components/ThinkAIPanel";
import { ProResources } from "@/components/ProResources";
import { age, posFr } from "@/lib/text";

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const r = await fd.getPerson(Number((await params).id));
  return { title: r.ok ? r.data.name : "Joueur" };
}

function Line({ icon, label, value }: { icon: React.ReactNode; label: string; value?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 border-b border-line/60 py-2.5 text-sm last:border-0">
      <span className="text-muted">{icon}</span><span className="text-muted">{label}</span>
      <span className="ml-auto text-right font-semibold">{value ?? <span className="font-normal text-muted">Non communiqué</span>}</span>
    </div>
  );
}

function Block({ title, icon, children, open }: { title: string; icon: React.ReactNode; children: React.ReactNode; open?: boolean }) {
  return (
    <details open={open} className="card group overflow-hidden">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3.5 font-semibold">{icon}{title}<ChevronDown size={16} className="ml-auto text-muted transition group-open:rotate-180" /></summary>
      <div className="px-4 pb-3">{children}</div>
    </details>
  );
}

export default async function PlayerPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const r = await fd.getPerson(id);
  if (!r.ok) { if (r.reason === "not_found") notFound(); return <Notice title="Joueur indisponible" tone="warn">{r.message}</Notice>; }
  const p = r.data;
  const team = p.currentTeam;

  const [teamInfo, pm, photos] = await Promise.all([
    team ? fd.getTeam(team.id) : null,
    fd.getPersonMatches(id, 10),
    team && af.apiFootballEnabled() ? af.getSquadPhotos(team.name) : new Map<string,{photo:string;apiId:number}>(),
  ]);
  const league = teamInfo?.ok ? teamInfo.data.competitions.find(c => LEAGUE_COMPETITIONS.has(c.code)) : undefined;
  const window = seasonWindow(league?.code);
  const [scorers, season, details] = await Promise.all([
    league ? fd.getAllScorers(league.code) : null,
    fd.getPersonMatches(id, 100, { ...window, code: league?.code }),
    af.playerDetails(p, photos, window.year, window.from, league?.code),
  ]);
  const ranking = scorers?.ok ? scorers.data.find(s => s.player.id === id) : undefined;
  const totals = seasonTotals(season.ok ? season.data.aggregations : null, details.rows, ranking);
  // Classement complet des buteurs : un joueur absent de la liste n'a marqué aucun but dans ce championnat.
  const noGoal = totals.goals === undefined && !ranking && scorers?.ok && scorers.complete && scorers.data.length > 0;
  const stats = noGoal ? { ...totals, goals: 0, sources: [...totals.sources, "football-data.org · classement complet des buteurs"] } : totals;
  const seasonLine = league && stats.sources.length ? stats : undefined;
  const photo = af.matchPhoto(photos, p.name);
  const recent = pm.ok ? pm.data.matches.filter(isFinished).sort((a,b) => Date.parse(b.utcDate) - Date.parse(a.utcDate)) : [];
  const form = pm.ok ? recentForm(pm.data.aggregations, pm.data.matches.map(m => m.status)) : [];
  const jar=await cookies();
  const dateLabel = (iso: string) => new Date(iso).toLocaleDateString(language(jar.get("ts-lang")?.value), {day:"numeric",month:"short",year:"numeric",timeZone:iso.length===10?"UTC":zone(jar.get("ts-zone")?.value)});
  const scope = league ? compName(league.code) : "Toutes compétitions suivies";
  const metrics = [
    ["Matchs joués", stats.played, Goal], ["Titularisations", stats.starts, Shirt],
    ["Minutes jouées", stats.minutes, Timer], ["Buts", stats.goals, Goal],
    ["Passes décisives", stats.assists, Handshake], ["Cartons jaunes", stats.yellow, ShieldAlert],
    ["Seconds jaunes", stats.second, ShieldAlert], ["Cartons rouges directs", stats.red, ShieldAlert],
  ] as const;

  return (
    <div className="grid gap-6">
      <header className="relative overflow-hidden rounded-[28px] border border-line bg-surface">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-brand/15 via-transparent to-transparent" />
        {team?.crest && <div className="pointer-events-none absolute -right-10 -top-10 opacity-[.06]"><Crest src={team.crest} name={team.name} size={360} /></div>}
        <div className="relative grid gap-6 p-6 sm:grid-cols-[auto_1fr] sm:p-8">
          <Portrait src={photo} name={p.name} size={148} ring />
          <div className="flex flex-col justify-center gap-3">
            {team && <Link href={`/club/${team.id}`} className="flex w-fit items-center gap-2 text-sm font-semibold text-ink-2 hover:text-accent"><Crest src={team.crest} name={team.name} size={22} />{team.name}{league ? ` · ${compName(league.code, league.name)}` : ""}</Link>}
            <h1 className="font-display text-3xl font-bold sm:text-5xl">{p.name}</h1>
            <div className="flex flex-wrap gap-2">
              {p.position && <span className="chip">{posFr(p.position)}</span>}
              {p.shirtNumber != null && <span className="chip">N° {p.shirtNumber}</span>}
              {p.nationality && <span className="chip">{p.nationality}</span>}
              {age(p.dateOfBirth) && <span className="chip">{age(p.dateOfBirth)} ans</span>}
            </div>
            <FollowPlayer id={p.id} name={p.name} teamId={team?.id} teamName={team?.shortName} crest={team?.crest} photo={photo} />
          </div>
        </div>
        {seasonLine && (
          <div className="relative grid grid-cols-2 border-t border-line sm:grid-cols-4">
            {[["Buts", seasonLine.goals], ["Passes déc.", seasonLine.assists], ["Matchs", seasonLine.played], ["Penalties", seasonLine.penalties]].map(([l, v]) => (
              <div key={l as string} className="border-line p-4 text-center [&:not(:last-child)]:border-r"><div className="font-display text-3xl font-bold tabular">{v ?? "—"}</div><div className="text-xs text-muted">{l} · {compName(league?.code)}</div></div>
            ))}
          </div>
        )}
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <div className="grid content-start gap-3">
          <Block title="Identité" icon={<Info size={16} className="text-accent" />} open>
            <Line icon={<Cake size={15} />} label="Naissance" value={p.dateOfBirth ? <><LocalTime iso={p.dateOfBirth} mode="date" /> {new Date(p.dateOfBirth).getFullYear()} ({age(p.dateOfBirth)} ans)</> : undefined} />
            <Line icon={<Flag size={15} />} label="Nationalité" value={p.nationality} />
            <Line icon={<Shirt size={15} />} label="Poste" value={posFr(p.position)} />
            <Line icon={<Ruler size={15} />} label="Taille" value={details.height} />
          </Block>
          <Block title="Club et contrat" icon={<Building2 size={16} className="text-accent" />} open>
            <Line icon={<Building2 size={15} />} label="Club actuel" value={team?.name} />
            <Line icon={<FileSignature size={15} />} label="Arrivée" value={team?.contractStart} />
            <Line icon={<FileSignature size={15} />} label="Fin de contrat" value={team?.contractUntil} />
          </Block>
          <Block title={`Saison ${window.label}`} icon={<Goal size={16} className="text-accent" />} open>
            <p className="text-xs font-semibold text-accent">{scope}</p>
            {stats.sources.length ? <>
              {metrics.map(([label,value,Icon]) => value !== undefined &&
                <Line key={label} icon={<Icon size={15} />} label={label} value={value} />)}
              <p className="mt-3 text-xs text-muted">{stats.sources.join(" · ")}</p>
              {metrics.some(([,v]) => v === undefined) && <p className="mt-2 text-xs text-muted">
                Non fournies pour la saison en cours par nos sources actuelles (offres gratuites de football-data.org et d&apos;API-Football) · {metrics.filter(([,v]) => v === undefined).map(([l]) => l).join(", ")}
              </p>}
            </> : <p className="py-3 text-sm text-muted">{season.ok ? "Aucune statistique publiée pour cette période." : season.message}</p>}
            {"restricted" in details && details.restricted && <p className="mt-2 text-xs text-muted">API-Football limite l’accès à cette saison. Seules les autres sources disponibles sont affichées.</p>}
            {details.rows.map((row,i) => (rating(row) || metricsFor(row).length > 0) && (
              <div key={i} className="mt-4 border-t border-line pt-3">
                <p className="text-xs font-semibold text-accent">{row.team?.name} · {row.league?.name} · API-Football</p>
                {rating(row) && <Line icon={<Goal size={15}/>} label="Note moyenne" value={rating(row)+" / 10"}/>}
                {metricsFor(row).map(([label,value]) => <Line key={label} icon={<Info size={14}/>} label={label} value={value}/>)}
              </div>
            ))}
          </Block>
          <Block title="Santé et disponibilité" icon={<HeartPulse size={16} className="text-accent" />} open>
            <p className="text-xs text-accent">API-Football · Saison {window.label}</p>
            {details.message && <p className="py-2 text-sm">{details.message}</p>}
            <div className="max-h-64 divide-y divide-line overflow-auto">{details.reports.map(item =>
              <div key={item.id} className="py-2 text-sm">
                <div className="text-xs text-muted"><LocalTime iso={item.date} mode="date" /> {item.date.slice(0,4)} · {item.competition}</div>
                <strong>{item.status}</strong>{item.reason && item.reason !== "Unknown" && <> · {item.reason}</>}
              </div>)}</div>
            <p className="mt-2 text-xs text-muted">Chaque signalement concerne un match précis. La disponibilité actuelle reste à confirmer par le club.</p>
            <Suspense fallback={null}><AvailabilityPress name={p.name} club={team?.shortName} /></Suspense>
            <a className="mt-2 inline-block text-sm text-accent" href={"https://news.google.com/search?hl=fr&gl=FR&ceid=FR:fr&q="+encodeURIComponent('"'+p.name+'" '+(team?.shortName ?? "")+' (blessure OR retour OR absence) when:30d')} target="_blank" rel="noopener noreferrer">Rechercher les dernières annonces dans la presse ↗</a>
          </Block>
          <Block title="Sources" icon={<Info size={16} className="text-accent" />} open>
            <div className="py-2"><UpdatedAt iso={p.source.fetchedAt} provider={p.source.provider} /></div>
            <Line icon={<Info size={15} />} label="Identité, club, contrat" value={p.source.provider} />
            <Line icon={<Goal size={15} />} label={`Saison ${window.label}`} value={stats.sources.length ? stats.sources.join(" · ") : "Aucune source disponible"} />
            <Line icon={<HeartPulse size={15} />} label="Santé et disponibilité" value={af.apiFootballEnabled() ? "API-Football · presse datée" : "Presse datée (API-Football non connecté)"} />
            <Line icon={<Timer size={15} />} label="Forme récente" value="football-data.org" />
            <p className="pb-2 text-xs text-muted">Portrait : {photo ? "API-Football (associé par club et nom)." : "aucun portrait autorisé disponible pour ce joueur."}</p>
          </Block>
        </div>

        <div className="grid content-start gap-6">
          <section className="card p-4">
            <SectionHead title="Forme récente" />
            {form.length ? <>
              <p className="my-3 text-xs text-muted">{recent.length} rencontre{recent.length > 1 ? "s" : ""} · {dateLabel(recent[recent.length-1].utcDate)} au {dateLabel(recent[0].utcDate)}</p>
              <dl className="grid grid-cols-3 gap-2">
                {form.map(([label,value]) => <div key={label} className="flex flex-col-reverse rounded-xl bg-brand/10 px-1 py-3 text-center">
                  <dt className="text-xs text-muted">{label}</dt>
                  <dd className="font-display text-2xl font-bold tabular">{value}</dd>
                </div>)}
              </dl>
              <p className="mt-3 text-xs text-muted">football-data.org · Toutes compétitions suivies. Le temps de jeu indique le rythme des matchs, sans évaluer la condition physique.</p>
            </> : <p className="mt-2 text-sm text-muted">{pm.ok ? "Les performances individuelles récentes ne sont pas disponibles pour cette période." : pm.message}</p>}
          </section>
          <div className="card overflow-hidden">
            <div className="px-4 pt-4"><SectionHead title="Derniers matchs" /></div>
            {recent.length ? <div className="divide-y divide-line">{recent.map((m) => <MatchRow key={m.id} m={m} highlight={team?.id} />)}</div>
              : <p className="p-4 text-sm text-muted">{pm.ok ? "Aucun match récent enregistré." : pm.message}</p>}
          </div>
          {team && process.env.ODDS_API_KEY && (
            <Link prefetch={false} className="card p-4 text-sm" href={{pathname:"/parier",query:{club:team.name,joueur:p.name}}}>
              <strong>Cotes buteur et passeur · 18+</strong>
              <span className="mt-1 block text-xs text-muted">Matchs du jour de {team.shortName} · Selon les offres des bookmakers. Une cote ne confirme pas la participation.</span>
            </Link>
          )}
          <Suspense fallback={null}><PlayerPress name={p.name} club={team?.shortName} website={teamInfo?.ok ? teamInfo.data.website : undefined} /></Suspense>
          <ProResources target={{ kind: "player", name: p.name, club: team?.name }} />
          <ThinkAIPanel context={`Fiche du joueur ${p.name} (id ${p.id}), club actuel : ${team?.name ?? "inconnu"} (id ${team?.id ?? "?"}).`}
            suggestions={[`Quel est le rôle de ${p.name.split(" ").slice(-1)[0]} dans son équipe ?`, `Comment évolue sa saison ?`, `Quelle concurrence a-t-il à son poste ?`]} />
        </div>
      </div>
    </div>
  );
}
