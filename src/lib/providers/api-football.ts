import "server-only";
import type { DataResult, Injury, Lineup, MatchEvent, Person, TeamRef, Transfer } from "@/lib/types";
import { leagues, reports, uniquePlayer, type Absence, type ApiStats } from "../player-season";
import { fold, sameClub, samePlayer } from "@/lib/text";

/**
 * Adaptateur API-Football (api-sports.io), utilisé en ENRICHISSEMENT :
 * compositions avec positions sur le terrain, portraits, événements détaillés,
 * blessures et transferts. Actif uniquement si API_FOOTBALL_KEY est défini.
 *
 * Attention : l'offre gratuite d'API-Football n'inclut pas la saison en cours.
 * Pour des données actuelles, un abonnement payant est nécessaire (voir README).
 */

const PROVIDER = "API-Football";
const BASE = process.env.API_FOOTBALL_BASE_URL || "https://v3.football.api-sports.io";
const KEY = process.env.API_FOOTBALL_KEY;
export const PHOTO_BASE = "https://media.api-sports.io/football/players";

export const apiFootballEnabled = () => Boolean(KEY) || BASE.includes("localhost");

/* eslint-disable @typescript-eslint/no-explicit-any */
async function get<T = any>(path: string, revalidate: number): Promise<DataResult<T>> {
  if (!apiFootballEnabled()) return { ok: false, reason: "not_configured", message: "API-Football non configuré (API_FOOTBALL_KEY)." };
  try {
    const res = await fetch(`${BASE}${path}`, {
      signal: AbortSignal.timeout(4000),
      headers: KEY ? { "x-apisports-key": KEY } : {},
      next: { revalidate, tags: ["api-football"] },
    });
    if (!res.ok) return { ok: false, reason: "upstream_error", message: `API-Football HTTP ${res.status}` };
    const json = await res.json();
    const errs = json.errors && (Array.isArray(json.errors) ? json.errors.length : Object.keys(json.errors).length);
    if (errs) {
      const msg = JSON.stringify(json.errors);
      const reason = /plan|season/i.test(msg) ? "plan_restricted" : /limit|request/i.test(msg) ? "rate_limited" : "upstream_error";
      return { ok: false, reason, message: msg };
    }
    return { ok: true, data: json.response as T };
  } catch (e) {
    console.error("[api-football]", path, e);
    return { ok: false, reason: "upstream_error", message: "API-Football injoignable." };
  }
}

/** Retrouve l'identifiant API-Football d'un match (même date + mêmes clubs). */
export async function findFixtureId(utcDate: string, home: string, away: string): Promise<number | null> {
  const r = await get<any[]>(`/fixtures?date=${utcDate.slice(0, 10)}`, 300);
  if (!r.ok) return null;
  const f = r.data.find((x) => sameClub(x.teams.home.name, home) && sameClub(x.teams.away.name, away));
  return f?.fixture?.id ?? null;
}

export async function findTeamId(name: string): Promise<number | null> {
  const q = encodeURIComponent(name.replace(/\b(FC|CF|AFC)\b/g, "").trim());
  const r = await get<any[]>(`/teams?search=${q}`, 30 * 86_400);
  if (!r.ok) return null;
  return r.data.find((x) => sameClub(x.team.name, name))?.team?.id ?? null;
}

/** Compositions (titulaires positionnés sur une grille + portraits). */
export async function getLineups(fixtureId: number, map: { home: TeamRef; away: TeamRef }, ttl = 0): Promise<Lineup[]> {
  const r = await get<any[]>(`/fixtures/lineups?fixture=${fixtureId}`, 120);
  if (!r.ok || !r.data.length) return [];
  const results = ttl ? await get<any[]>(`/fixtures/players?fixture=${fixtureId}`, ttl) : null;
  const now = new Date().toISOString();
  return r.data.filter(l => sameClub(l.team.name, map.home.name) || sameClub(l.team.name, map.away.name)).map((l) => {
    const side = sameClub(l.team.name, map.home.name) ? map.home : map.away;
    const players = results?.ok ? results.data.find(t => t.team.id === l.team.id)?.players : [];
    const p = (x: any) => ({
      apiId: x.player.id,
      performance: x.player.id ? players?.find((a:any) => a.player.id === x.player.id)?.statistics?.[0] : undefined,
      name: x.player.name, number: x.player.number, position: x.player.pos,
      grid: x.player.grid ?? undefined, photo: `${PHOTO_BASE}/${x.player.id}.png`,
    });
    return {
      teamId: side.id, formation: l.formation, coach: l.coach?.name,
      startXI: l.startXI.map(p), bench: (l.substitutes ?? []).map(p),
      status: "official" as const, updatedAt: now, provider: PROVIDER,
    };
  });
}

