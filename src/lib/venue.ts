import type { Match, StandingRow } from "./types";
export function byVenue(total: StandingRow[], matches: Match[], side:"home"|"away"){
 const rows=new Map<number,StandingRow>(total.map(({team})=>[team.id,{team,position:0,played:0,won:0,draw:0,lost:0,points:0,goalsFor:0,goalsAgainst:0,goalDifference:0,form:""}]));
 const seen=new Set<number>();
 for(const m of [...matches].sort((a,b)=>a.utcDate.localeCompare(b.utcDate))){
  if(!["FINISHED","AWARDED"].includes(m.status)||seen.has(m.id)||!rows.has(m.home.id)||!rows.has(m.away.id))continue;
  if(m.stage && !["REGULAR_SEASON","LEAGUE_STAGE","LEAGUE_PHASE","GROUP_STAGE"].includes(m.stage))continue;
  const r=rows.get(m[side].id)!,a=m.score[side],b=m.score[side==="home"?"away":"home"];
  if(a==null||b==null)continue;
  seen.add(m.id);r.played++;r.goalsFor+=a;r.goalsAgainst+=b;r.goalDifference+=a-b;
  const result=a>b?"W":a===b?"D":"L";
  if(a>b){r.won++;r.points+=3;}else if(a===b){r.draw++;r.points++;}else r.lost++;
  r.form=[result,...(r.form?r.form.split(","):[])].slice(0,5).join(",");
 }
 if(!seen.size || total.reduce((s,r)=>s+r.played,0)!==2*seen.size)return [];
 return [...rows.values()].sort((a,b)=>b.points-a.points||b.goalDifference-a.goalDifference||b.goalsFor-a.goalsFor||a.team.name.localeCompare(b.team.name)).map((r,i)=>({...r,position:i+1}));
}
