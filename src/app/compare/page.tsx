import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import * as fd from "@/lib/providers/football-data";
import { LEAGUE_COMPETITIONS, compName, dataStatus } from "@/lib/data";
import { Crest, Portrait } from "@/components/media";
import { ComparePicker } from "@/components/ComparePicker";
import { Notice } from "@/components/football";
import { SetupNotice } from "@/components/SetupNotice";
import { ThinkAIPanel } from "@/components/ThinkAIPanel";
import { age, posFr } from "@/lib/text";

export const metadata: Metadata = { title: "ThinkCompare" };

async function load(id?: string) {
  const n = Number(id);
  if (!Number.isInteger(n) || n <= 0) return null;
  const p = await fd.getPerson(n);
  if (!p.ok) return { error: p.message };
  const team = p.data.currentTeam ? await fd.getTeam(p.data.currentTeam.id) : null;
  const league = team?.ok ? team.data.competitions.find((c) => LEAGUE_COMPETITIONS.has(c.code)) : undefined;
  const [sc, pm, st] = await Promise.all([
    league ? fd.getScorers(league.code, 200) : null,
    fd.getPersonMatches(n, 30),
    league ? fd.getStandings(league.code) : null,
  ]);
  const season = sc?.ok ? sc.data.find((s) => s.player.id === n) : undefined;
  const inScorers = Boolean(sc?.ok); // classement des buteurs disponible : absent = 0 but dans ce championnat
  const agg = pm.ok ? (pm.data.aggregations as Record<string, number> | null) : null;
  const row = st?.ok ? st.data.total.find((r) => r.team.id === p.data.currentTeam?.id) : undefined;
  const squadSize = team?.ok ? team.data.squad.length : null;
  return { person: p.data, league, season, inScorers, agg, row, squadSize, teamCount: st?.ok ? st.data.total.length : null };
}

type Loaded = NonNullable<Awaited<ReturnType<typeof load>>>;
const ok = (x: Loaded | null): x is Extract<Loaded, { person: unknown }> => Boolean(x && "person" in x);

function Bar({ label, a, b, fmt = (v: number) => String(v), note }: { label: string; a: number | null; b: number | null; fmt?: (v: number) => string; note?: string }) {
  const max = Math.max(a ?? 0, b ?? 0) || 1;
  return (
    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 py-2.5">
      <div className="flex items-center justify-end gap-2"><span className={`text-sm font-bold tabular ${a !== null && b !== null && a > b ? "text-accent" : ""}`}>{a === null ? "—" : fmt(a)}</span><div className="h-2 w-full max-w-[180px] overflow-hidden rounded-full bg-surface-2"><div className="ml-auto h-full rounded-full bg-accent" style={{ width: `${((a ?? 0) / max) * 100}%` }} /></div></div>
      <div className="w-32 text-center text-xs text-muted">{label}{note && <span className="block text-[10px]">{note}</span>}</div>
      <div className="flex items-center gap-2"><div className="h-2 w-full max-w-[180px] overflow-hidden rounded-full bg-surface-2"><div className="h-full rounded-full bg-night dark:bg-white" style={{ width: `${((b ?? 0) / max) * 100}%` }} /></div><span className={`text-sm font-bold tabular ${a !== null && b !== null && b > a ? "text-accent" : ""}`}>{b === null ? "—" : fmt(b)}</span></div>
    </div>
  );
}

