import "server-only";
import { unstable_cache } from "next/cache";
import type {
  CompetitionRef, DataResult, Match, MatchEvent, MatchStatus, Lineup, Person, Scorer,
  SquadPlayer, StandingRow, Standings, Team, TeamRef,
} from "@/lib/types";

/**
 * Adaptateur football-data.org (API v4).
 * Offre gratuite : 12 compétitions majeures, saison en cours, 10 requêtes/minute.
 * La clé reste côté serveur (variable FOOTBALL_DATA_KEY), jamais dans le navigateur.
 */

const PROVIDER = "football-data.org";
const BASE = process.env.FOOTBALL_DATA_BASE_URL || "https://api.football-data.org/v4";
const KEY = process.env.FOOTBALL_DATA_KEY;
const PER_MIN = Number(process.env.FOOTBALL_DATA_RATE_PER_MIN || 10);

export const FREE_COMPETITIONS = ["PL", "FL1", "PD", "SA", "BL1", "CL", "PPL", "DED", "ELC", "BSA", "EC", "WC"] as const;
export const DOMESTIC_FOR_INDEX = ["PL", "FL1", "PD", "SA", "BL1", "PPL", "DED", "ELC", "BSA"] as const;

export function isConfigured() {
  return Boolean(KEY) || BASE.includes("localhost") || BASE.includes("127.0.0.1");
}

// --- Limiteur de débit (fenêtre glissante d'une minute, par instance serveur) ---
const stamps: number[] = [];
async function throttle() {
  for (;;) {
    const now = Date.now();
    while (stamps.length && now - stamps[0] > 60_000) stamps.shift();
    if (stamps.length < PER_MIN) { stamps.push(now); return; }
    const wait = 60_000 - (now - stamps[0]) + 50;
    if (wait > 500) throw new RateLimited();
    await new Promise((r) => setTimeout(r, wait));
  }
}
class RateLimited extends Error {}

class UpstreamError extends Error {
  constructor(public reason: "rate_limited" | "not_found" | "plan_restricted" | "upstream_error", message: string) { super(message); }
}

async function fetchOnce(path: string): Promise<unknown> {
  await throttle();
  const call = () => fetch(`${BASE}${path}`, { signal:AbortSignal.timeout(5500), headers: KEY ? { "X-Auth-Token": KEY } : {}, cache: "no-store" });
  let res = await call();
  // Limite atteinte : on attend la remise à zéro annoncée par l'API, une seule fois.
  if (res.status === 429) {
    const reset = Number(res.headers.get("X-RequestCounter-Reset") || 10);
    if (reset === 0) { await new Promise((r) => setTimeout(r, (reset + 1) * 1000)); res = await call(); }
  }
  if (res.status === 429) throw new UpstreamError("rate_limited", "Limite de requêtes atteinte, réessayez dans une minute.");
  if (res.status === 403) throw new UpstreamError("plan_restricted", "Donnée non incluse dans l'offre actuelle du fournisseur.");
  if (res.status === 404) throw new UpstreamError("not_found", "Élément introuvable.");
  if (!res.ok) throw new UpstreamError("upstream_error", `Fournisseur indisponible (HTTP ${res.status}).`);
  return res.json();
}

// Cache partagé entre visiteurs (Vercel Data Cache) : seules les réponses réussies sont gardées,
// et une donnée expirée continue d'être servie pendant son actualisation en arrière-plan.
const cachedFns = new Map<string, () => Promise<unknown>>();
const inflight = new Map<string, Promise<unknown>>();
const lastGood = new Map<string, unknown>();

function cachedFetch(path: string, revalidate: number) {
  let fn = cachedFns.get(path);
  if (!fn) {
    const created = unstable_cache(() => fetchOnce(path), ["football-data", path], { revalidate, tags: ["football-data"] });
    cachedFns.set(path, created);
    fn = created;
  }
  return fn();
}

