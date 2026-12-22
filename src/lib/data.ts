import { profileId } from "./performance";
import "server-only";
import { cache } from "react";
import * as fd from "@/lib/providers/football-data";
import * as af from "@/lib/providers/api-football";
import { fromLambdas, involvement, likelyScore, predict, type Prediction } from "@/lib/predict/engine";
import { probableLineup } from "@/lib/predict/lineup";
import { fold, levenshtein } from "@/lib/text";
import type { DataResult, Injury, Lineup, Match, Scorer, Team, Transfer } from "@/lib/types";

/**
 * Couche de services : combine les fournisseurs et applique les règles métier.
 * Les pages n'appellent que ces fonctions.
 */

export const LEAGUE_COMPETITIONS = new Set(["PL", "FL1", "PD", "SA", "BL1", "PPL", "DED", "ELC", "BSA"]);

export const COMPETITION_META: Record<string, { name: string; country: string; order: number }> = {
  CL: { name: "Ligue des champions", country: "Europe", order: 0 },
  PL: { name: "Premier League", country: "Angleterre", order: 1 },
  FL1: { name: "Ligue 1", country: "France", order: 2 },
  PD: { name: "LaLiga", country: "Espagne", order: 3 },
  SA: { name: "Serie A", country: "Italie", order: 4 },
  BL1: { name: "Bundesliga", country: "Allemagne", order: 5 },
  PPL: { name: "Liga Portugal", country: "Portugal", order: 6 },
  DED: { name: "Eredivisie", country: "Pays-Bas", order: 7 },
  ELC: { name: "Championship", country: "Angleterre", order: 8 },
  BSA: { name: "Brasileirão", country: "Brésil", order: 9 },
  EC: { name: "Euro", country: "Europe", order: 10 },
  WC: { name: "Coupe du monde", country: "Monde", order: 11 },
};

export const compName = (code?: string, fallback?: string) => (code && COMPETITION_META[code]?.name) || fallback || code || "";

export const dataStatus = () => ({
  footballData: fd.isConfigured(),
  apiFootball: af.apiFootballEnabled(),
  ai: Boolean(process.env.ANTHROPIC_API_KEY),
  mock: (process.env.FOOTBALL_DATA_BASE_URL || "").includes("localhost"),
});

const iso = (d: Date) => d.toISOString().slice(0, 10);
export function dayRange(offset: number) {
  const d = new Date(); d.setUTCDate(d.getUTCDate() + offset);
  return iso(d);
}

export const getMatchesAround = cache(async (fromOffset: number, toOffset: number) =>
  fd.getMatchesByDate(dayRange(fromOffset), dayRange(toOffset)));

/**
 * Bloc de 9 jours contenant le jour demandé (l'API limite chaque appel à 10 jours).
 * Tous les jours d'un même bloc partagent une seule requête en cache : passer
 * d'aujourd'hui à demain ou à hier est instantané. Le bloc 0 (-4 à +4) est celui de l'accueil.
 */
export function blockOf(day: number) {
  const start = Math.floor((day + 4) / 9) * 9 - 4;
  return [start, start + 9] as const; // dateTo exclue par l'API
}
export const getMatchesForDay = cache(async (day: number) => {
  const [a, b] = blockOf(day);
  return getMatchesAround(a, b);
});

export const isLive = (m: Match) => m.status === "IN_PLAY" || m.status === "PAUSED";
export const isFinished = (m: Match) => m.status === "FINISHED" || m.status === "AWARDED";

export function sortByCompetition(matches: Match[]) {
  const o = (m: Match) => COMPETITION_META[m.competition.code]?.order ?? 99;
  return [...matches].sort((a, b) => o(a) - o(b) || a.utcDate.localeCompare(b.utcDate));
}

/** Match complet : football-data.org + enrichissement API-Football si disponible. */
export const getMatchFull = cache(async (id: number) => {
  const r = await fd.getMatch(id);
  if (!r.ok) return r;
  const match = r.data;
  let injuries: Injury[] = [];
  let stats: af.TeamStat[] = [];
  const enrichedBy: string[] = [];
  if (af.apiFootballEnabled()) {
    const fx = await af.findFixtureId(match.utcDate, match.home.name, match.away.name);
    if (fx) {
      const sides = { home: match.home, away: match.away };
      const [lineups, events, inj, st] = await Promise.all([af.getLineups(fx, sides, isLive(match) ? 600 : isFinished(match) ? 86400 : 0), af.getEvents(fx, sides), af.getFixtureInjuries(fx, sides), af.getStatistics(fx, match.home.name)]);
      if (lineups.length) { await Promise.all(lineups.map(async l => {
        const existing = match.lineups.find(t => t.teamId === l.teamId);
        const team = existing ? null : await fd.getTeam(l.teamId);
        const squad = existing ? [...existing.startXI, ...existing.bench] : team?.ok ? team.data.squad : [];
        for (const p of [...l.startXI, ...l.bench]) p.id = profileId(p.name, squad);
      }));
      match.lineups = [...lineups, ...match.lineups.filter(t => !lineups.some(l => t.teamId === l.teamId))]; enrichedBy.push("compositions"); }
      if (events.length) { match.events = events; enrichedBy.push("événements"); }
      injuries = inj; stats = st;
    }
  }
  return { ok: true as const, data: { match, injuries, stats, enrichedBy } };
});

