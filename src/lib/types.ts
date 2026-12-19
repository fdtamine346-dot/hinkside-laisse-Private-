// Modèle de données interne de ThinkSide.
// Toutes les sources (football-data.org, API-Football, futurs fournisseurs)
// sont converties vers ces types : l'interface ne dépend jamais d'un fournisseur.

export type SourceRef = {
  provider: string; // ex. "football-data.org"
  fetchedAt: string; // ISO
};

export type TeamRef = {
  id: number;
  name: string;
  shortName: string;
  tla?: string;
  crest?: string;
};

export type CompetitionRef = {
  id: number;
  code: string;
  name: string;
  emblem?: string;
  area?: string;
  areaFlag?: string;
};

export type MatchStatus =
  | "SCHEDULED"
  | "TIMED"
  | "IN_PLAY"
  | "PAUSED"
  | "FINISHED"
  | "POSTPONED"
  | "SUSPENDED"
  | "CANCELLED"
  | "AWARDED";

export type MatchEvent = {
  minute: number | null;
  extra?: number | null;
  type: "GOAL" | "OWN_GOAL" | "PENALTY" | "YELLOW" | "RED" | "SUB" | "VAR" | "MISSED_PENALTY";
  teamId: number;
  player?: string;
  playerId?: number;
  related?: string; // passeur ou joueur remplacé
  detail?: string;
};

export type LineupPlayer = {
  apiId?: number;
  performance?: import("./performance").Performance;
  id?: number;
  name: string;
  number?: number;
  position?: string;
  grid?: string; // "ligne:colonne" (API-Football)
  photo?: string;
  captain?: boolean;
};

export type Lineup = {
  teamId: number;
  formation?: string;
  coach?: string;
  startXI: LineupPlayer[];
  bench: LineupPlayer[];
  status: "official" | "probable";
  confidence?: number; // seulement pour "probable"
  updatedAt: string;
  provider: string;
};

export type Match = {
  id: number;
  utcDate: string;
  status: MatchStatus;
  minute?: number | null;
  matchday?: number | null;
  stage?: string;
  competition: CompetitionRef;
  home: TeamRef;
  away: TeamRef;
  score: {
    home: number | null;
    away: number | null;
    halfHome?: number | null;
    halfAway?: number | null;
    duration?: "REGULAR" | "EXTRA_TIME" | "PENALTY_SHOOTOUT";
    penHome?: number | null;
    penAway?: number | null;
  };
  venue?: string;
  referee?: string;
  events: MatchEvent[];
  lineups: Lineup[];
  source: SourceRef;
};

export type StandingRow = {
  position: number;
  team: TeamRef;
  played: number;
  won: number;
  draw: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
  form?: string; // ex. "W,D,L,W,W" (du plus récent au plus ancien)
};

export type Standings = {
  competition: CompetitionRef;
  season?: string;
  total: StandingRow[];
  home: StandingRow[];
  away: StandingRow[];
  groups?: { name: string; rows: StandingRow[] }[];
  source: SourceRef;
};

export type Scorer = {
  player: { id: number; name: string; nationality?: string; position?: string };
  team: TeamRef;
  played?: number | null;
  goals: number;
  assists?: number | null;
  penalties?: number | null;
};

export type SquadPlayer = {
  id: number;
  name: string;
  position?: string; // "Goalkeeper" | "Defence" | "Midfield" | "Offence" | détail
  dateOfBirth?: string;
  nationality?: string;
  shirtNumber?: number | null;
  photo?: string;
};

export type Team = TeamRef & {
  founded?: number | null;
  venue?: string;
  address?: string;
  website?: string;
  clubColors?: string;
  area?: string;
  coach?: { id?: number; name: string; nationality?: string } | null;
  squad: SquadPlayer[];
  competitions: CompetitionRef[];
  source: SourceRef;
};

export type Person = {
  id: number;
  name: string;
  firstName?: string;
  lastName?: string;
  dateOfBirth?: string;
  nationality?: string;
  position?: string;
  section?: string;
  shirtNumber?: number | null;
  photo?: string;
  currentTeam?: (TeamRef & { contractStart?: string; contractUntil?: string; area?: string }) | null;
  source: SourceRef;
};

export type Injury = {
  player: string;
  playerId?: number;
  photo?: string;
  team: TeamRef;
  type: string; // "Missing Fixture" | "Questionable"
  reason: string; // tel que communiqué par la source
  date?: string;
  provider: string;
};

export type Transfer = {
  player: string;
  playerId?: number;
  date: string;
  type: string; // "Loan", "Free", montant…
  from: TeamRef;
  to: TeamRef;
  status: "confirmed"; // le fournisseur ne publie que des transferts officialisés
  provider: string;
};

/** Résultat d'un appel aux données : soit une valeur, soit une raison claire. */
export type DataResult<T> =
  | { ok: true; data: T }
  | { ok: false; reason: "not_configured" | "rate_limited" | "not_found" | "plan_restricted" | "upstream_error"; message: string };