async function get<T>(path: string, revalidate: number): Promise<DataResult<T>> {
  if (!isConfigured()) {
    return { ok: false, reason: "not_configured", message: "Clé football-data.org absente (FOOTBALL_DATA_KEY)." };
  }
  try {
    // Une seule requête à la fois pour une même adresse, même si plusieurs pages la demandent.
    let p = inflight.get(path);
    if (!p) { p = cachedFetch(path, revalidate).finally(() => inflight.delete(path)); inflight.set(path, p); }
    const data = await p;
    lastGood.set(path, data);
    return { ok: true, data: data as T };
  } catch (e) {
    // En cas d'échec, on préfère une donnée récente déjà connue à un message d'erreur.
    if (lastGood.has(path)) return { ok: true, data: lastGood.get(path) as T };
    if (e instanceof UpstreamError) return { ok: false, reason: e.reason, message: e.message };
    if (e instanceof RateLimited) return { ok: false, reason: "rate_limited", message: "Beaucoup de visiteurs en même temps, réessayez dans un instant." };
    console.error("[football-data]", path, e);
    return { ok: false, reason: "upstream_error", message: "Impossible de joindre le fournisseur de données." };
  }
}

function map<A, B>(r: DataResult<A>, fn: (a: A) => B): DataResult<B> {
  return r.ok ? { ok: true, data: fn(r.data) } : r;
}

const src = () => ({ provider: PROVIDER, fetchedAt: new Date().toISOString() });

// ---------- Normalisation ----------
/* eslint-disable @typescript-eslint/no-explicit-any */
const team = (t: any): TeamRef => ({
  id: t?.id ?? 0,
  name: t?.name ?? "Équipe à déterminer",
  shortName: t?.shortName || t?.name || "À déterminer",
  tla: t?.tla ?? undefined,
  crest: t?.crest ?? undefined,
});

const comp = (c: any, area?: any): CompetitionRef => ({
  id: c?.id, code: c?.code, name: c?.name, emblem: c?.emblem ?? undefined,
  area: area?.name, areaFlag: area?.flag ?? undefined,
});

function events(m: any): MatchEvent[] {
  const ev: MatchEvent[] = [];
  for (const g of m.goals ?? []) {
    ev.push({
      minute: g.minute, extra: g.injuryTime, teamId: g.team?.id,
      type: g.type === "OWN" ? "OWN_GOAL" : g.type === "PENALTY" ? "PENALTY" : "GOAL",
      player: g.scorer?.name, playerId: g.scorer?.id, related: g.assist?.name,
    });
  }
  for (const b of m.bookings ?? []) {
    ev.push({ minute: b.minute, teamId: b.team?.id, type: b.card === "YELLOW" ? "YELLOW" : "RED", player: b.player?.name, playerId: b.player?.id });
  }
  for (const s of m.substitutions ?? []) {
    ev.push({ minute: s.minute, teamId: s.team?.id, type: "SUB", player: s.playerIn?.name, playerId: s.playerIn?.id, related: s.playerOut?.name });
  }
  return ev.sort((a, b) => (a.minute ?? 0) - (b.minute ?? 0));
}

function lineup(side: any, fetchedAt: string): Lineup | null {
  if (!side?.lineup?.length) return null;
  return {
    teamId: side.id,
    formation: side.formation ?? undefined,
    coach: side.coach?.name,
    startXI: side.lineup.map((p: any) => ({ id: p.id, name: p.name, number: p.shirtNumber, position: p.position })),
    bench: (side.bench ?? []).map((p: any) => ({ id: p.id, name: p.name, number: p.shirtNumber, position: p.position })),
    status: "official",
    updatedAt: fetchedAt,
    provider: PROVIDER,
  };
}

