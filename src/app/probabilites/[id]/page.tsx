import {RecordPick} from "@/components/History";
import {preview} from "@/lib/history";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, Goal, Handshake, Lock, ShieldCheck, Sparkles, Target, Timer, Trophy } from "lucide-react";
import { compName, getForecast, getMatchFull, isFinished, type PlayerOdds } from "@/lib/data";
import { brace, FIRST_HALF_SHARE, firstScorer, likelyScore, markets } from "@/lib/predict/engine";
import { Notice } from "@/components/football";
import { Crest } from "@/components/media";
import { LocalTime } from "@/components/LocalTime";
import type { TeamRef } from "@/lib/types";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const r = await getMatchFull(Number((await params).id));
  return { title: r.ok ? `Probabilités ${r.data.match.home.shortName} – ${r.data.match.away.shortName}` : "Probabilités" };
}

const pc = (x: number) => {
  const v = x * 100;
  return v > 0 && v < 1 ? "< 1 %" : `${Math.round(v)} %`;
};

function Bar({ p, tone = "bg-brand" }: { p: number; tone?: string }) {
  return <div className="h-1.5 overflow-hidden rounded-full bg-surface-2"><div className={`h-full rounded-full ${tone}`} style={{ width: `${Math.max(2, Math.round(p * 100))}%` }} /></div>;
}

/** Une ligne de marché : libellé, barre et pourcentage. */
function Line({ label, p, sub }: { label: React.ReactNode; p: number; sub?: string }) {
  return (
    <div className="grid gap-1.5 py-2">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="min-w-0 truncate">{label}{sub && <span className="ml-1.5 text-xs text-muted">{sub}</span>}</span>
        <b className="tabular">{pc(p)}</b>
      </div>
      <Bar p={p} />
    </div>
  );
}

function Block({ title, icon, children, note }: { title: string; icon: React.ReactNode; children: React.ReactNode; note?: string }) {
  return (
    <section className="card p-5">
      <div className="mb-2 flex items-center gap-2"><span className="text-accent">{icon}</span><h2 className="section-title !text-lg">{title}</h2></div>
      {children}
      {note && <p className="mt-2 text-[11px] text-muted">{note}</p>}
    </section>
  );
}

type Row = { key: string; id?: number; name: string; starter: boolean; goal: number; assist: number };