/** Prédiction ThinkPredict pour un match de championnat. */
export async function getPrediction(match: Match): Promise<DataResult<Prediction>> {
  if (!LEAGUE_COMPETITIONS.has(match.competition.code)) {
    return { ok: false, reason: "plan_restricted", message: "Le modèle v1 couvre les matchs de championnat. Les coupes européennes demandent un modèle inter-ligues (prévu en v2)." };
  }
  const s = await fd.getStandings(match.competition.code);
  if (!s.ok) return s;
  const find = (rows: typeof s.data.total, id: number) => rows.find((r) => r.team.id === id);
  const H = find(s.data.home, match.home.id), A = find(s.data.away, match.away.id);
  if (!H || !A) return { ok: false, reason: "not_found", message: "Classements domicile/extérieur indisponibles pour ces équipes." };
  try {
    return {
      ok: true,
      data: predict({
        homeName: match.home.shortName, awayName: match.away.shortName,
        homeAtHome: H, awayAway: A, leagueHome: s.data.home, leagueAway: s.data.away,
        homeTotal: find(s.data.total, match.home.id), awayTotal: find(s.data.total, match.away.id),
      }),
    };
  } catch (e) {
    return { ok: false, reason: "not_found", message: (e as Error).message };
  }
}

/** Page club : fiche + calendrier + enrichissements. */
export const getTeamFull = cache(async (id: number) => {
  const t = await fd.getTeam(id);
  if (!t.ok) return t;
  const team: Team = t.data;
  const [matches, photos] = await Promise.all([
    fd.getTeamMatches(id),
    af.apiFootballEnabled() ? af.getSquadPhotos(team.name) : Promise.resolve(new Map()),
  ]);
  for (const p of team.squad) p.photo = af.matchPhoto(photos, p.name);
  let transfers: Transfer[] = [], injuries: Injury[] = [];
  if (af.apiFootballEnabled()) {
    const season = new Date().getUTCMonth() >= 6 ? new Date().getUTCFullYear() : new Date().getUTCFullYear() - 1;
    [transfers, injuries] = await Promise.all([af.getTeamTransfers(team.name, team), af.getTeamInjuries(team.name, team, season)]);
  }
  const league = team.competitions.find((c) => LEAGUE_COMPETITIONS.has(c.code));
  const standings = league ? await fd.getStandings(league.code) : null;
  return {
    ok: true as const,
    data: { team, matches: matches.ok ? matches.data : [], matchesError: matches.ok ? null : matches.message, transfers, injuries, league, standings: standings?.ok ? standings.data : null },
  };
});

// ---------- Index de recherche ----------
export type SearchItem = {
  kind: "player" | "team" | "competition";
  id: number | string;
  name: string;
  sub: string; // club, pays…
  crest?: string;
  teamId?: number;
  position?: string;
  nationality?: string;
  league?:string;
  key: string; // nom normalisé
};

let indexCache: { at: number; items: SearchItem[]; partial: boolean } | null = null;

let building:ReturnType<typeof buildIndex>|undefined;
export function getSearchIndex(){
  return building??=buildIndex().finally(()=>{building=undefined});
}
async function buildIndex() {
  if (indexCache && Date.now() - indexCache.at < 12 * 3600_000) return indexCache;
  const items: SearchItem[] = Object.entries(COMPETITION_META).map(([code, m]) => ({
    kind: "competition", id: code, name: m.name, sub: m.country, key: fold(`${m.name} ${code}`),
  }));
  let partial = false;
  const queue=[...fd.DOMESTIC_FOR_INDEX];
  async function worker(){
  while(queue.length){
    const code=queue.shift()!;
    const r = await fd.getCompetitionTeams(code);
    if (!r.ok) { partial = true; continue; }
    for (const t of r.data.teams) {
      items.push({ kind: "team", id: t.id, name: t.name, sub: compName(code, r.data.competition.name), crest: t.crest, key: fold(`${t.name} ${t.shortName} ${t.tla ?? ""}`) });
      for (const p of t.squad) {
        items.push({ kind: "player", league:code, id: p.id, name: p.name, sub: t.shortName, crest: t.crest, teamId: t.id, position: p.position, nationality: p.nationality, key: fold(p.name) });
      }
    }
  }
  }
  await Promise.all([worker(),worker(),worker()]);
  // Un index incomplet n'est gardé que 60 secondes, pour réessayer rapidement.
  indexCache = { at: partial ? Date.now() - 12 * 3600_000 + 60_000 : Date.now(), items, partial };
  return indexCache;
}

