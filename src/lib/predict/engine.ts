// ThinkPredict — modèle statistique de prédiction.
// Méthode : modèle de Poisson bivarié avec correction de Dixon-Coles (1997) sur
// les petits scores. Forces offensives/défensives calculées à partir des tableaux
// domicile/extérieur de la saison en cours, régularisées vers la moyenne de la
// ligue (prior bayésien) pour éviter les conclusions hâtives en début de saison.
// Ajustement de forme léger et plafonné. Fonction pure : aucune donnée inventée,
// tout provient des entrées.

import type { StandingRow } from "@/lib/types";

export type PredictInput = {
  homeName: string;
  awayName: string;
  homeAtHome: StandingRow; // ligne du tableau DOMICILE de l'équipe qui reçoit
  awayAway: StandingRow; // ligne du tableau EXTÉRIEUR de l'équipe en déplacement
  leagueHome: StandingRow[]; // tableau domicile complet
  leagueAway: StandingRow[]; // tableau extérieur complet
  homeTotal?: StandingRow;
  awayTotal?: StandingRow;
};

export type Factor = { label: string; side: "home" | "away" | "neutral"; impact: "fort" | "modéré" | "léger"; detail: string };

export type Prediction = {
  pHome: number;
  pDraw: number;
  pAway: number;
  lambdaHome: number;
  lambdaAway: number;
  expectedGoals: number;
  over25: number;
  btts: number;
  topScores: { home: number; away: number; p: number }[];
  confidence: "faible" | "moyenne" | "bonne";
  sample: number;
  factors: Factor[];
  model: string;
  computedAt: string;
};

const PRIOR_GAMES = 4; // poids du prior (en matchs) vers la moyenne de la ligue
const RHO = -0.08; // corrélation Dixon-Coles typique des grands championnats
const MAX_GOALS = 9;

const sum = (rows: StandingRow[], f: (r: StandingRow) => number) => rows.reduce((a, r) => a + f(r), 0);

function factorial(n: number) { let f = 1; for (let i = 2; i <= n; i++) f *= i; return f; }
export const poisson = (k: number, l: number) => (Math.exp(-l) * Math.pow(l, k)) / factorial(k);

function tau(x: number, y: number, lh: number, la: number, rho: number) {
  if (x === 0 && y === 0) return 1 - lh * la * rho;
  if (x === 0 && y === 1) return 1 + lh * rho;
  if (x === 1 && y === 0) return 1 + la * rho;
  if (x === 1 && y === 1) return 1 - rho;
  return 1;
}

/** Points par match sur la forme récente ("W,D,L,..." → 3/1/0). */
export function formPpg(form?: string) {
  if (!form) return null;
  const r = form.split(/[,\s]*/).filter((c) => /^[WDL]$/.test(c));
  if (!r.length) return null;
  return r.reduce((a, c) => a + (c === "W" ? 3 : c === "D" ? 1 : 0), 0) / r.length;
}

const shrink = (value: number, games: number, mean: number) => (value + PRIOR_GAMES * mean) / (games + PRIOR_GAMES);

export function scoreMatrix(lh: number, la: number, rho = RHO) {
  const m: number[][] = [];
  let total = 0;
  for (let i = 0; i <= MAX_GOALS; i++) {
    m[i] = [];
    for (let j = 0; j <= MAX_GOALS; j++) {
      const p = Math.max(0, poisson(i, lh) * poisson(j, la) * tau(i, j, lh, la, rho));
      m[i][j] = p; total += p;
    }
  }
  for (const r of m) for (let j = 0; j < r.length; j++) r[j] /= total; // normalisation
  return m;
}

