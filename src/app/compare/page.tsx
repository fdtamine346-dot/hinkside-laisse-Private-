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
  const [sc, pm] = await Promise.all([league ? fd.getScorers(league.code, 100) : null, fd.getPersonMatches(n, 30)]);
  const season = sc?.ok ? sc.data.find((s) => s.player.id === n) : undefined;
  const agg = pm.ok ? (pm.data.aggregations as Record<string, number> | null) : null;
  return { person: p.data, league, season, agg };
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

      {pa && pb && (
        <>
          <div className="card p-5">
            <div className="mb-2 flex items-center justify-between"><span className="section-title">Saison en cours</span><span className="text-xs text-muted">{compName(pa.league?.code)} vs {compName(pb.league?.code)}</span></div>
            <Bar label="Buts" a={pa.agg?.goals ?? pa.season?.goals ?? null} b={pb.agg?.goals ?? pb.season?.goals ?? null} />
            <Bar label="Passes décisives" a={pa.agg?.assists ?? pa.season?.assists ?? null} b={pb.agg?.assists ?? pb.season?.assists ?? null} />
            <Bar label="Matchs" a={pa.agg?.matchesOnPitch ?? pa.season?.played ?? null} b={pb.agg?.matchesOnPitch ?? pb.season?.played ?? null} />
            <Bar label="Minutes" a={minutesA} b={minutesB} />
            <Bar label="Buts / 90 min" a={per(pa.agg?.goals, minutesA) !== null ? per(pa.agg?.goals, minutesA)! * 90 : null} b={per(pb.agg?.goals, minutesB) !== null ? per(pb.agg?.goals, minutesB)! * 90 : null} fmt={(v) => v.toFixed(2)} />
            <Bar label="Contributions / match" a={per((pa.season?.goals ?? 0) + (pa.season?.assists ?? 0), pa.season?.played)} b={per((pb.season?.goals ?? 0) + (pb.season?.assists ?? 0), pb.season?.played)} fmt={(v) => v.toFixed(2)} note="buts + passes" />
            <Bar label="Cartons jaunes" a={pa.agg?.yellowCards ?? null} b={pb.agg?.yellowCards ?? null} />
            <p className="mt-3 text-[11px] text-muted">« — » : donnée non fournie par la source pour ce joueur. xG, xA, dribbles et duels s&apos;ajoutent avec un fournisseur de statistiques avancées. Les championnats différents ne sont pas directement équivalents : ThinkAI en tient compte.</p>
          </div>
          <ThinkAIPanel big context={`ThinkCompare : ${pa.person.name} (id ${pa.person.id}, ${pa.person.currentTeam?.name}) vs ${pb.person.name} (id ${pb.person.id}, ${pb.person.currentTeam?.name}).`}
            suggestions={["Dans quels domaines chacun est-il meilleur ?", "Lequel a le profil le plus adapté à un rôle de finisseur ?", "Le niveau de leurs championnats change-t-il la lecture des chiffres ?"]} title="Synthèse ThinkAI" />
        </>
      )}
    </div>
  );
}