export function normalizeMatch(m: any): Match {
  const s = src();
  const ft = m.score?.fullTime ?? {};
  const ht = m.score?.halfTime ?? {};
  const pens = m.score?.penalties ?? {};
  const ref = (m.referees ?? []).find((r: any) => r.type === "REFEREE") ?? m.referees?.[0];
  return {
    id: m.id,
    utcDate: m.utcDate,
    status: m.status as MatchStatus,
    minute: m.minute ?? null,
    matchday: m.matchday,
    stage: m.stage,
    competition: comp(m.competition, m.area),
    home: team(m.homeTeam),
    away: team(m.awayTeam),
    score: {
      home: ft.home ?? null, away: ft.away ?? null,
      halfHome: ht.home ?? null, halfAway: ht.away ?? null,
      duration: m.score?.duration, penHome: pens.home ?? null, penAway: pens.away ?? null,
    },
    venue: m.venue ?? undefined,
    referee: ref?.name,
    events: events(m),
    lineups: [lineup(m.homeTeam, s.fetchedAt), lineup(m.awayTeam, s.fetchedAt)].filter(Boolean) as Lineup[],
    source: s,
  };
}

const row = (r: any): StandingRow => ({
  position: r.position, team: team(r.team), played: r.playedGames, won: r.won, draw: r.draw, lost: r.lost,
  goalsFor: r.goalsFor, goalsAgainst: r.goalsAgainst, goalDifference: r.goalDifference, points: r.points,
  form: r.form ?? undefined,
});

// ---------- Requêtes publiques ----------
const LIVE = 60; // secondes de cache pour les données de match
const DAY = 86_400;

export async function getMatchesByDate(dateFrom: string, dateTo: string) {
  const r = await get<any>(`/matches?dateFrom=${dateFrom}&dateTo=${dateTo}`, LIVE);
  return map(r, (d) => (d.matches ?? []).map(normalizeMatch) as Match[]);
}

export async function getMatch(id: number) {
  const r = await get<any>(`/matches/${id}`, LIVE);
  return map(r, (d) => normalizeMatch(d));
}

export async function getHeadToHead(id: number, limit = 8) {
  const r = await get<any>(`/matches/${id}/head2head?limit=${limit}`, DAY);
  return map(r, (d) => (d.matches ?? []).map(normalizeMatch) as Match[]);
}

export async function getStandings(code: string) {
  const r = await get<any>(`/competitions/${code}/standings`, 600);
  return map(r, (d): Standings => {
    const all = d.standings ?? [];
    // Tolérant : certaines réponses n'ont pas de tableau HOME/AWAY ou marquent le groupe différemment.
    const withRows = (x: any) => Array.isArray(x?.table) && x.table.length > 0;
    const single = all.filter((x: any) => !x.group || x.group === "null" || all.filter((y: any) => y.type === x.type).length === 1);
    const pick = (type: string) => {
      const t = single.find((x: any) => x.type === type && withRows(x)) ?? (type === "TOTAL" ? all.find((x: any) => withRows(x) && (!x.type || x.type === "TOTAL")) : undefined);
      return (t?.table ?? []).filter((r: any) => r?.team).map(row);
    };
    const groups = all.filter((s: any) => s.type === "TOTAL" && s.group && s.group !== "null" && all.filter((y: any) => y.type === "TOTAL").length > 1)
      .map((s: any) => ({ name: String(s.group).replace("GROUP_", "Groupe "), rows: s.table.map(row) }));
    return {
      competition: comp(d.competition, d.area),
      season: d.season?.startDate ? `${d.season.startDate.slice(0, 4)}-${d.season.endDate?.slice(2, 4)}` : undefined,
      total: pick("TOTAL"), home: pick("HOME"), away: pick("AWAY"),
      groups: groups.length ? groups : undefined,
      source: src(),
    };
  });
}

export async function getScorers(code: string, limit = 20) {
  const r = await get<any>(`/competitions/${code}/scorers?limit=${limit}`, 3600);
  return map(r, (d) => (d.scorers ?? []).map((s: any): Scorer => ({
    player: { id: s.player?.id, name: s.player?.name, nationality: s.player?.nationality, position: s.player?.section ?? s.player?.position },
    team: team(s.team), played: s.playedMatches ?? null, goals: s.goals ?? 0, assists: s.assists ?? null, penalties: s.penalties ?? null,
  })) as Scorer[]);
}

/**
 * Classement des buteurs le plus complet possible (une seule requête partagée en cache par compétition).
 * `complete` = la source a renvoyé moins de joueurs que demandé, donc tous les buteurs de la saison y figurent.
 */
