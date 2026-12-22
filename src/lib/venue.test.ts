import {it,expect} from "vitest";
import {byVenue} from "./venue";
import {assess,preview} from "./history";
import type {Match,StandingRow} from "./types";
import type {Forecast} from "./data";
const home={id:1,name:"A",shortName:"A"},away={id:2,name:"B",shortName:"B"};
const rows=[home,away].map(team=>({team,played:1})) as StandingRow[];
const m={id:1,home,away,utcDate:"2026-01-01T10:00Z",stage:"LEAGUE_STAGE",status:"FINISHED",score:{home:1,away:2},events:[{type:"GOAL",teamId:2,player:"René",related:"Sam"}]} as Match;
it("splits league phase by venue excluding knockout games and duplicates",()=>{
 const games=[m,m,{...m,id:2,stage:"FINAL"}];
 expect(byVenue(rows,games,"home")[0]).toMatchObject({played:0,team:away});
 expect(byVenue(rows,games,"away")[0]).toMatchObject({points:3,goalsFor:2,goalsAgainst:1,team:away});
 expect(byVenue(rows,[],"home")).toEqual([]);
});
const f={topScore:{home:1,away:2},scorers:[{teamId:2,name:"Rene"}],assisters:[{teamId:2,name:"Sam"}]} as Forecast;
const pick=preview({...m,status:"TIMED"},f,1)!;
it("rejects retroactive and rescheduled predictions",()=>{
 expect(preview(m,f,1)).toBeNull();
 expect(preview({...m,status:"TIMED"},f,Date.parse(m.utcDate))).toBeNull();
 expect(assess({...pick,at:Date.parse(m.utcDate)},m)).toBeNull();
 expect(assess({...pick,kick:"2026-01-03"},m)).toBeNull();
});
it("compares the correct side and excludes own goals",()=>{
 expect(assess(pick,m)).toMatchObject({result:true,exact:true,goals:["Rene"],passes:["Sam"]});
 expect(assess({...pick,h:3},{...m,events:[{...m.events[0],type:"OWN_GOAL"}]})).toMatchObject({hit:false});
 expect(assess(pick,{...m,events:[{...m.events[0],teamId:1}]} )?.passes).toEqual([]);
});
