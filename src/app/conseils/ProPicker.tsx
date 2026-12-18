"use client";
import { useState } from "react";
import { SearchBox, type SearchResult } from "@/components/SearchBox";
import { ProResources, type ProTarget } from "@/components/ProResources";
import { Crest } from "@/components/media";
import { COMPETITION_NAMES } from "./names";

export type Suggestions = {
  players: { name: string; club: string; crest?: string; goals: number }[];
  clubs: { name: string; crest?: string }[];
};

/** Choisir un joueur, un club ou une compétition (recherche ou suggestion), puis afficher les contenus de pro. */
export function ProPicker({ suggestions }: { suggestions: Suggestions }) {
  const [target, setTarget] = useState<ProTarget | null>(null);
  const pick = (r: SearchResult) => {
    if (r.kind === "player") setTarget({ kind: "player", name: r.name, club: r.sub });
    else if (r.kind === "team") setTarget({ kind: "team", name: r.name });
    else setTarget({ kind: "competition", name: COMPETITION_NAMES[String(r.id)] ?? r.name });
  };
  const chip = "flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-sm hover:border-accent";
  const label = target ? (target.kind === "match" ? `${target.home} – ${target.away}` : target.name) : "";
  return (
    <div className="grid content-start gap-4">
      <SearchBox onSelect={pick} placeholder="Un joueur, un club ou une compétition (ex. Mbappé, Arsenal)…" />
      <div className="grid gap-3">
        {suggestions.players.length > 0 && (
          <div><div className="mb-1.5 text-[11px] font-bold uppercase tracking-[.12em] text-muted">Joueurs en forme</div>
            <div className="flex flex-wrap gap-2">{suggestions.players.map((p) => (
              <button key={p.name} className={chip} onClick={() => setTarget({ kind: "player", name: p.name, club: p.club })}>
                <Crest src={p.crest} name={p.club} size={16} />{p.name}<span className="text-xs text-muted">{p.goals} buts</span>
              </button>))}</div></div>
        )}
        {suggestions.clubs.length > 0 && (
          <div><div className="mb-1.5 text-[11px] font-bold uppercase tracking-[.12em] text-muted">Clubs</div>
            <div className="flex flex-wrap gap-2">{suggestions.clubs.map((c) => (
              <button key={c.name} className={chip} onClick={() => setTarget({ kind: "team", name: c.name })}><Crest src={c.crest} name={c.name} size={16} />{c.name}</button>))}</div></div>
        )}
        <div><div className="mb-1.5 text-[11px] font-bold uppercase tracking-[.12em] text-muted">Compétitions</div>
          <div className="flex flex-wrap gap-2">{["CL", "PL", "FL1", "PD", "SA", "BL1"].map((c) => (
            <button key={c} className={chip} onClick={() => setTarget({ kind: "competition", name: COMPETITION_NAMES[c] })}>{COMPETITION_NAMES[c]}</button>))}</div></div>
      </div>
      {target ? <ProResources target={target} title={`Conseils de pro : ${label}`} />
        : <p className="rounded-2xl border border-dashed border-line p-6 text-center text-sm text-muted">Choisis un joueur, un club ou une compétition pour voir les articles, vidéos, analyses et statistiques.</p>}
    </div>
  );
}
