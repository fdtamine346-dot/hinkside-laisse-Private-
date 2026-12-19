import type { Scorer } from "./types";
import { fold, samePlayer } from "./text";

export function seasonWindow(code?: string, now = new Date()) {
  const annual = code === "BSA";
  const year = now.getUTCFullYear() - Number(!annual && now.getUTCMonth() < 6);
  return {
    year, from: year + (annual ? "-01-01" : "-07-01"),
    label: annual ? String(year) : year + "–" + String(year + 1).slice(-2),
    until: new Date(now.getTime() + 86400000).toISOString().slice(0,10),
  };
}

export function uniquePlayer<T extends {apiId: number}>(squad: Map<string,T>, name: string) {
  const matches = [...squad].filter(([n]) => samePlayer(n, name) || fold(n) === fold(name));
  return matches.length === 1 ? matches[0][1] : undefined;
}

export type ApiStats = import("./performance").Performance & {
  league?: { id?: number; season?: number; name?: string };
  team?: { id?: number; name?: string };
  games?: { appearences?: number; appearances?: number; lineups?: number; minutes?: number };
  goals?: { total?: number; assists?: number };
  cards?: { yellow?: number; red?: number; yellowred?: number };
  penalty?: { scored?: number };
};

export const leagues: Record<string,number> = {
  PL:39, FL1:61, PD:140, SA:135, BL1:78, PPL:94, DED:88, ELC:40, BSA:71,
};

function count(n: unknown) {
  if (typeof n === "string" && /^\d+$/.test(n)) n = Number(n);
  return typeof n === "number" && Number.isSafeInteger(n) && n >= 0 ? n : undefined;
}

// Never sum providers. Only use backups covering the same league and season.
export function seasonTotals(raw: Record<string, unknown> | null, rows: ApiStats[], scorer?: Scorer) {
  const sources = new Set<string>();
  function pick(fd: unknown, metric: (row: ApiStats) => unknown, ranking?: unknown) {
    const primary = count(fd);
    if (primary !== undefined) { sources.add("football-data.org"); return primary; }
    const values = rows.map(r => count(metric(r)));
    if (values.length && values.every(n => n !== undefined)) {
      sources.add("API-Football");
      return values.reduce((a,b) => a + b, 0);
    }
    const backup = count(ranking);
    if (backup !== undefined) sources.add("football-data.org · buteurs");
    return backup;
  }
  return {
    played: pick(raw?.matchesOnPitch, r => r.games?.appearences ?? r.games?.appearances, scorer?.played),
    minutes: pick(raw?.minutesPlayed, r => r.games?.minutes),
    starts: pick(raw?.startingXI, r => r.games?.lineups),
    goals: pick(raw?.goals, r => r.goals?.total, scorer?.goals),
    assists: pick(raw?.assists, r => r.goals?.assists, scorer?.assists),
    yellow: pick(raw?.yellowCards, r => r.cards?.yellow),
    red: pick(raw?.redCards, r => r.cards?.red),
    second: pick(raw?.yellowRedCards, r => r.cards?.yellowred),
    penalties: pick(raw?.penalties, r => r.penalty?.scored, scorer?.penalties),
    sources: [...sources],
  };
}

export type Absence = {
  player?: {id: number; type?: string; reason?: string};
  fixture?: {id: number; date: string};
  league?: {name?: string};
};

export function reports(items: Absence[], id: number, from: string) {
  const seen = new Set<number>();
  return items.filter(i => i.player?.id === id && i.fixture?.id && Date.parse(i.fixture.date) >= Date.parse(from))
    .sort((a,b) => Date.parse(b.fixture!.date) - Date.parse(a.fixture!.date))
    .flatMap(i => {
      const { id, date } = i.fixture!;
      if (seen.has(id)) return [];
      seen.add(id);
      const type = i.player?.type;
      const status = type === "Missing Fixture" ? "Absence signalée" : type === "Questionable" ? "Participation incertaine" : "Signalement";
      return [{ id, date, status, reason: i.player?.reason, competition: i.league?.name }];
    });
}

// Keep the provider's aggregates tied to the exact match list they describe.
export function recentForm(raw: Record<string, unknown> | null, statuses: string[]) {
  if (!statuses.length || statuses.some(s => s !== "FINISHED")) return [];
  const s = seasonTotals(raw, []);
  if ((s.played ?? 0) > statuses.length || (s.starts ?? 0) > (s.played ?? statuses.length)) return [];
  const items: [string, number | undefined][] = [
    ["Matchs joués", s.played], ["Titularisations", s.starts], ["Minutes", s.minutes],
    ["Min / match", s.minutes !== undefined && s.played ? Math.round(s.minutes / s.played) : undefined],
    ["Buts", s.goals], ["Passes déc.", s.assists],
    ["Jaunes", s.yellow], ["Seconds jaunes", s.second], ["Rouges directs", s.red],
  ];
  return items.filter((i): i is [string, number] => i[1] !== undefined);
}