export function indexedLeague(id:number,team?:number){
 return indexCache?.items.find(i=>i.kind==="player"&&i.id===id&&(!team||team===i.teamId))?.league;
}
export function searchItems(items: SearchItem[], q: string, kinds?: SearchItem["kind"][], limit = 12) {
  const query = fold(q).replace(/[^a-z0-9 ]/g, " ").trim();
  if (query.length < 2) return [];
  const terms = query.split(/\s+/);
  const scored: { item: SearchItem; s: number }[] = [];
  for (const item of items) {
    if (kinds && !kinds.includes(item.kind)) continue;
    const words = item.key.split(/[\s-]+/);
    let s = 0;
    for (const t of terms) {
      if (item.key.startsWith(t)) s += 6;
      else if (words.some((w) => w.startsWith(t))) s += 5;
      else if (item.key.includes(t)) s += 3;
      else if (t.length >= 4 && words.some((w) => levenshtein(w, t, 2) <= (t.length > 6 ? 2 : 1))) s += 2;
      else { s = 0; break; }
    }
    if (s > 0) scored.push({ item, s: s + (item.kind === "team" ? 1.5 : item.kind === "competition" ? 1 : 0) });
  }
  return scored.sort((a, b) => b.s - a.s || a.item.name.length - b.item.name.length).slice(0, limit).map((x) => x.item);
}


/**
 * Compositions d'un match : officielles si publiées, sinon compositions probables ThinkSide
 * (estimation affichée comme telle). Appels mis en cache : effectifs 24 h, buteurs 1 h.
 */
export const getMatchLineups = cache(async (match: Match, injuries: Injury[] = []) => {
  const official = new Map(match.lineups.filter((l) => l.status === "official").map((l) => [l.teamId, l]));
  const scorersR = LEAGUE_COMPETITIONS.has(match.competition.code) || match.competition.code === "CL"
    ? await fd.getAllScorers(match.competition.code) : null;
  const scorers: Scorer[] = scorersR?.ok ? scorersR.data : [];
  // Joueur mis en avant pour chaque équipe : meilleur buteur du club dans cette compétition, sinon un attaquant titulaire.
  const featured = (teamId: number, l: Lineup | null) => {
    const top = scorers.filter((x) => x.team.id === teamId).sort((a, b) => b.goals - a.goals)[0];
    if (top) return { id: top.player.id, name: top.player.name, goals: top.goals };
    const att = l?.startXI.filter((p) => /forward|winger|offence|attack/i.test(p.position ?? "")) ?? [];
    const p = att[0] ?? l?.startXI.at(-1);
    return p ? { id: p.id, name: p.name, goals: null } : null;
  };
  if (official.size === 2) {
    const home = official.get(match.home.id)!, away = official.get(match.away.id)!;
    return { home, away, official: true, featured: { home: featured(match.home.id, home), away: featured(match.away.id, away) } };
  }
  const build = async (teamId: number): Promise<Lineup | null> => {
    if (official.has(teamId)) return official.get(teamId)!;
    if (!teamId) return null;
    const t = await fd.getTeam(teamId);
    if (!t.ok) return null;
    const out = injuries.filter((i) => i.team.id === teamId && i.type === "Missing Fixture").map((i) => i.player);
    return probableLineup(teamId, t.data.squad, scorers, out, t.data.coach?.name);
  };
  const [home, away] = await Promise.all([build(match.home.id), build(match.away.id)]);
  return { home, away, official: false, featured: { home: featured(match.home.id, home), away: featured(match.away.id, away) } };
});


// ---------- Pronostic complet d'un match : gagnant, buteurs, passeurs ----------
export type PlayerOdds = { id?: number; name: string; teamId: number; p: number; starter: boolean };
export type Forecast = {
  pHome: number; pDraw: number; pAway: number; lambdaHome: number; lambdaAway: number;
  topScore: { home: number; away: number; p: number };
  scorers: PlayerOdds[]; assisters: PlayerOdds[];
  /** Listes complètes (tous les buteurs / passeurs de la saison encore disponibles), pour l'onglet Probabilités. */
  allScorers: PlayerOdds[]; allAssisters: PlayerOdds[];
  method: string; lineups: "official" | "probable" | "none";
};

