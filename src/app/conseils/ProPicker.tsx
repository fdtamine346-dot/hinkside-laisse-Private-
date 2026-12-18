"use client";
import { useState } from "react";
import { SearchBox, type SearchResult } from "@/components/SearchBox";
import { ProResources, type ProTarget } from "@/components/ProResources";
import { COMPETITION_NAMES } from "./names";

/** Choisir un joueur, un club ou une compétition, puis afficher les contenus de pro correspondants. */
export function ProPicker() {
  const [target, setTarget] = useState<ProTarget | null>(null);
  const pick = (r: SearchResult) => {
    if (r.kind === "player") setTarget({ kind: "player", name: r.name, club: r.sub });
    else if (r.kind === "team") setTarget({ kind: "team", name: r.name });
    else setTarget({ kind: "competition", name: COMPETITION_NAMES[String(r.id)] ?? r.name });
  };
  return (
    <div className="grid content-start gap-4">
      <SearchBox onSelect={pick} placeholder="Un joueur, un club ou une compétition (ex. Mbappé, Arsenal)…" />
      {target ? <ProResources target={target} title={`Conseils de pro : ${target.kind === "match" ? "" : target.name}`} />
        : <p className="rounded-2xl border border-dashed border-line p-6 text-center text-sm text-muted">Choisis un joueur, un club ou une compétition pour voir les articles, vidéos et analyses.</p>}
    </div>
  );
}