export function predict(input: PredictInput, now = new Date()): Prediction {
  const { homeAtHome: H, awayAway: A, leagueHome, leagueAway } = input;
  const gamesHome = sum(leagueHome, (r) => r.played);
  const gamesAway = sum(leagueAway, (r) => r.played);
  if (!gamesHome || !gamesAway) throw new Error("Pas assez de matchs joués dans la ligue pour calculer un modèle.");

  const avgHomeGoals = sum(leagueHome, (r) => r.goalsFor) / gamesHome; // buts marqués par l'équipe qui reçoit
  const avgAwayGoals = sum(leagueAway, (r) => r.goalsFor) / gamesAway; // buts marqués par l'équipe en déplacement

  // Forces relatives (1 = moyenne de la ligue)
  const homeAtt = shrink(H.goalsFor, H.played, avgHomeGoals) / avgHomeGoals;
  const homeDef = shrink(H.goalsAgainst, H.played, avgAwayGoals) / avgAwayGoals;
  const awayAtt = shrink(A.goalsFor, A.played, avgAwayGoals) / avgAwayGoals;
  const awayDef = shrink(A.goalsAgainst, A.played, avgHomeGoals) / avgHomeGoals;

  let lh = avgHomeGoals * homeAtt * awayDef;
  let la = avgAwayGoals * awayAtt * homeDef;

  const factors: Factor[] = [];

  // Ajustement de forme récente (±8 % maximum)
  const fh = formPpg(input.homeTotal?.form), fa = formPpg(input.awayTotal?.form);
  const seasonPpg = (r?: StandingRow) => (r && r.played ? r.points / r.played : null);
  const adj = (form: number | null, season: number | null) =>
    form === null || season === null ? 1 : Math.min(1.08, Math.max(0.92, 1 + 0.05 * (form - season)));
  const ah = adj(fh, seasonPpg(input.homeTotal)), aa = adj(fa, seasonPpg(input.awayTotal));
  lh *= ah; la *= aa;

  const m = scoreMatrix(lh, la);
  let pHome = 0, pDraw = 0, pAway = 0, over25 = 0, btts = 0;
  const scores: { home: number; away: number; p: number }[] = [];
  m.forEach((row, i) => row.forEach((p, j) => {
    if (i > j) pHome += p; else if (i === j) pDraw += p; else pAway += p;
    if (i + j > 2) over25 += p;
    if (i > 0 && j > 0) btts += p;
    scores.push({ home: i, away: j, p });
  }));
  scores.sort((a, b) => b.p - a.p);

  // ---- Explication des facteurs (dérivée des chiffres, pas inventée) ----
  const pct = (x: number) => `${x > 1 ? "+" : ""}${Math.round((x - 1) * 100)} %`;
  const impact = (x: number): Factor["impact"] => (Math.abs(x - 1) > 0.3 ? "fort" : Math.abs(x - 1) > 0.12 ? "modéré" : "léger");
  factors.push({
    label: `Attaque de ${input.homeName} à domicile`, side: homeAtt >= 1 ? "home" : "away", impact: impact(homeAtt),
    detail: `${H.goalsFor} buts en ${H.played} matchs à domicile, soit ${pct(homeAtt)} par rapport à la moyenne de la ligue.`,
  });
  factors.push({
    label: `Défense de ${input.awayName} à l'extérieur`, side: awayDef <= 1 ? "away" : "home", impact: impact(awayDef),
    detail: `${A.goalsAgainst} buts encaissés en ${A.played} déplacements (${pct(awayDef)} vs moyenne).`,
  });
  factors.push({
    label: `Attaque de ${input.awayName} à l'extérieur`, side: awayAtt >= 1 ? "away" : "home", impact: impact(awayAtt),
    detail: `${A.goalsFor} buts en ${A.played} déplacements (${pct(awayAtt)} vs moyenne).`,
  });
  factors.push({
    label: `Défense de ${input.homeName} à domicile`, side: homeDef <= 1 ? "home" : "away", impact: impact(homeDef),
    detail: `${H.goalsAgainst} buts encaissés en ${H.played} matchs à domicile (${pct(homeDef)} vs moyenne).`,
  });
  factors.push({
    label: "Avantage du terrain (ligue)", side: "home", impact: avgHomeGoals / avgAwayGoals > 1.25 ? "modéré" : "léger",
    detail: `Dans ce championnat, l'équipe qui reçoit marque en moyenne ${avgHomeGoals.toFixed(2)} buts contre ${avgAwayGoals.toFixed(2)} pour le visiteur.`,
  });
  if (ah !== 1 || aa !== 1) {
    factors.push({
      label: "Forme récente", side: ah - aa > 0.01 ? "home" : aa - ah > 0.01 ? "away" : "neutral", impact: "léger",
      detail: `Ajustement plafonné à ±8 % : ${input.homeName} ${pct(ah)}, ${input.awayName} ${pct(aa)} (5 derniers matchs comparés à la moyenne de la saison).`,
    });
  }

  const sample = Math.min(H.played, A.played);
  return {
    pHome, pDraw, pAway,
    lambdaHome: lh, lambdaAway: la, expectedGoals: lh + la,
    over25, btts,
    topScores: scores.slice(0, 5),
    confidence: sample < 5 ? "faible" : sample < 10 ? "moyenne" : "bonne",
    sample,
    factors,
    model: "Poisson + Dixon-Coles, forces domicile/extérieur régularisées (v1)",
    computedAt: now.toISOString(),
  };
}


/** Probabilités 1/N/2 et scores à partir des buts attendus de chaque équipe (utilisé pour les coupes). */
export function fromLambdas(lh: number, la: number) {
  const m = scoreMatrix(lh, la);
  let pHome = 0, pDraw = 0, pAway = 0;
  const scores: { home: number; away: number; p: number }[] = [];
  m.forEach((row, i) => row.forEach((p, j) => { if (i > j) pHome += p; else if (i === j) pDraw += p; else pAway += p; scores.push({ home: i, away: j, p }); }));
  scores.sort((a, b) => b.p - a.p);
  return { pHome, pDraw, pAway, lambdaHome: lh, lambdaAway: la, topScores: scores.slice(0, 5) };
}

/**
 * Probabilité qu'un joueur marque (ou fasse une passe décisive) au moins une fois :
 * 1 - e^(-λ × part), où λ = buts attendus de son équipe et part = sa part des buts (ou passes)
 * de l'équipe cette saison, régularisée ; réduite s'il n'est pas titulaire probable.
 */