export async function getEvents(fixtureId: number, map: { home: TeamRef; away: TeamRef }): Promise<MatchEvent[]> {
  const r = await get<any[]>(`/fixtures/events?fixture=${fixtureId}`, 60);
  if (!r.ok) return [];
  return r.data.map((e): MatchEvent => {
    const teamId = sameClub(e.team.name, map.home.name) ? map.home.id : map.away.id;
    const d = String(e.detail ?? "");
    let type: MatchEvent["type"] = "GOAL";
    if (e.type === "Card") type = /red/i.test(d) ? "RED" : "YELLOW";
    else if (e.type === "subst") type = "SUB";
    else if (e.type === "Var") type = "VAR";
    else if (e.type === "Goal") type = /own/i.test(d) ? "OWN_GOAL" : /missed/i.test(d) ? "MISSED_PENALTY" : /penalty/i.test(d) ? "PENALTY" : "GOAL";
    return { minute: e.time.elapsed, extra: e.time.extra, teamId, type, player: e.player?.name, playerId: e.player?.id, related: e.assist?.name ?? undefined, detail: d };
  });
}

export type TeamStat = { label: string; home: string | number | null; away: string | number | null };
const STAT_FR: Record<string, string> = {
  "Ball Possession": "Possession", "Total Shots": "Tirs", "Shots on Goal": "Tirs cadrés", expected_goals: "Expected Goals (xG)",
  "Corner Kicks": "Corners", Fouls: "Fautes", Offsides: "Hors-jeu", "Yellow Cards": "Cartons jaunes", "Red Cards": "Cartons rouges",
  "Passes %": "Passes réussies", "Total passes": "Passes", "Goalkeeper Saves": "Arrêts", "Shots insidebox": "Tirs dans la surface",
};
export async function getStatistics(fixtureId: number, homeName: string): Promise<TeamStat[]> {
  const r = await get<any[]>(`/fixtures/statistics?fixture=${fixtureId}`, 60);
  if (!r.ok || r.data.length < 2) return [];
  const [h, a] = sameClub(r.data[0].team.name, homeName) ? [r.data[0], r.data[1]] : [r.data[1], r.data[0]];
  return Object.keys(STAT_FR).map((k) => ({
    label: STAT_FR[k],
    home: h.statistics.find((s: any) => s.type === k)?.value ?? null,
    away: a.statistics.find((s: any) => s.type === k)?.value ?? null,
  })).filter((s) => s.home !== null || s.away !== null);
}

export async function getFixtureInjuries(fixtureId: number, map: { home: TeamRef; away: TeamRef }): Promise<Injury[]> {
  const r = await get<any[]>(`/injuries?fixture=${fixtureId}`, 1800);
  if (!r.ok) return [];
  return r.data.map((i) => ({
    player: i.player.name, playerId: i.player.id, photo: i.player.photo,
    team: sameClub(i.team.name, map.home.name) ? map.home : map.away,
    type: i.player.type, reason: i.player.reason, provider: PROVIDER,
  }));
}

/** Portraits de l'effectif : associés par nom, jamais devinés. */
export async function getSquadPhotos(teamName: string): Promise<Map<string, { photo: string; apiId: number }>> {
  const out = new Map<string, { photo: string; apiId: number }>();
  const id = await findTeamId(teamName);
  if (!id) return out;
  const r = await get<any[]>(`/players/squads?team=${id}`, 7 * 86_400);
  if (!r.ok || !r.data[0]) return out;
  for (const p of r.data[0].players ?? []) out.set(p.name, { photo: p.photo, apiId: p.id });
  return out;
}