export const ALL_SCORERS = 400;
export async function getAllScorers(code: string) {
  const r = await getScorers(code, ALL_SCORERS);
  if (r.ok) return { ...r, complete: r.data.length < ALL_SCORERS };
  if(r.reason==="rate_limited")return {...r,complete:false};
  const small = await getScorers(code, 100);
  return small.ok ? { ...small, complete: small.data.length < 100 } : { ...small, complete: false };
}

export async function getCompetitionMatches(code: string, params = "") {
  const r = await get<any>(`/competitions/${code}/matches${params}`, 300);
  return map(r, (d) => (d.matches ?? []).map(normalizeMatch) as Match[]);
}

const squadPlayer = (p: any): SquadPlayer => ({
  id: p.id, name: p.name, position: p.position ?? undefined, dateOfBirth: p.dateOfBirth ?? undefined,
  nationality: p.nationality ?? undefined, shirtNumber: p.shirtNumber ?? null,
});

function normalizeTeam(t: any): Team {
  return {
    ...team(t),
    founded: t.founded ?? null, venue: t.venue ?? undefined, address: t.address ?? undefined,
    website: t.website ?? undefined, clubColors: t.clubColors ?? undefined, area: t.area?.name,
    coach: t.coach?.name ? { id: t.coach.id, name: t.coach.name, nationality: t.coach.nationality } : null,
    squad: (t.squad ?? []).map(squadPlayer),
    competitions: (t.runningCompetitions ?? []).map((c: any) => comp(c)),
    source: src(),
  };
}

export async function getTeam(id: number) {
  const r = await get<any>(`/teams/${id}`, DAY);
  return map(r, normalizeTeam);
}

export async function getTeamMatches(id: number, params = "") {
  const r = await get<any>(`/teams/${id}/matches${params}`, 300);
  return map(r, (d) => (d.matches ?? []).map(normalizeMatch) as Match[]);
}

export async function getCompetitionTeams(code: string) {
  const r = await get<any>(`/competitions/${code}/teams`, DAY);
  return map(r, (d) => ({ competition: comp(d.competition, d.area), teams: (d.teams ?? []).map(normalizeTeam) as Team[] }));
}

export async function getPerson(id: number) {
  const r = await get<any>(`/persons/${id}`, DAY);
  return map(r, (p): Person => ({
    id: p.id, name: p.name, firstName: p.firstName ?? undefined, lastName: p.lastName ?? undefined,
    dateOfBirth: p.dateOfBirth ?? undefined, nationality: p.nationality ?? undefined,
    position: p.position ?? undefined, section: p.section ?? undefined, shirtNumber: p.shirtNumber ?? null,
    currentTeam: p.currentTeam ? {
      ...team(p.currentTeam), area: p.currentTeam.area?.name,
      contractStart: p.currentTeam.contract?.start ?? undefined, contractUntil: p.currentTeam.contract?.until ?? undefined,
    } : null,
    source: src(),
  }));
}

export async function getPersonMatches(id: number, limit = 10, season?: {from: string; until: string; code?: string}) {
  const params = new URLSearchParams({ limit: String(limit) });
  if (season) {
    params.set("dateFrom", season.from);
    params.set("dateTo", season.until);
    if (season.code) params.set("competitions", season.code);
  }
  const r = await get<any>(`/persons/${id}/matches?${params}`, 3600);
  return map(r, (d) => ({
    matches: (d.matches ?? []).map(normalizeMatch) as Match[],
    aggregations: d.aggregations ?? null,
  }));
}

/** Dernier vainqueur connu d'une compétition (saison terminée la plus récente). */
export async function getLastWinner(code: string) {
  const r = await get<any>(`/competitions/${code}`, DAY);
  return map(r, (d) => {
    const s = (d.seasons ?? []).find((x: any) => x?.winner?.id);
    return s ? { team: team(s.winner), season: `${String(s.startDate).slice(0, 4)}-${String(s.endDate).slice(2, 4)}`, endYear: Number(String(s.endDate).slice(0, 4)) } : null;
  });
}
