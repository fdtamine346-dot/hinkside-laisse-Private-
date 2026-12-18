// Composition probable ThinkSide.
// Quand aucune composition officielle n'est publiée, on estime un onze à partir de données
// réelles : effectif actuel (postes, numéros), buteurs et passeurs de la saison, absences connues.
// C'est une estimation affichée comme telle, avec son niveau de confiance ; la composition
// officielle la remplace automatiquement dès qu'elle est disponible.

import type { Lineup, LineupPlayer, Scorer, SquadPlayer } from "@/lib/types";
import { age, posGroup, samePlayer } from "@/lib/text";

type Slot = "GK" | "DEF" | "MID" | "ATT";
const FORMATION: Record<Slot, number> = { GK: 1, DEF: 4, MID: 3, ATT: 3 };

/** Sous-poste détaillé quand la source le donne (ex. "Left-Back"), pour placer les joueurs. */
function side(pos?: string) {
  if (!pos) return 1;
  if (/left/i.test(pos)) return 0;
  if (/right/i.test(pos)) return 2;
  return 1;
}

function score(p: SquadPlayer, scorer?: Scorer) {
  let s = 0;
  const n = p.shirtNumber ?? 99;
  if (n <= 11) s += 2; else if (n <= 23) s += 0.6; else if (n >= 30) s -= 0.8; // numéros de titulaires habituels
  if (scorer) s += 1.5 + scorer.goals * 0.35 + (scorer.assists ?? 0) * 0.25 + (scorer.played ?? 0) * 0.12;
  const a = age(p.dateOfBirth);
  if (a !== null) { if (a < 19) s -= 1; else if (a >= 22 && a <= 31) s += 0.4; }
  return s;
}

export function probableLineup(
  teamId: number,
  squad: SquadPlayer[],
  scorers: Scorer[],
  unavailable: string[] = [],
  coach?: string,
): Lineup | null {
  const pool = squad.filter((p) => !unavailable.some((u) => samePlayer(u, p.name)));
  if (pool.length < 11) return null;
  const byId = new Map(scorers.filter((s) => s.team.id === teamId).map((s) => [s.player.id, s]));
  const ranked = (g: Slot) => pool
    .filter((p) => posGroup(p.position) === g)
    .map((p) => ({ p, s: score(p, byId.get(p.id)) }))
    .sort((a, b) => b.s - a.s);

  const chosen = new Set<number>();
  const lines: Record<Slot, SquadPlayer[]> = { GK: [], DEF: [], MID: [], ATT: [] };
  for (const g of ["GK", "DEF", "MID", "ATT"] as Slot[]) {
    for (const { p } of ranked(g)) { if (lines[g].length < FORMATION[g]) { lines[g].push(p); chosen.add(p.id); } }
  }
  // Poste incomplet dans la source : on complète avec les joueurs restants les mieux classés.
  const rest = pool.filter((p) => !chosen.has(p.id) && posGroup(p.position) !== "GK")
    .map((p) => ({ p, s: score(p, byId.get(p.id)) })).sort((a, b) => b.s - a.s);
  for (const g of ["DEF", "MID", "ATT"] as Slot[]) {
    while (lines[g].length < FORMATION[g] && rest.length) { const x = rest.shift()!; lines[g].push(x.p); chosen.add(x.p.id); }
  }
  if (lines.GK.length !== 1 || [...chosen].length < 11) return null;

  // Ordre gauche → droite dans chaque ligne, puis grille "ligne:colonne" pour le terrain.
  const order = (ps: SquadPlayer[]) => [...ps].sort((a, b) => side(a.position) - side(b.position));
  const rows: SquadPlayer[][] = [lines.GK, order(lines.DEF), order(lines.MID), order(lines.ATT)];
  const startXI: LineupPlayer[] = rows.flatMap((row, r) => row.map((p, c) => ({
    id: p.id, name: p.name, number: p.shirtNumber ?? undefined, position: p.position, grid: `${r + 1}:${c + 1}`,
  })));
  const bench: LineupPlayer[] = pool.filter((p) => !chosen.has(p.id))
    .map((p) => ({ p, s: score(p, byId.get(p.id)) })).sort((a, b) => b.s - a.s).slice(0, 9)
    .map(({ p }) => ({ id: p.id, name: p.name, number: p.shirtNumber ?? undefined, position: p.position }));

  // Confiance : plus il y a de signaux réels (buteurs, postes détaillés), plus elle monte. Plafonnée : c'est une estimation.
  const detailed = pool.some((p) => /back|winger|forward|defensive|attacking|centre/i.test(p.position ?? ""));
  const scorerHits = startXI.filter((p) => p.id && byId.has(p.id)).length;
  const confidence = Math.min(0.6, 0.3 + scorerHits * 0.04 + (detailed ? 0.08 : 0));

  return {
    teamId, formation: "4-3-3", coach, startXI, bench,
    status: "probable", confidence, updatedAt: new Date().toISOString(),
    provider: "Estimation ThinkSide (effectif, numéros, buteurs de la saison)",
  };
}
