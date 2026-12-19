import { NextRequest,userAgent } from "next/server";
import { rpc } from "@/lib/visits";
import { language,zone } from "@/lib/locale";

export async function POST(req:NextRequest){
  if(req.headers.get("origin")!==req.nextUrl.origin || req.cookies.get("ts-visits")?.value!=="yes"
    || req.headers.get("content-type")!=="application/json") return new Response(null,{status:403});
  const p=(await req.json().catch(()=>null))?.path;
  if(typeof p!=="string" || !/^\/(live|compare|parier|probabilites(\/\d{1,12})?|myside|conseils|sources|plus|ai|competition\/[A-Za-z0-9]{1,12}|(player|club|match)\/\d{1,12})?$/.test(p))
    return new Response(null,{status:400});
  const type=userAgent(req).device.type;
  const ok=await rpc("ts_record",{p,l:language(req.cookies.get("ts-lang")?.value),z:zone(req.cookies.get("ts-zone")?.value),
    d:type==="mobile"?"Mobile":type==="tablet"?"Tablet":"Desktop"});
  return new Response(null,{status:ok?204:503});
}
export async function DELETE(req:NextRequest){
  if(req.headers.get("origin")!==req.nextUrl.origin) return new Response(null,{status:403});
  return new Response(null,{status:await rpc("ts_forget")?204:503});
}
