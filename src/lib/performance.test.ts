import { it, expect } from "vitest";
import { rating, metricsFor, profileId } from "./performance";

it("keeps zero counts and omits missing data", () => {
  expect(metricsFor({goals:{total:0}}, true)).toEqual([["Buts",0]]);
  expect(metricsFor({goals:{total:0}})).toEqual([]);
});
it("separates missing ratings from valid ratings", () => {
  expect(rating({games:{rating:"7.20"}})).toBe("7,2");
  expect(rating({games:{rating:11}})).toBeUndefined();
  expect(rating()).toBeUndefined();
});
it("rejects ambiguous links", () => {
  const squad = [{name:"Bukayo Saka",id:4}];
  expect(profileId("B. Saka",squad)).toBe(4);
  expect(profileId("B. Saka",[...squad,{name:"Ben Saka",id:8}])).toBeUndefined();
});
