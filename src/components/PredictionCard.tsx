import type { Prediction } from "@/lib/predict/engine";
import type { TeamRef } from "@/lib/types";
import { Crest } from "./media";
import { LocalTime } from "./LocalTime";
import { BrainCircuit, TrendingUp, TrendingDown, Minus } from "lucide-react";

const pc = (x: number) => `${Math.round(x * 100)} %`;

export function PredictionCard({ p, home, away, compact }: { p: Prediction; home: TeamRef; away: TeamRef; compact?: boolean }) {
  return (
    <div className="card p-5">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2"><BrainCircuit size={18} className="text-accent" /><span className="section-title">ThinkPredict</span></div>
        <span className={`chip ${p.confidence === "bonne" ? "!bg-brand/20 !text-brand-deep" : p.confidence === "faible" ? "!bg-amber-100 !text-amber-800" : ""}`}>Confiance {p.confidence}</span>
      </div>
      <div className="grid grid-cols-3 gap-2 text-center">
        {[{ t: home, v: p.pHome, l: "Victoire" }, { t: null, v: p.pDraw, l: "Nul" }, { t: away, v: p.pAway, l: "Victoire" }].map((x, i) => (
          <div key={i} className="rounded-2xl bg-surface-2 p-3">
            <div className="flex h-7 items-center justify-center">{x.t ? <Crest src={x.t.crest} name={x.t.name} size={26} /> : <span className="text-xs font-semibold text-muted">—</span>}</div>
            <div className="mt-1 font-display text-2xl font-bold tabular">{pc(x.v)}</div>
            <div className="text-xs text-muted">{x.l}{x.t ? ` ${x.t.shortName}` : ""}</div>
          </div>
        ))}
      </div>
      <div className="mt-3 flex h-2 overflow-hidden rounded-full">
        <div className="bg-accent" style={{ width: pc(p.pHome) }} /><div className="bg-slate-300" style={{ width: pc(p.pDraw) }} /><div className="bg-night dark:bg-white" style={{ width: pc(p.pAway) }} />
      </div>
      {!compact && (
        <>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Mini label="Buts attendus" value={p.expectedGoals.toFixed(1)} sub={`${p.lambdaHome.toFixed(2)} – ${p.lambdaAway.toFixed(2)}`} />
            <Mini label="Plus de 2,5 buts" value={pc(p.over25)} />
            <Mini label="Les deux marquent" value={pc(p.btts)} />
            <Mini label="Échantillon" value={`${p.sample} m.`} sub="dom./ext." />
          </div>
          <div className="mt-5">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">Scores exacts les plus fréquents</div>
            <div className="flex flex-wrap gap-2">
              {p.topScores.map((s) => (
                <span key={`${s.home}-${s.away}`} className="rounded-xl border border-line px-3 py-1.5 text-sm font-semibold tabular">{s.home}–{s.away} <span className="font-normal text-muted">{pc(s.p)}</span></span>
              ))}
            </div>
          </div>
          <div className="mt-5">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">Pourquoi ce résultat</div>
            <ul className="grid gap-2">
              {p.factors.map((f) => (
                <li key={f.label} className="flex gap-3 rounded-xl bg-surface-2 p-3 text-sm">
                  {f.side === "home" ? <TrendingUp size={16} className="mt-0.5 shrink-0 text-accent" /> : f.side === "away" ? <TrendingDown size={16} className="mt-0.5 shrink-0 text-ink-2" /> : <Minus size={16} className="mt-0.5 shrink-0 text-muted" />}
                  <div><div className="font-semibold">{f.label} <span className="font-normal text-muted">· {f.impact}</span></div><div className="text-[13px] text-ink-2">{f.detail}</div></div>
                </li>
              ))}
            </ul>
          </div>
          <p className="mt-4 text-[11px] leading-relaxed text-muted">
            Modèle : {p.model}. Calculé <LocalTime iso={p.computedAt} mode="datetime" />. Ne prend pas encore en compte les absences,
            la météo ni l&apos;arbitre. Une probabilité n&apos;est jamais une certitude.
          </p>
        </>
      )}
    </div>
  );
}

function Mini({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return <div className="rounded-xl border border-line p-3"><div className="text-[11px] text-muted">{label}</div><div className="font-display text-lg font-bold tabular">{value}</div>{sub && <div className="text-[11px] text-muted tabular">{sub}</div>}</div>;
}
