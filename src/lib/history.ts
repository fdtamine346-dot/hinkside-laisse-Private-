import type {Forecast} from "./data";
import type {Match} from "./types";
import {fold} from "./text";

export function preview(m:Match,f:Forecast,at=Date.now()){
 if(!["TIMED","SCHEDULED"].includes(m.status)||!(at<Date.parse(m.utcDate)))return null;
 const players=(list:Forecast["scorers"])=>list.map(({teamId,name})=>({teamId,name}));
 return {id:m.id,at,kick:m.utcDate,home:m.home.id,away:m.away.id,title:m.home.shortName+" – "+m.away.shortName,
   h:f.topScore.home,a:f.topScore.away,scorers:players(f.scorers),assists:players(f.assisters)};
}
export type PickRecord=NonNullable<ReturnType<typeof preview>>;
export function assess(p:PickRecord,m:Match){
 const {home:h,away:a}=m.score;
 if(p.id!==m.id||p.home!==m.home.id||p.away!==m.away.id||m.status!=="FINISHED"||h==null||a==null||
   !(p.at<Date.parse(m.utcDate))||Date.parse(p.kick)!==Date.parse(m.utcDate)||m.score.duration&&m.score.duration!=="REGULAR")return null;
 const events=m.events.filter(e=>e.type==="GOAL"||e.type==="PENALTY");
 const hits=(list:PickRecord["scorers"],key:"player"|"related")=>list.filter(x=>events.some(e=>e.teamId===x.teamId&&e[key]&&fold(e[key])===fold(x.name))).map(x=>x.name);
 const goals=hits(p.scorers,"player"),passes=hits(p.assists,"related");
 const result=Math.sign(h-a)===Math.sign(p.h-p.a);
 return {result,exact:h===p.h&&a===p.a,goals,passes,score:h+"–"+a,hit:result||goals.length+passes.length>0,
 missing:m.events.filter(e=>["GOAL","PENALTY","OWN_GOAL"].includes(e.type)).length<h+a};
}
export type Saved=PickRecord & {grade?:ReturnType<typeof assess>};
