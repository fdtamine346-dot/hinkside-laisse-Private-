import "server-only";
import { cookies } from "next/headers";
import { base, key, prefix } from "./auth-service";
import { member } from "./account";

export async function rpc<T>(name:"ts_record"|"ts_owner"|"ts_activity"|"ts_forget",args:Record<string,string|number>={}) {
  const token=(await cookies()).get(prefix+"access")?.value;
  if(!token || !key || !base?.startsWith("https://")) return null;
  try {
    const res=await fetch(base+"/rest/v1/rpc/"+name,{
      method:"POST",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(6000),
      headers:{apikey:key,Authorization:"Bearer "+token,"Content-Type":"application/json"},
      body:JSON.stringify(args)
    });
    if(!res.ok) return null;
    return res.status===204 ? true as T : await res.json() as T;
  } catch {return null;}
}
export async function isOwner(){
  return Boolean(await member()) && await rpc<boolean>("ts_owner")===true;
}
