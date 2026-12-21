import {it,expect,vi} from "vitest";
import {NextRequest} from "next/server";
import {middleware} from "../middleware";
vi.mock("./auth-service",()=>({prefix:"test-",auth:async (_:string,_body:unknown,t:string)=>t==="valid"?{id:"a",email_confirmed_at:"yes"}:null}));
const run=(path:string,token="")=>middleware(new NextRequest("https://example.org"+path,{headers:{cookie:"test-access="+token,"accept-language":"es-ES","x-think-user":"1"}}));
it("allows public football pages and ignores unverified account headers",async()=>{
 for(const path of ["/","/club/1","/live","/player/1","/match/1","/compare","/probabilites","/api/search"]){
 const r=await run(path,"invalid");
 expect(r.status).toBe(200);
 expect(r.headers.get("x-middleware-request-x-think-user")).toBe("0");
 expect(r.headers.get("x-middleware-request-cookie")).toContain("ts-lang=es");
 }
});
it("keeps gated destinations and their APIs private",async()=>{
 for(const path of ["/myside","/parier?club=OL"]){
 expect(new URL((await run(path)).headers.get("location")!).searchParams.get("next")).toBe(path);
 expect((await run(path,"valid")).status).toBe(200);
 }
 for(const path of ["/parier/players","/parier/odds","/api/myside"])expect((await run(path)).status).toBe(401);
});
