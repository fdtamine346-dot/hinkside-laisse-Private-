import {it,expect} from "vitest";
import {localDay,language,zone,returnPath} from "./locale";
it("groups late kickoffs by local calendar",()=>{
 const d=new Date("2026-12-19T20:00:00Z");
 for(const z of ["Europe/Paris","Europe/Madrid"]) expect(localDay(d,z)).toBe("2026-12-19");
 for(const z of ["Australia/Sydney","Australia/Perth"]) expect(localDay(d,z)).toBe("2026-12-20");
 expect(localDay(d,"Australia/Perth",-1)).toBe("2026-12-19");
});
it("uses summer time and handles bad preferences",()=>{
 expect(localDay(new Date("2026-07-01T22:30Z"),"Europe/Paris")).toBe("2026-07-02");
 expect(zone("invalid")).toBe("UTC");
 expect(language("__proto__")).toBe("fr");
});
it("keeps returns on site",()=>{
 for(const v of ["//evil.org","/\\evil.org","/connexion","https://example.com"])expect(returnPath(v)).toBe("/");
 expect(returnPath("/live?day=2")).toBe("/live?day=2");
});

it("ties each country to its own clock even when travelling", async()=>{
 const {countryZone}=await import("./locale");
 const kickoff=new Date("2026-12-19T20:00:00Z");
 for(const [lang,device,expected] of [
   ["fr","Australia/Perth","21:00"],["es","Australia/Perth","21:00"],
   ["es","Atlantic/Canary","20:00"],["en","Europe/Madrid","04:00"],
   ["en","Australia/Sydney","07:00"],["en","Australia/Perth","04:00"]
 ] as const){
   expect(kickoff.toLocaleTimeString("en-GB",{timeZone:countryZone(lang,device),hour:"2-digit",minute:"2-digit"})).toBe(expected);
 }
});
