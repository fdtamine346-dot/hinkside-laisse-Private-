import Link from "next/link";
import { AlertCircle, ChevronRight } from "lucide-react";
import type { Match, StandingRow } from "@/lib/types";
import { Crest } from "./media";
import { LocalTime } from "./LocalTime";

export function Notice({ title, children, tone = "info" }: { title: string; children?: React.ReactNode; tone?: "info" | "warn" }) {
  return (
    <div className={`flex gap-3 rounded-2xl border p-4 text-sm ${tone === "warn" ? "border-amber-300/60 bg-amber-50 text-amber-900 dark:bg-amber-950/30 dark:text-amber-200" : "border-line bg-surface-2 text-ink-2"}`}>
      <AlertCircle size={18} className="mt-0.5 shrink-0" />
      <div><div className="font-semibold">{title}</div>{children && <div className="mt-1 text-[13px] opacity-90">{children}</div>}</div>
    </div>
  );
}

export function SectionHead({ title, href, cta = "Tout voir", kicker }: { title: string; href?: string; cta?: string; kicker?: string }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-4">
      <div>
        {kicker && <div className="text-[11px] font-bold uppercase tracking-[.14em] text-accent">{kicker}</div>}
        <h2 className="section-title">{title}</h2>
      </div>
      {href && <Link href={href} className="flex items-center gap-0.5 text-sm font-semibold text-accent">{cta}<ChevronRight size={16} /></Link>}
    </div>
  );
}

export function StatusBadge({ m }: { m: Match }) {
  if (m.status === "IN_PLAY") return <span className="flex items-center gap-1.5 text-xs font-bold text-live"><span className="live-dot" />{m.minute ? `${m.minute}'` : "Direct"}</span>;
  if (m.status === "PAUSED") return <span className="text-xs font-bold text-live">Mi-temps</span>;
  if (m.status === "FINISHED") return <span className="text-xs font-semibold text-muted">{m.score.duration === "PENALTY_SHOOTOUT" ? "Tab" : m.score.duration === "EXTRA_TIME" ? "Ap. prol." : "Terminé"}</span>;
  if (m.status === "POSTPONED") return <span className="text-xs font-semibold text-amber-600">Reporté</span>;
  if (m.status === "CANCELLED") return <span className="text-xs font-semibold text-muted">Annulé</span>;
  return <span className="text-xs font-semibold text-ink-2 tabular"><LocalTime iso={m.utcDate} /></span>;
}

const played = (m: Match) => m.score.home !== null && m.score.away !== null;

/** Ligne de match compacte (listes ThinkLive, calendriers). */
export function MatchRow({ m, highlight }: { m: Match; highlight?: number }) {
  const win = (side: "home" | "away") => played(m) && m.status === "FINISHED" &&
    ((side === "home" && (m.score.home ?? 0) > (m.score.away ?? 0)) || (side === "away" && (m.score.away ?? 0) > (m.score.home ?? 0)));
  const Team = ({ side }: { side: "home" | "away" }) => {
    const t = m[side];
    return (
      <div className={`flex items-center gap-2.5 ${t.id === highlight ? "font-bold" : ""}`}>
        <Crest src={t.crest} name={t.name} size={22} />
        <span className={`truncate text-sm ${win(side) ? "font-semibold" : ""}`}>{t.shortName}</span>
      </div>
    );
  };
  return (
    <Link href={`/match/${m.id}`} className="grid grid-cols-[64px_1fr_auto] items-center gap-3 px-4 py-2.5 transition hover:bg-surface-2">
      <StatusBadge m={m} />
      <div className="grid min-w-0 gap-1.5"><Team side="home" /><Team side="away" /></div>
      <div className="grid gap-1.5 text-right text-sm font-bold tabular">
        <span>{played(m) ? m.score.home : ""}</span><span>{played(m) ? m.score.away : ""}</span>
      </div>
    </Link>
  );
}