export default async function Compare({ searchParams }: { searchParams: Promise<{ a?: string; b?: string }> }) {
  if (!dataStatus().footballData) return <SetupNotice />;
  const sp = await searchParams;
  const [A, B] = await Promise.all([load(sp.a), load(sp.b)]);
  const per = (x?: number | null, m?: number | null) => (x != null && m ? x / m : null);
  const pa = ok(A) ? A : null, pb = ok(B) ? B : null;
  const minutesA = pa?.agg?.minutesPlayed ?? null, minutesB = pb?.agg?.minutesPlayed ?? null;

  return (
    <div className="grid gap-6">
      <div>
        <div className="text-[11px] font-bold uppercase tracking-[.14em] text-accent">ThinkCompare</div>
        <h1 className="font-display text-3xl font-bold">Comparer deux joueurs</h1>
        <p className="mt-1 text-sm text-muted">Recherchez n&apos;importe quel joueur des championnats couverts. Les comparaisons s&apos;adaptent aux données réellement disponibles.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {([["a", pa, A, "Premier joueur…"], ["b", pb, B, "Second joueur…"]] as const).map(([slot, d, raw, label]) => (
          <div key={slot} className={`card p-5 ${slot === "a" ? "border-t-4 !border-t-accent" : "border-t-4 !border-t-night dark:!border-t-white"}`}>
            <Suspense><ComparePicker slot={slot} label={label} /></Suspense>
            {d ? (
              <Link href={`/player/${d.person.id}`} className="mt-4 flex items-center gap-4">
                <Portrait name={d.person.name} size={72} />
                <div className="min-w-0">
                  <div className="truncate font-display text-xl font-bold">{d.person.name}</div>
                  <div className="flex items-center gap-1.5 text-sm text-muted">{d.person.currentTeam && <Crest src={d.person.currentTeam.crest} name={d.person.currentTeam.name} size={16} />}{d.person.currentTeam?.shortName ?? "Sans club"}</div>
                  <div className="text-xs text-muted">{posFr(d.person.position)}{age(d.person.dateOfBirth) ? ` · ${age(d.person.dateOfBirth)} ans` : ""}{d.person.nationality ? ` · ${d.person.nationality}` : ""}</div>
                </div>
              </Link>
            ) : raw && "error" in raw ? <div className="mt-4"><Notice title="Joueur introuvable">{raw.error}</Notice></div> : <div className="mt-4 rounded-2xl border border-dashed border-line p-6 text-center text-sm text-muted">Choisissez un joueur</div>}
          </div>
        ))}
      </div>

      {pa && pb && (() => {
        const goals = (x: typeof pa) => x.agg?.goals ?? x.season?.goals ?? (x.inScorers ? 0 : null);
        const assists = (x: typeof pa) => x.agg?.assists ?? x.season?.assists ?? (x.inScorers && !x.season ? 0 : null);
        const games = (x: typeof pa) => x.agg?.matchesOnPitch ?? x.season?.played ?? null;
        const share = (x: typeof pa) => { const g = goals(x); return g !== null && x.row?.goalsFor ? (g / x.row.goalsFor) * 100 : null; };
        const A = (x: typeof pa) => age(x.person.dateOfBirth);
        const contract = (x: typeof pa) => x.person.currentTeam?.contractUntil?.slice(0, 7) ?? "Non communiqué";
        return (
        <>
          <div className="card p-5">
            <div className="mb-3 section-title">Profil</div>
            {([
              ["Club", <span key="a" className="inline-flex items-center gap-1.5"><Crest src={pa.person.currentTeam?.crest} name={pa.person.currentTeam?.name ?? ""} size={18} />{pa.person.currentTeam?.shortName ?? "Sans club"}</span>,
                <span key="b" className="inline-flex items-center gap-1.5"><Crest src={pb.person.currentTeam?.crest} name={pb.person.currentTeam?.name ?? ""} size={18} />{pb.person.currentTeam?.shortName ?? "Sans club"}</span>],
              ["Championnat", compName(pa.league?.code) || "—", compName(pb.league?.code) || "—"],
              ["Poste", posFr(pa.person.position) ?? "—", posFr(pb.person.position) ?? "—"],
              ["Âge", A(pa) ? `${A(pa)} ans` : "—", A(pb) ? `${A(pb)} ans` : "—"],
              ["Nationalité", pa.person.nationality ?? "—", pb.person.nationality ?? "—"],
              ["Numéro", pa.person.shirtNumber ?? "—", pb.person.shirtNumber ?? "—"],
              ["Fin de contrat", contract(pa), contract(pb)],
              ["Classement du club", pa.row ? `${pa.row.position}ᵉ / ${pa.teamCount} · ${pa.row.points} pts` : "—", pb.row ? `${pb.row.position}ᵉ / ${pb.teamCount} · ${pb.row.points} pts` : "—"],
            ] as [string, React.ReactNode, React.ReactNode][]).map(([l, a, b]) => (
              <div key={l} className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 border-b border-line/60 py-2.5 text-sm last:border-0">
                <span className="text-right font-semibold">{a}</span><span className="w-36 text-center text-xs text-muted">{l}</span><span className="font-semibold">{b}</span>
              </div>
            ))}
          </div>
          <div className="card p-5">
            <div className="mb-2 flex items-center justify-between"><span className="section-title">Saison en cours</span><span className="text-xs text-muted">{compName(pa.league?.code)} vs {compName(pb.league?.code)}</span></div>
            <Bar label="Buts" a={goals(pa)} b={goals(pb)} />
            <Bar label="Passes décisives" a={assists(pa)} b={assists(pb)} />
            <Bar label="Buts + passes" a={goals(pa) !== null ? (goals(pa) ?? 0) + (assists(pa) ?? 0) : null} b={goals(pb) !== null ? (goals(pb) ?? 0) + (assists(pb) ?? 0) : null} />
            <Bar label="Matchs joués" a={games(pa)} b={games(pb)} />
            <Bar label="Buts / match" a={games(pa) ? (goals(pa) ?? 0) / games(pa)! : null} b={games(pb) ? (goals(pb) ?? 0) / games(pb)! : null} fmt={(v) => v.toFixed(2)} />
            <Bar label="Penalties marqués" a={pa.season?.penalties ?? (pa.inScorers ? 0 : null)} b={pb.season?.penalties ?? (pb.inScorers ? 0 : null)} />
            <Bar label="Part des buts du club" a={share(pa)} b={share(pb)} fmt={(v) => `${Math.round(v)} %`} note="buts du joueur / buts de l'équipe" />
            {pa.agg?.minutesPlayed != null && pb.agg?.minutesPlayed != null && <Bar label="Minutes jouées" a={pa.agg.minutesPlayed} b={pb.agg.minutesPlayed} />}
            {pa.agg?.yellowCards != null && pb.agg?.yellowCards != null && <Bar label="Cartons jaunes" a={pa.agg.yellowCards} b={pb.agg.yellowCards} />}
            <p className="mt-3 text-[11px] text-muted">Statistiques officielles du championnat (football-data.org). Un joueur absent du classement des buteurs compte 0 but dans ce championnat. « — » : donnée non fournie. Deux championnats différents ne sont pas directement équivalents : ThinkAI en tient compte.</p>
          </div>
          <div className="card p-5">
            <div className="mb-2 section-title">Le club en saison</div>
            <Bar label="Points" a={pa.row?.points ?? null} b={pb.row?.points ?? null} />
            <Bar label="Buts marqués (équipe)" a={pa.row?.goalsFor ?? null} b={pb.row?.goalsFor ?? null} />
            <Bar label="Buts encaissés (équipe)" a={pa.row?.goalsAgainst ?? null} b={pb.row?.goalsAgainst ?? null} note="moins = mieux" />
            <Bar label="Victoires" a={pa.row?.won ?? null} b={pb.row?.won ?? null} />
          </div>
          <ThinkAIPanel big context={`ThinkCompare : ${pa.person.name} (id ${pa.person.id}, ${pa.person.currentTeam?.name}) vs ${pb.person.name} (id ${pb.person.id}, ${pb.person.currentTeam?.name}).`}
            suggestions={["Dans quels domaines chacun est-il meilleur ?", "Lequel a le profil le plus adapté à un rôle de finisseur ?", "Le niveau de leurs championnats change-t-il la lecture des chiffres ?"]} title="Synthèse ThinkAI" />
        </>
        );
      })()}
    </div>
  );
}