/** Tableau des joueurs d'une équipe : marquer, doublé, premier buteur, passe décisive. */
function Players({ team, rows, lh, la }: { team: TeamRef; rows: Row[]; lh: number; la: number }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line">
      <div className="flex items-center gap-2 bg-surface-2 px-4 py-3 font-semibold"><Crest src={team.crest} name={team.name} size={22} />{team.shortName}</div>
      {rows.length ? (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wide text-muted">
                <th className="px-4 py-2 font-semibold">Joueur</th>
                <th className="px-2 py-2 text-right font-semibold">Marque</th>
                <th className="px-2 py-2 text-right font-semibold">Doublé</th>
                <th className="px-2 py-2 text-right font-semibold">1er buteur</th>
                <th className="px-4 py-2 text-right font-semibold">Passe déc.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((r) => (
                <tr key={r.key}>
                  <td className="max-w-[11rem] px-4 py-2.5">
                    <div className="flex items-center gap-1.5">
                      {r.id ? <Link href={`/player/${r.id}`} className="truncate font-medium hover:text-accent">{r.name}</Link> : <span className="truncate font-medium">{r.name}</span>}
                      {!r.starter && <span className="chip !py-0 text-[10px]">remplaçant ?</span>}
                    </div>
                  </td>
                  <td className="px-2 py-2.5 text-right font-bold tabular">{r.goal ? pc(r.goal) : "–"}</td>
                  <td className="px-2 py-2.5 text-right tabular">{r.goal ? pc(brace(r.goal)) : "–"}</td>
                  <td className="px-2 py-2.5 text-right tabular">{r.goal ? pc(firstScorer(r.goal, lh, la)) : "–"}</td>
                  <td className="px-4 py-2.5 text-right tabular">{r.assist ? pc(r.assist) : "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className="p-4 text-sm text-muted">Pas encore assez de buts ou de passes cette saison pour estimer les joueurs.</p>}
    </div>
  );
}

function rowsFor(teamId: number, scorers: PlayerOdds[], assisters: PlayerOdds[]): Row[] {
  const map = new Map<string, Row>();
  const key = (p: PlayerOdds) => (p.id ? String(p.id) : p.name);
  for (const p of scorers.filter((x) => x.teamId === teamId)) map.set(key(p), { key: key(p), id: p.id, name: p.name, starter: p.starter, goal: p.p, assist: 0 });
  for (const p of assisters.filter((x) => x.teamId === teamId)) {
    const r = map.get(key(p));
    if (r) r.assist = p.p; else map.set(key(p), { key: key(p), id: p.id, name: p.name, starter: p.starter, goal: 0, assist: p.p });
  }
  return [...map.values()].sort((a, b) => b.goal - a.goal || b.assist - a.assist);
}

export default async function MatchProbabilities({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const r = await getMatchFull(id);
  if (!r.ok) {
    if (r.reason === "not_found") notFound();
    return <Notice title="Match indisponible" tone="warn">{r.message}</Notice>;
  }
  const { match: m, injuries } = r.data;
  const back = <Link href="/probabilites" className="inline-flex items-center gap-1 text-sm font-semibold text-accent"><ArrowLeft size={16} />Tous les matchs</Link>;
  if (isFinished(m)) return <div className="grid gap-4">{back}<Notice title="Match terminé">Les probabilités sont proposées pour les matchs à venir.</Notice></div>;
  const f = await getForecast(m, injuries);
  if (!f.ok) return <div className="grid gap-4">{back}<Notice title="Probabilités indisponibles" tone="warn">{f.message}</Notice></div>;

  const { lambdaHome: lh, lambdaAway: la } = f.data;
  const k = markets(lh, la);
  const H = m.home, A = m.away;
  const best = Math.max(k.home, k.draw, k.away);
  const fav = best === k.draw ? null : best === k.home ? H : A;
  const call = likelyScore(lh, la);
  const callLabel = call.outcome === "draw" ? "Match nul" : `Victoire ${call.outcome === "home" ? H.shortName : A.shortName}`;

  // Les options les plus probables du match, toutes catégories confondues (classées, sans promesse).
  const picks = [
    { label: `${H.shortName} ou nul`, p: k.homeOrDraw }, { label: `Nul ou ${A.shortName}`, p: k.drawOrAway },
    { label: `${H.shortName} ou ${A.shortName} (pas de nul)`, p: k.homeOrAway },
    { label: `Victoire ${H.shortName}`, p: k.home }, { label: `Victoire ${A.shortName}`, p: k.away },
    ...k.lines.flatMap((l) => [
      { label: `Plus de ${String(l.line).replace(".", ",")} buts`, p: l.over },
      { label: `Moins de ${String(l.line).replace(".", ",")} buts`, p: 1 - l.over },
    ]),
    { label: "Les deux équipes marquent", p: k.btts }, { label: "Les deux équipes ne marquent pas toutes les deux", p: 1 - k.btts },
    { label: `${H.shortName} marque`, p: k.teams.home.scores }, { label: `${A.shortName} marque`, p: k.teams.away.scores },
    { label: "But avant la pause", p: k.firstHalf.goal },
  ]
    // On écarte les options quasi certaines (sans intérêt) et on garde les plus probables.
    .filter((x) => x.p < 0.95 && x.p >= 0.6)
    .sort((a, b) => b.p - a.p)
    .slice(0, 6);
  const level = (p: number) => (p >= 0.8 ? "Très probable" : p >= 0.7 ? "Probable" : "Plutôt probable");

  return (
    <div className="grid gap-6">
      {back}
      <RecordPick pick={preview(m,f.data)}/>
      {/* En-tête : les deux équipes et le 1N2 */}
      <section className="relative overflow-hidden rounded-[28px] bg-night p-6 text-white sm:p-8">
        <div className="pointer-events-none absolute -left-20 -top-24 h-72 w-72 rounded-full bg-brand/20 blur-3xl" />
        <div className="relative">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-white/60">
            <span className="flex items-center gap-1.5"><Crest src={m.competition.emblem} name={m.competition.name} size={16} />{compName(m.competition.code, m.competition.name)}</span>
            <LocalTime iso={m.utcDate} mode="datetime" />
          </div>
          <div className="mt-6 grid grid-cols-[1fr_auto_1fr] items-center gap-4 text-center">
            <Link href={`/club/${H.id}`} className="grid justify-items-center gap-2"><Crest src={H.crest} name={H.name} size={72} /><span className="font-display text-lg font-bold sm:text-2xl">{H.shortName}</span></Link>
            <span className="font-display text-xl font-bold italic text-white/60">VS</span>
            <Link href={`/club/${A.id}`} className="grid justify-items-center gap-2"><Crest src={A.crest} name={A.name} size={72} /><span className="font-display text-lg font-bold sm:text-2xl">{A.shortName}</span></Link>
          </div>
          <div className="mt-8 grid grid-cols-3 gap-2 text-center">
            {[[H.shortName, k.home], ["Nul", k.draw], [A.shortName, k.away]].map(([label, p]) => (
              <div key={String(label)} className={`rounded-2xl p-3 ${p === best ? "bg-brand text-night" : "bg-white/10"}`}>
                <div className="font-display text-3xl font-bold tabular">{pc(Number(p))}</div>
                <div className="truncate text-xs font-semibold opacity-80">{label}</div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-1 text-sm text-white/70">
            <span>Pronostic : <b className="text-white">{callLabel}</b></span>
            <span>Score pronostiqué : <b className="text-white tabular">{call.home}–{call.away}</b></span>
            <span>Buts attendus : <b className="text-white tabular">{lh.toFixed(2)} – {la.toFixed(2)}</b></span>
          </div>
        </div>
      </section>

      <section className="card p-5">
        <div className="mb-1 flex items-center gap-2"><ShieldCheck size={18} className="text-accent" /><h2 className="section-title !text-lg">Les options les plus probables</h2></div>
        <p className="mb-3 text-xs text-muted">Classées de la plus probable à la moins probable selon le modèle. Même à 80 %, une option perd environ une fois sur cinq : aucun pari n&apos;est sûr.</p>
        {picks.length ? (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {picks.map((x, i) => (
              <div key={x.label} className={`rounded-2xl p-4 ${i === 0 ? "bg-night text-white" : "bg-surface-2"}`}>
                <div className={`text-[11px] font-bold uppercase tracking-[.12em] ${i === 0 ? "text-brand" : "text-accent"}`}>{level(x.p)}</div>
                <div className="mt-1 font-semibold">{x.label}</div>
                <div className="mt-2 flex items-center gap-3">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/10 dark:bg-white/10"><div className="h-full rounded-full bg-brand" style={{ width: `${Math.round(x.p * 100)}%` }} /></div>
                  <b className="tabular">{pc(x.p)}</b>
                </div>
              </div>
            ))}
          </div>
        ) : <p className="text-sm text-muted">Match très ouvert : aucune option ne dépasse 60 % selon le modèle.</p>}
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <Block title="Résultat" icon={<Trophy size={18} />}>
          <Line label={`Victoire ${H.shortName}`} p={k.home} />
          <Line label="Match nul" p={k.draw} />
          <Line label={`Victoire ${A.shortName}`} p={k.away} />
          <div className="mt-2 text-[11px] font-bold uppercase tracking-[.12em] text-muted">Double chance</div>
          <Line label={`${H.shortName} ou nul`} p={k.homeOrDraw} />
          <Line label={`${H.shortName} ou ${A.shortName}`} p={k.homeOrAway} />
          <Line label={`Nul ou ${A.shortName}`} p={k.drawOrAway} />
          <div className="mt-2 text-[11px] font-bold uppercase tracking-[.12em] text-muted">Sans le nul</div>
          <Line label={H.shortName} p={k.dnbHome} />
          <Line label={A.shortName} p={k.dnbAway} />
        </Block>

        <Block title="Buts dans le match" icon={<Goal size={18} />}>
          {k.lines.map((l) => <Line key={l.line} label={`Plus de ${String(l.line).replace(".", ",")} buts`} p={l.over} sub={`moins : ${pc(1 - l.over)}`} />)}
          <Line label="Les deux équipes marquent" p={k.btts} sub={`non : ${pc(1 - k.btts)}`} />
          <div className="mt-3 text-[11px] font-bold uppercase tracking-[.12em] text-muted">Nombre exact de buts</div>
          <div className="mt-2 grid grid-cols-6 gap-1.5 text-center">
            {k.totals.map((t) => (
              <div key={t.goals} className="rounded-xl bg-surface-2 py-2">
                <div className="text-xs text-muted">{t.goals}</div>
                <div className="text-sm font-bold tabular">{pc(t.p)}</div>
              </div>
            ))}
          </div>
        </Block>

        {([["home", H], ["away", A]] as const).map(([side, t]) => {
          const x = k.teams[side];
          return (
            <Block key={side} title={t.shortName} icon={<Crest src={t.crest} name={t.name} size={20} />}>
              <Line label="Marque au moins un but" p={x.scores} />
              <Line label="Marque 2 buts ou plus" p={x.over15} />
              <Line label="N'encaisse aucun but" p={x.cleanSheet} />
              <Line label="Gagne sans encaisser" p={x.winToNil} />
              <Line label="Gagne avec 1 but d'écart" p={x.byOne} />
              <Line label="Gagne avec 2 buts d'écart" p={x.byTwo} />
              <Line label="Gagne avec 3 buts ou plus d'écart" p={x.byThree} />
            </Block>
          );
        })}

        <Block title="Mi-temps et premier but" icon={<Timer size={18} />}
          note={`Mi-temps : le modèle suppose qu'environ ${Math.round(FIRST_HALF_SHARE * 100)} % des buts sont marqués avant la pause.`}>
          <Line label="But avant la pause" p={k.firstHalf.goal} />
          <Line label={`${H.shortName} mène à la pause`} p={k.firstHalf.home} />
          <Line label="Égalité à la pause" p={k.firstHalf.draw} />
          <Line label={`${A.shortName} mène à la pause`} p={k.firstHalf.away} />
          <div className="mt-2 text-[11px] font-bold uppercase tracking-[.12em] text-muted">Qui marque en premier</div>
          <Line label={H.shortName} p={k.first.home} />
          <Line label={A.shortName} p={k.first.away} />
          <Line label="Aucun but" p={k.first.none} />
        </Block>

        <Block title="Scores exacts" icon={<Target size={18} />}
          note={`Le pronostic (${callLabel.toLowerCase()}, ${call.home}–${call.away}) part du résultat le plus probable. Le score exact le plus fréquent peut être un nul comme 1–1 même quand une équipe est favorite : les nuls se concentrent sur peu de scores, alors que les victoires se répartissent sur beaucoup (1–0, 2–0, 2–1…).`}>
          <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
            {k.scores.map((s, i) => (
              <div key={`${s.home}-${s.away}`} className={`rounded-xl p-3 text-center ${i === 0 ? "bg-night text-white" : "bg-surface-2"}`}>
                <div className="font-display text-xl font-bold tabular">{s.home}–{s.away}</div>
                <div className={`text-xs tabular ${i === 0 ? "text-brand" : "text-muted"}`}>{pc(s.p)}</div>
              </div>
            ))}
          </div>
        </Block>
      </div>

      <section className="grid gap-4">
        <div className="flex items-center gap-2"><Handshake size={18} className="text-accent" /><h2 className="section-title">Probabilités des joueurs</h2></div>
        <div className="grid gap-5 lg:grid-cols-2">
          <Players team={H} rows={rowsFor(H.id, f.data.allScorers, f.data.allAssisters)} lh={lh} la={la} />
          <Players team={A} rows={rowsFor(A.id, f.data.allScorers, f.data.allAssisters)} lh={lh} la={la} />
        </div>
        <p className="text-[11px] text-muted">
          Probabilité au moins une fois sur le match, calculée à partir des buts attendus de son équipe et de sa part des buts (ou passes) de son club cette saison
          {f.data.lineups === "official" ? ", avec les compositions officielles" : f.data.lineups === "probable" ? ", avec les compositions probables" : ""}.
          Seuls les joueurs ayant déjà marqué ou fait une passe décisive cette saison sont listés.
        </p>
      </section>

      {/* ThinkSide Plus : l'avis des pros (à venir, contenu payant) */}
      <section className="relative overflow-hidden rounded-[28px] border border-line bg-surface p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-brand/20 blur-3xl" />
        <div className="relative grid gap-4 sm:grid-cols-[1fr_auto] sm:items-center">
          <div>
            <span className="chip !bg-brand !text-night"><Sparkles size={13} />ThinkSide Plus</span>
            <h2 className="mt-3 font-display text-2xl font-bold">L&apos;avis des pros sur ce match</h2>
            <p className="mt-2 max-w-xl text-sm text-muted">
              Analyses de spécialistes, articles, absences de dernière minute et probabilités ajustées à la main : ce niveau d&apos;analyse sera réservé aux abonnés ThinkSide Plus.
            </p>
          </div>
          <Link href="/plus" className="inline-flex items-center justify-center gap-2 rounded-full bg-night px-5 py-3 text-sm font-semibold text-white"><Lock size={15} />Découvrir Plus</Link>
        </div>
      </section>

      <p className="text-xs text-muted">
        Modèle : {f.data.method}. Toutes ces probabilités sont des estimations statistiques, jamais des certitudes. Les paris sportifs sont interdits aux moins de 18 ans.
        Jouer comporte des risques : endettement, isolement, dépendance. Pour être aidé, appelle le 09 74 75 13 13 (appel non surtaxé).
      </p>
    </div>
  );
}