export function involvement(teamLambda: number, playerCount: number, teamGoals: number, starter: boolean) {
  if (teamGoals <= 0 || playerCount <= 0) return 0;
  const share = playerCount / (teamGoals + 3); // +3 : prudence en début de saison
  const minutes = starter ? 0.92 : 0.3;
  return 1 - Math.exp(-teamLambda * share * minutes);
}

/** Part des buts marqués en première mi-temps (hypothèse du modèle, proche des moyennes des grands championnats). */
export const FIRST_HALF_SHARE = 0.45;

/**
 * Tous les marchés d'un match, déduits de la matrice des scores (buts attendus lh et la).
 * Rien d'inventé : chaque probabilité est une somme de cases de la matrice.
 */
export function markets(lh: number, la: number) {
  const m = scoreMatrix(lh, la);
  const sumIf = (f: (i: number, j: number) => boolean, mat = m) =>
    mat.reduce((a, row, i) => a + row.reduce((b, p, j) => b + (f(i, j) ? p : 0), 0), 0);
  const home = sumIf((i, j) => i > j), draw = sumIf((i, j) => i === j), away = sumIf((i, j) => i < j);
  const lines = [0.5, 1.5, 2.5, 3.5, 4.5].map((line) => ({ line, over: sumIf((i, j) => i + j > line) }));
  const totals = [0, 1, 2, 3, 4].map((n) => ({ goals: String(n), p: sumIf((i, j) => i + j === n) }));
  totals.push({ goals: "5+", p: sumIf((i, j) => i + j >= 5) });
  const scores: { home: number; away: number; p: number }[] = [];
  m.forEach((row, i) => row.forEach((p, j) => scores.push({ home: i, away: j, p })));
  scores.sort((a, b) => b.p - a.p);
  const team = (side: "home" | "away") => {
    const g = (i: number, j: number) => (side === "home" ? i : j), o = (i: number, j: number) => (side === "home" ? j : i);
    return {
      scores: sumIf((i, j) => g(i, j) > 0),
      over15: sumIf((i, j) => g(i, j) > 1),
      cleanSheet: sumIf((i, j) => o(i, j) === 0),
      winToNil: sumIf((i, j) => g(i, j) > 0 && o(i, j) === 0),
      byOne: sumIf((i, j) => g(i, j) - o(i, j) === 1),
      byTwo: sumIf((i, j) => g(i, j) - o(i, j) === 2),
      byThree: sumIf((i, j) => g(i, j) - o(i, j) >= 3),
    };
  };
  const h1 = scoreMatrix(lh * FIRST_HALF_SHARE, la * FIRST_HALF_SHARE);
  const nil = m[0][0];
  return {
    home, draw, away,
    homeOrDraw: home + draw, homeOrAway: home + away, drawOrAway: draw + away,
    dnbHome: home / (home + away), dnbAway: away / (home + away),
    lines, totals,
    btts: sumIf((i, j) => i > 0 && j > 0),
    teams: { home: team("home"), away: team("away") },
    firstHalf: {
      goal: 1 - h1[0][0],
      home: sumIf((i, j) => i > j, h1), draw: sumIf((i, j) => i === j, h1), away: sumIf((i, j) => i < j, h1),
    },
    // Équipe qui marque en premier : proportionnelle à son rythme de buts.
    first: { home: (lh / (lh + la)) * (1 - nil), away: (la / (lh + la)) * (1 - nil), none: nil },
    scores: scores.slice(0, 12),
    expected: { home: lh, away: la },
  };
}

/** Rythme de buts d'un joueur (λ) à partir de sa probabilité de marquer au moins une fois. */
const rate = (p: number) => -Math.log(Math.max(1e-9, 1 - Math.min(p, 0.999)));
/** Probabilité de marquer au moins deux fois (doublé). */
export const brace = (p: number) => { const r = rate(p); return 1 - Math.exp(-r) * (1 + r); };
/** Probabilité d'être le premier buteur du match. */
export const firstScorer = (p: number, lh: number, la: number) => (rate(p) / (lh + la)) * (1 - Math.exp(-(lh + la)));

/**
 * Score pronostiqué cohérent avec le résultat pronostiqué :
 * on choisit d'abord le résultat le plus probable (1, N ou 2), puis le score le plus probable DANS ce résultat.
 * (Le score exact le plus fréquent est souvent un nul, 1-1, même quand une équipe est favorite,
 * car les nuls se concentrent sur peu de scores alors que les victoires se répartissent sur beaucoup.)
 */
export function likelyScore(lh: number, la: number) {
  const m = scoreMatrix(lh, la);
  let pH = 0, pD = 0, pA = 0;
  m.forEach((row, i) => row.forEach((p, j) => { if (i > j) pH += p; else if (i === j) pD += p; else pA += p; }));
  const outcome: "home" | "draw" | "away" = pH >= pD && pH >= pA ? "home" : pA >= pD ? "away" : "draw";
  const fits = (i: number, j: number) => (outcome === "home" ? i > j : outcome === "away" ? i < j : i === j);
  let best = { home: 0, away: 0, p: -1 };
  m.forEach((row, i) => row.forEach((p, j) => { if (fits(i, j) && p > best.p) best = { home: i, away: j, p }; }));
  return { ...best, outcome };
}
