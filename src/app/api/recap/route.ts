import * as fd from "@/lib/providers/football-data";
import * as af from "@/lib/providers/api-football";
export async function GET(req:Request){
 const id=Number(new URL(req.url).searchParams.get("id"));
 if(!Number.isSafeInteger(id)||id<=0)return new Response(null,{status:400});
 const r=await fd.getMatch(id);
 if(!r.ok||r.data.status!=="FINISHED")return Response.json(null);
 const m=r.data;
 if(af.apiFootballEnabled()&&!m.events.some(e=>e.type==="GOAL"||e.type==="PENALTY")&&((m.score.home||0)+(m.score.away||0))){
  const fx=await af.findFixtureId(m.utcDate,m.home.name,m.away.name);
  if(fx)m.events=await af.getEvents(fx,{home:m.home,away:m.away});
 }
 return Response.json(m);
}