export function matchPhoto(photos: Map<string, { photo: string }>, name: string) {
  for (const [n, v] of photos) if (samePlayer(n, name)) return v.photo;
  return undefined;
}

export async function getTeamTransfers(teamName: string, self: TeamRef): Promise<Transfer[]> {
  const id = await findTeamId(teamName);
  if (!id) return [];
  const r = await get<any[]>(`/transfers?team=${id}`, 86_400);
  if (!r.ok) return [];
  const rows: Transfer[] = [];
  for (const p of r.data) {
    for (const t of p.transfers ?? []) {
      const ref = (x: any): TeamRef => (x?.id === id ? self : { id: 0, name: x?.name ?? "?", shortName: x?.name ?? "?", crest: x?.logo });
      rows.push({ player: p.player.name, playerId: p.player.id, date: t.date, type: t.type ?? "N/C", from: ref(t.teams.out), to: ref(t.teams.in), status: "confirmed", provider: PROVIDER });
    }
  }
  return rows.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 40);
}

export async function getTeamInjuries(teamName: string, self: TeamRef, season: number): Promise<Injury[]> {
  const id = await findTeamId(teamName);
  if (!id) return [];
  const r = await get<any[]>(`/injuries?team=${id}&season=${season}`, 3600);
  if (!r.ok) return [];
  const latest = new Map<string, Injury>();
  for (const i of r.data) {
    latest.set(i.player.name, { player: i.player.name, playerId: i.player.id, photo: i.player.photo, team: self, type: i.player.type, reason: i.player.reason, date: i.fixture?.date, provider: PROVIDER });
  }
  return [...latest.values()].sort((a, b) => (b.date ?? "").localeCompare(a.date ?? "")).slice(0, 12);
}

type SeasonRecord = {
  player: { id: number; name: string; birth?: {date?: string}; height?: string };
  statistics?: ApiStats[];
};

export async function playerDetails(p: Person, squad: Map<string,{apiId:number}>, year: number, from: string, code?: string) {
  const empty = (message: string) => ({ rows: [] as ApiStats[], reports: [] as ReturnType<typeof reports>, message, height: undefined });
  if (!apiFootballEnabled()) return empty("Les signalements d’absence nécessitent la connexion à API-Football.");
  const candidate = uniquePlayer(squad, p.name);
  if (!candidate?.apiId) return empty("Aucune correspondance unique dans l’effectif du fournisseur.");
  const id = candidate.apiId;
  const [stats, injuries] = await Promise.all([
    get<SeasonRecord[]>(`/players?id=${id}&season=${year}`, 3600),
    get<Absence[]>(`/injuries?player=${id}&season=${year}`, 3600),
  ]);
  const record = stats.ok && Array.isArray(stats.data) ? stats.data.find(r => r.player?.id === id) : undefined;
  const birth = record?.player.birth?.date;
  if (birth && p.dateOfBirth && birth !== p.dateOfBirth) return empty("Identité non confirmée par le fournisseur.");
  const exact = [...squad].some(([n,v]) => v.apiId === id && fold(n) === fold(p.name));
  if (!exact && !(birth && p.dateOfBirth === birth)) return empty("Identité non confirmée par le fournisseur.");
  const rows = (record?.statistics ?? []).filter(r => code && leagues[code] && r.league?.id === leagues[code] && r.league.season === year);
  const available = injuries.ok && Array.isArray(injuries.data);
  const items = available ? reports(injuries.data, id, from) : [];
  return {
    restricted: !stats.ok && stats.reason === "plan_restricted", rows, reports: items, height: record?.player.height,
    message: !available ? "Flux des absences indisponible pour cette saison." :
      items.length ? "" : "Aucune absence signalée dans les matchs couverts cette saison.",
  };
}
