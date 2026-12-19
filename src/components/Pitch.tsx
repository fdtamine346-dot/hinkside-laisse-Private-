import { metricsFor, rating } from "@/lib/performance";
import Link from "next/link";
import type { Lineup, LineupPlayer, TeamRef } from "@/lib/types";
import { Crest, Portrait } from "./media";
import { LocalTime } from "./LocalTime";

/** Répartit les titulaires en lignes (gardien → attaque). Lecture seule : la composition officielle n'est jamais modifiable. */
function rows(l: Lineup): LineupPlayer[][] {
  const xi = l.startXI;
  if (xi.every((p) => p.grid)) {
    const by = new Map<number, LineupPlayer[]>();
    for (const p of xi) { const [r, c] = p.grid!.split(":").map(Number); (by.get(r) ?? by.set(r, []).get(r)!).push({ ...p, grid: String(c) }); }
    return [...by.entries()].sort((a, b) => a[0] - b[0]).map(([, ps]) => ps.sort((a, b) => Number(a.grid) - Number(b.grid)));
  }
  const shape = (l.formation ?? "").split("-").map(Number).filter(Boolean);
  if (shape.length && shape.reduce((a, b) => a + b, 0) === xi.length - 1) {
    const out = [[xi[0]]]; let i = 1;
    for (const n of shape) { out.push(xi.slice(i, i + n)); i += n; }
    return out;
  }
  return [xi]; // formation inconnue : une seule ligne honnête plutôt qu'un placement inventé
}

export function PitchLineup({ lineup, team, compact }: { lineup: Lineup; team: TeamRef; compact?: boolean }) {
  const lines = rows(lineup).reverse(); // attaque en haut
  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
        <div className="flex items-center gap-2 font-semibold !text-ink"><Crest src={team.crest} name={team.name} size={24} />{team.shortName}</div>
        <div className="flex items-center gap-2 text-xs">
          {lineup.formation && <span className="chip">{lineup.formation}</span>}
          {lineup.status === "official"
            ? <span className="chip !bg-brand/20 !text-brand-deep">Officielle</span>
            : <span className="chip !bg-amber-100 !text-amber-800">Probable · {Math.round((lineup.confidence ?? 0) * 100)} %</span>}
        </div>
      </div>
      <div className={`pitch w-full ${compact ? "aspect-[4/3]" : "aspect-[4/5]"}`}>
        <div className="absolute inset-0 z-10 flex flex-col justify-around py-[6%]">
          {lines.map((line, i) => (
            <div key={i} className="flex justify-around px-[4%]">
              {line.map((p) => {
                const body = (
                  <div className="flex w-16 flex-col items-center gap-1 text-center">
                    <div className="relative">
                      <Portrait src={p.photo} name={p.name} size={44} className="border-2 border-white/80 shadow" />
                      {p.number != null && <span className="absolute -bottom-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-night px-1 text-[10px] font-bold text-white">{p.number}</span>}
                      {p.captain && <span className="absolute -left-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-brand text-[9px] font-bold text-night">C</span>}
                    </div>
                    <Grade player={p} />
                    <span className="line-clamp-1 rounded bg-black/35 px-1 text-[11px] font-semibold leading-tight text-white">{p.name.split(" ").slice(-1)[0]}</span>
                  </div>
                );
                return p.id ? <Link key={p.id} href={`/player/${p.id}`} className="hover:scale-105 transition">{body}</Link> : <div key={p.name}>{body}</div>;
              })}
            </div>
          ))}
        </div>
      </div>
      <div className="grid gap-3 p-4 text-sm">
        {lineup.coach && <div className="!text-muted">Entraîneur : <span className="font-semibold text-ink">{lineup.coach}</span></div>}
        {!compact && lineup.bench.length > 0 && (
          <div>
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">Remplaçants</div>
            <div className="flex flex-wrap gap-2">
              {lineup.bench.map((p) => (
                <Link key={p.id ?? p.name} href={p.id ? `/player/${p.id}` : "#"} className="flex items-center gap-1.5 rounded-full bg-surface-2 py-0.5 pl-0.5 pr-2.5 text-xs !text-ink">
                  <Portrait src={p.photo} name={p.name} size={22} /><span className="tabular text-muted">{p.number}</span>{p.name}<Grade player={p} />
                </Link>
              ))}
            </div>
          </div>
        )}
        {!compact && [...lineup.startXI, ...lineup.bench].some(p => p.performance && metricsFor(p.performance,true).length) &&
          <details>
            <summary className="cursor-pointer font-semibold">Statistiques individuelles du match</summary>
            {[...lineup.startXI, ...lineup.bench].map(p => {
              const entries = p.performance ? metricsFor(p.performance,true) : [];
              return entries.length > 0 && <details key={p.apiId ?? p.name} className="border-b border-line py-2">
                <summary className="cursor-pointer">{p.name} <Grade player={p}/></summary>
                <dl className="mt-2 grid grid-cols-2 gap-2 text-xs">{entries.map(([label,value]) =>
                  <div key={label} className="flex justify-between gap-1 rounded bg-surface-2 p-2"><dt>{label}</dt><dd className="font-semibold">{value}</dd></div>)}</dl>
              </details>;
            })}
          </details>}
        <div className="text-[11px] text-muted">Source : {lineup.provider} · <LocalTime iso={lineup.updatedAt} mode="datetime" /></div>
      </div>
    </div>
  );
}

function Grade({player}: {player: LineupPlayer}) {
  const score = rating(player.performance);
  return score ? <span title="Note du match sur 10" className="rounded bg-emerald-800 px-1 text-[11px] font-bold text-white">{score}</span> : null;
}
