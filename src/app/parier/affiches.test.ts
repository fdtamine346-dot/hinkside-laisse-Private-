import { describe, expect, it } from "vitest";
import { afficheScore, orderGames } from "./affiches";

describe("classement de l'onglet Parier", () => {
  const g = (id: string, home: number, away: number, date: string, code = "PL") => ({ id, date, fame: afficheScore(home, away, code) });
  const games = [
    g("brentford-newcastle", 402, 67, "2026-12-19T12:30:00Z"),
    g("swansea-preston", 1, 2, "2026-12-19T12:30:00Z", "ELC"),
    g("liverpool-tottenham", 64, 73, "2026-12-19T17:30:00Z"),
    g("roma-juve", 100, 109, "2026-12-19T19:45:00Z", "SA"),
    g("city-hull", 65, 322, "2026-12-19T15:00:00Z"),
    g("utrecht-heerenveen", 676, 673, "2026-12-19T20:00:00Z", "DED"),
  ];
  it("met les grandes affiches en premier", () => {
    const out = orderGames(games).map((x) => x.id);
    expect(out.slice(0, 4)).toEqual(["liverpool-tottenham", "roma-juve", "city-hull", "brentford-newcastle"]);
  });
  it("trie les autres matchs par plus grosse cote, ceux sans cote à la fin", () => {
    const odds: Record<string, number> = { "utrecht-heerenveen": 4.2 };
    const out = orderGames(games, (x) => odds[x.id] ?? null).map((x) => x.id);
    expect(out.slice(4)).toEqual(["utrecht-heerenveen", "swansea-preston"]);
  });
  it("donne un bonus aux chocs et à la Ligue des champions", () => {
    expect(afficheScore(64, 73, "PL")).toBeGreaterThan(afficheScore(65, 322, "PL"));
    expect(afficheScore(64, 73, "CL")).toBe(afficheScore(64, 73, "PL") + 4);
  });
});
