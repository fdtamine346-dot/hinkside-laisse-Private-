import { describe, expect, it } from "vitest";
import { formPpg, poisson, predict, scoreMatrix } from "./engine";
import type { StandingRow } from "@/lib/types";

const row = (id: number, played: number, gf: number, ga: number, points = 0, form?: string): StandingRow => ({
  position: id, team: { id, name: `T${id}`, shortName: `T${id}` }, played, won: 0, draw: 0, lost: 0,
  goalsFor: gf, goalsAgainst: ga, goalDifference: gf - ga, points, form,
});

// Ligue de test : 4 équipes, mêmes nombres de matchs
const home = [row(1, 8, 20, 5), row(2, 8, 12, 10), row(3, 8, 10, 12), row(4, 8, 6, 17)];
const away = [row(1, 8, 14, 8), row(2, 8, 9, 11), row(3, 8, 8, 13), row(4, 8, 5, 18)];

describe("poisson", () => {
  it("la distribution somme à 1", () => {
    let s = 0; for (let k = 0; k < 30; k++) s += poisson(k, 1.7);
    expect(s).toBeCloseTo(1, 6);
  });
  it("la matrice de scores est normalisée", () => {
    const m = scoreMatrix(1.5, 1.1);
    expect(m.flat().reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9);
  });
});

describe("predict", () => {
  it("les probabilités 1/N/2 somment à 1", () => {
    const p = predict({ homeName: "A", awayName: "B", homeAtHome: home[0], awayAway: away[3], leagueHome: home, leagueAway: away });
    expect(p.pHome + p.pDraw + p.pAway).toBeCloseTo(1, 9);
  });
  it("une équipe forte à domicile contre une équipe faible est favorite", () => {
    const p = predict({ homeName: "A", awayName: "B", homeAtHome: home[0], awayAway: away[3], leagueHome: home, leagueAway: away });
    expect(p.pHome).toBeGreaterThan(0.6);
    expect(p.pHome).toBeGreaterThan(p.pAway);
    expect(p.topScores[0].home).toBeGreaterThanOrEqual(p.topScores[0].away);
  });
  it("le favori s'inverse quand les rôles s'inversent", () => {
    const p = predict({ homeName: "B", awayName: "A", homeAtHome: home[3], awayAway: away[0], leagueHome: home, leagueAway: away });
    expect(p.pAway).toBeGreaterThan(p.pHome);
  });
  it("la confiance dépend du nombre de matchs joués", () => {
    const tiny = [row(1, 2, 4, 1), row(2, 2, 1, 4)];
    const p = predict({ homeName: "A", awayName: "B", homeAtHome: tiny[0], awayAway: tiny[1], leagueHome: tiny, leagueAway: tiny });
    expect(p.confidence).toBe("faible");
  });
  it("refuse de calculer sans matchs joués", () => {
    const empty = [row(1, 0, 0, 0), row(2, 0, 0, 0)];
    expect(() => predict({ homeName: "A", awayName: "B", homeAtHome: empty[0], awayAway: empty[1], leagueHome: empty, leagueAway: empty })).toThrow();
  });
  it("l'ajustement de forme reste plafonné", () => {
    const base = predict({ homeName: "A", awayName: "B", homeAtHome: home[1], awayAway: away[2], leagueHome: home, leagueAway: away });
    const hot = predict({
      homeName: "A", awayName: "B", homeAtHome: home[1], awayAway: away[2], leagueHome: home, leagueAway: away,
      homeTotal: row(2, 16, 21, 21, 10, "W,W,W,W,W"), awayTotal: row(3, 16, 18, 25, 30, "L,L,L,L,L"),
    });
    expect(hot.lambdaHome / base.lambdaHome).toBeLessThanOrEqual(1.08 + 1e-9);
    expect(hot.lambdaAway / base.lambdaAway).toBeGreaterThanOrEqual(0.92 - 1e-9);
  });
});

describe("formPpg", () => {
  it("lit les deux formats de forme", () => {
    expect(formPpg("W,D,L")).toBeCloseTo(4 / 3);
    expect(formPpg("WWD")).toBeCloseTo(7 / 3);
    expect(formPpg(undefined)).toBeNull();
  });
});

import { fromLambdas, involvement } from "./engine";
describe("fromLambdas / involvement", () => {
  it("probabilités cohérentes", () => {
    const p = fromLambdas(1.8, 0.9);
    expect(p.pHome + p.pDraw + p.pAway).toBeCloseTo(1, 9);
    expect(p.pHome).toBeGreaterThan(p.pAway);
  });
  it("un buteur titulaire a plus de chances qu'un remplaçant", () => {
    expect(involvement(1.6, 10, 30, true)).toBeGreaterThan(involvement(1.6, 10, 30, false));
    expect(involvement(1.6, 10, 30, true)).toBeLessThan(1);
    expect(involvement(1.6, 0, 30, true)).toBe(0);
  });
});

import { markets, brace, firstScorer } from "./engine";
describe("marchés complets", () => {
  const k = markets(1.6, 1.1);
  it("1N2, double chance et totaux cohérents", () => {
    expect(k.home + k.draw + k.away).toBeCloseTo(1, 6);
    expect(k.homeOrDraw).toBeCloseTo(k.home + k.draw, 9);
    expect(k.totals.reduce((a, t) => a + t.p, 0)).toBeCloseTo(1, 6);
    expect(k.lines[0].over).toBeGreaterThan(k.lines[2].over);
    expect(k.teams.home.cleanSheet).toBeCloseTo(1 - k.teams.away.scores, 6);
    expect(k.first.home + k.first.away + k.first.none).toBeCloseTo(1, 6);
    expect(k.firstHalf.goal).toBeLessThan(k.lines[0].over);
  });
  it("joueurs : doublé et premier buteur plus rares que marquer", () => {
    expect(brace(0.4)).toBeLessThan(0.4);
    expect(firstScorer(0.4, 1.6, 1.1)).toBeLessThan(0.4);
    expect(brace(0)).toBeCloseTo(0, 6);
  });
});

import { likelyScore } from "./engine";
describe("score pronostiqué cohérent", () => {
  it("le score annoncé va dans le sens du favori", () => {
    const s = likelyScore(1.3, 0.95); // favori domicile, 1-1 est pourtant le score exact le plus fréquent
    expect(s.outcome).toBe("home");
    expect(s.home).toBeGreaterThan(s.away);
    const t = likelyScore(0.9, 1.6);
    expect(t.away).toBeGreaterThan(t.home);
  });
});