/** Championnat national d'un club (pour ses statistiques de saison). */
async function domestic(teamId: number) {
  const t = await fd.getTeam(teamId);
  if (!t.ok) return null;
  const league = t.data.competitions.find((c) => LEAGUE_COMPETITIONS.has(c.code));
  if (!league) return { team: t.data, league: null, row: null, scorers: [] as Scorer[] };
  const [st, sc] = await Promise.all([fd.getStandings(league.code), fd.getAllScorers(league.code)]);
  const row = st.ok ? st.data.total.find((r) => r.team.id === teamId) ?? null : null;
  return { team: t.data, league, row, scorers: sc.ok ? sc.data.filter((x) => x.team.id === teamId) : [] };
}

export const getForecast = cache(async (match: Match, injuries: Injury[] = []): Promise<DataResult<Forecast>> => {
  const [H, A] = await Promise.all([domestic(match.home.id), domestic(match.away.id)]);
  if (!H || !A) return { ok: false, reason: "not_found", message: "Données des équipes indisponibles pour ce pronostic." };

  // 1) Gagnant : modèle de championnat si possible, sinon modèle de coupe (forces de chaque club dans son championnat).
  let base: ReturnType<typeof fromLambdas> | null = null;
  let method = "";
  const league = await getPrediction(match);
  if (league.ok) {
    base = { pHome: league.data.pHome, pDraw: league.data.pDraw, pAway: league.data.pAway, lambdaHome: league.data.lambdaHome, lambdaAway: league.data.lambdaAway, topScores: league.data.topScores };
    method = league.data.model;
  } else if (H.row?.played && A.row?.played) {
    const att = (r: NonNullable<typeof H.row>) => r.goalsFor / r.played, def = (r: NonNullable<typeof H.row>) => r.goalsAgainst / r.played;
    const lh = Math.max(0.2, ((att(H.row) + def(A.row)) / 2) * 1.08);
    const la = Math.max(0.2, ((att(A.row) + def(H.row)) / 2) * 0.92);
    base = fromLambdas(lh, la);
    method = "Poisson : attaque et défense de chaque club dans son championnat, avantage du terrain";
  }
  if (!base) return { ok: false, reason: "not_found", message: "Pas encore assez de matchs joués pour un pronostic fiable." };

  // 2) Buteurs et passeurs : part de chaque joueur dans les buts / passes de son club, titulaires probables privilégiés.
  const lineups = await getMatchLineups(match, injuries);
  const starters = new Set([...(lineups.home?.startXI ?? []), ...(lineups.away?.startXI ?? [])].map((p) => p.id));
  const out = new Set(injuries.filter((i) => i.type === "Missing Fixture").map((i) => i.player));
  const players = (side: typeof H, lambda: number, teamId: number, kind: "goals" | "assists") =>
    side.scorers.filter((x) => !out.has(x.player.name) && (kind === "goals" ? x.goals : x.assists ?? 0) > 0).map((x): PlayerOdds => {
      const starter = starters.size ? starters.has(x.player.id) : true;
      return { id: x.player.id, name: x.player.name, teamId, starter, p: involvement(lambda, kind === "goals" ? x.goals : x.assists ?? 0, side.row?.goalsFor ?? x.goals, starter) };
    });
  const sorted = (a: PlayerOdds[]) => a.sort((x, y) => y.p - x.p);
  const top = (a: PlayerOdds[]) => sorted(a).slice(0, 6);
  const allScorers = sorted([...players(H, base.lambdaHome, match.home.id, "goals"), ...players(A, base.lambdaAway, match.away.id, "goals")]);
  const allAssisters = sorted([...players(H, base.lambdaHome, match.home.id, "assists"), ...players(A, base.lambdaAway, match.away.id, "assists")]);
  return {
    ok: true,
    data: {
      pHome: base.pHome, pDraw: base.pDraw, pAway: base.pAway, lambdaHome: base.lambdaHome, lambdaAway: base.lambdaAway,
      topScore: likelyScore(base.lambdaHome, base.lambdaAway),
      scorers: top([...players(H, base.lambdaHome, match.home.id, "goals"), ...players(A, base.lambdaAway, match.away.id, "goals")]),
      assisters: top([...players(H, base.lambdaHome, match.home.id, "assists"), ...players(A, base.lambdaAway, match.away.id, "assists")]),
      allScorers, allAssisters,
      method, lineups: lineups.official ? "official" : lineups.home || lineups.away ? "probable" : "none",
    },
  };
});
