import { expect, test } from "vitest";
import { recentForm, reports, seasonTotals, seasonWindow, uniquePlayer } from "./player-season";

test("saisons européenne et brésilienne en janvier", () => {
  const now = new Date("2027-01-05T00:00:00Z");
  expect(seasonWindow("PL", now).from).toBe("2026-07-01");
  expect(seasonWindow("BSA", now).from).toBe("2027-01-01");
});
test("le zéro est préservé, une absence de valeur reste inconnue", () => {
  const s = seasonTotals({goals:0, assists:null, yellowCards:"3"}, [{games:{appearences:14,lineups:10,minutes:870},goals:{total:2,assists:4}}]);
  expect(s).toMatchObject({played:14,starts:10,minutes:870,goals:0,assists:4,yellow:3,red:undefined});
});
test("transfert en cours de saison, données partielles", () => {
  const s = seasonTotals(null,[{games:{minutes:100},cards:{red:1}},{games:{minutes:125}}]);
  expect(s.minutes).toBe(225);
  expect(s.red).toBeUndefined();
});
test("deux initiales compatibles restent ambiguës", () => {
  expect(uniquePlayer(new Map([["Alex Silva",{apiId:1}],["André Silva",{apiId:2}]]),"A. Silva")).toBeUndefined();
});
test("les absences sont datées, dédoublonnées et filtrées par identifiant", () => {
  const one = {player:{id:2,type:"Questionable"}, fixture:{id:7,date:"2026-11-17"}};
  expect(reports([one,one,{...one,player:{id:4}},{...one,fixture:{id:9,date:"2026-01-01"}}],2,"2026-07-01"))
    .toEqual([expect.objectContaining({status:"Participation incertaine",id:7})]);
});

test("forme récente sur la période exacte, sans confondre zéro et valeur absente", () => {
  const raw = { matchesOnPitch: 2, minutesPlayed: 149, goals: 0 };
  expect(recentForm(raw, ["FINISHED","FINISHED"])).toEqual([
    ["Matchs joués", 2], ["Minutes", 149], ["Min / match", 75], ["Buts", 0],
  ]);
  expect(recentForm(raw, ["FINISHED","TIMED"])).toEqual([]);
  expect(recentForm(raw, ["FINISHED"])).toEqual([]);
  expect(recentForm(null, ["FINISHED"])).toEqual([]);
});