/** Carte de match visuelle (accueil, prochains grands matchs). */
export function MatchCard({ m, label }: { m: Match; label?: string }) {
  return (
    <Link href={`/match/${m.id}`} className="card group flex min-w-[260px] flex-col gap-3 p-4 transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className="flex items-center justify-between text-xs text-muted">
        <span className="flex items-center gap-1.5 truncate"><Crest src={m.competition.emblem} name={m.competition.name} size={16} />{label ?? m.competition.name}</span>
        <StatusBadge m={m} />
      </div>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <div className="flex flex-col items-center gap-1.5 text-center"><Crest src={m.home.crest} name={m.home.name} size={44} /><span className="line-clamp-1 text-sm font-semibold">{m.home.shortName}</span></div>
        <div className="font-display text-2xl font-bold tabular">
          {played(m) ? `${m.score.home} – ${m.score.away}` : <span className="whitespace-nowrap text-base text-muted"><LocalTime iso={m.utcDate} mode="date" /></span>}
        </div>
        <div className="flex flex-col items-center gap-1.5 text-center"><Crest src={m.away.crest} name={m.away.name} size={44} /><span className="line-clamp-1 text-sm font-semibold">{m.away.shortName}</span></div>
      </div>
    </Link>
  );
}

export function Form({ form }: { form?: string }) {
  if (!form) return null;
  const items = form.split(/[,\s]*/).filter((c) => /^[WDL]$/.test(c)).slice(0, 5);
  const fr = { W: "V", D: "N", L: "D" } as const;
  return (
    <span className="inline-flex gap-1">
      {items.map((c, i) => (
        <span key={i} className={`grid h-5 w-5 place-items-center rounded-md text-[10px] font-bold text-white ${c === "W" ? "bg-emerald-600" : c === "D" ? "bg-slate-400" : "bg-rose-500"}`}>
          {fr[c as "W" | "D" | "L"]}
        </span>
      ))}
    </span>
  );
}

export function StandingsTable({ rows, highlight, compact, zones = true }: { rows: StandingRow[]; highlight?: number[]; compact?: boolean; zones?: boolean }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm tabular">
        <thead className="text-[11px] uppercase tracking-wider text-muted">
          <tr className="border-b border-line">
            <th className="py-2 pl-4 text-left font-semibold">#</th>
            <th className="text-left font-semibold">Club</th>
            <th className="font-semibold">J</th>
            {!compact && <><th className="font-semibold">V</th><th className="font-semibold">N</th><th className="font-semibold">D</th><th className="hidden font-semibold sm:table-cell">Buts</th></>}
            <th className="font-semibold">Diff</th>
            <th className="pr-2 font-semibold">Pts</th>
            {!compact && <th className="hidden pr-4 text-left font-semibold md:table-cell">Forme</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.team.id} className={`border-b border-line/60 last:border-0 ${highlight?.includes(r.team.id) ? "bg-brand/10" : ""}`}>
              <td className="py-2 pl-4">
                <span className={`inline-block w-6 border-l-2 pl-1.5 ${zones && r.position <= 4 ? "border-accent" : zones && r.position > rows.length - 3 ? "border-rose-500" : "border-transparent"}`}>{r.position}</span>
              </td>
              <td>
                <Link href={`/club/${r.team.id}`} className="flex items-center gap-2 py-0.5 font-medium hover:text-accent">
                  <Crest src={r.team.crest} name={r.team.name} size={20} /><span className="truncate">{r.team.shortName}</span>
                </Link>
              </td>
              <td className="text-center">{r.played}</td>
              {!compact && <><td className="text-center">{r.won}</td><td className="text-center">{r.draw}</td><td className="text-center">{r.lost}</td><td className="hidden text-center sm:table-cell">{r.goalsFor}:{r.goalsAgainst}</td></>}
              <td className="text-center">{r.goalDifference > 0 ? `+${r.goalDifference}` : r.goalDifference}</td>
              <td className="pr-2 text-center font-bold">{r.points}</td>
              {!compact && <td className="hidden pr-4 md:table-cell"><Form form={r.form} /></td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Stat({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) {
  return (
    <div className="rounded-2xl bg-surface-2 p-3.5">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">{label}</div>
      <div className="mt-1 font-display text-xl font-bold tabular">{value ?? "—"}</div>
      {sub && <div className="text-xs text-muted">{sub}</div>}
    </div>
  );
}
