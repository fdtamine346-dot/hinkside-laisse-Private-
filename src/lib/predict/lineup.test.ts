import { describe, expect, it } from "vitest";
import { probableLineup } from "./lineup";
import type { SquadPlayer } from "@/lib/types";

const pos = ["Goalkeeper", "Goalkeeper", "Centre-Back", "Centre-Back", "Centre-Back", "Left-Back", "Right-Back", "Defensive Midfield", "Central Midfield", "Central Midfield", "Attacking Midfield", "Left Winger", "Right Winger", "Centre-Forward", "Centre-Forward"];
const NAMES = ["Alain Abel", "Bruno Bart", "Carl Cano", "David Dupre", "Eric Esteve", "Fabien Fort", "Gael Gomis", "Hugo Hart", "Ivan Iborra", "Jean Jolly", "Karim Kone", "Louis Laval", "Marc Moreau", "Nils Nadal", "Omar Ouali"];
const squad: SquadPlayer[] = pos.map((p, i) => ({ id: i + 1, name: NAMES[i], position: p, shirtNumber: i + 1, dateOfBirth: "1998-01-01" }));

describe("probableLineup", () => {
  it("donne 11 titulaires dont un seul gardien", () => {
    const l = probableLineup(1, squad, [])!;
    expect(l.startXI).toHaveLength(11);
    expect(l.startXI.filter((p) => p.position === "Goalkeeper")).toHaveLength(1);
    expect(l.status).toBe("probable");
    expect(l.confidence).toBeLessThanOrEqual(0.6);
  });
  it("écarte un joueur absent", () => {
    const l = probableLineup(1, squad, [], ["Nils Nadal"])!;
    expect(l.startXI.some((p) => p.name === "Nils Nadal")).toBe(false);
  });
  it("refuse de deviner sans effectif suffisant", () => {
    expect(probableLineup(1, squad.slice(0, 8), [])).toBeNull();
  });
  it("place le latéral gauche à gauche", () => {
    const l = probableLineup(1, squad, [])!;
    const def = l.startXI.filter((p) => p.grid?.startsWith("2:"));
    expect(def[0].position).toBe("Left-Back");
  });
});
