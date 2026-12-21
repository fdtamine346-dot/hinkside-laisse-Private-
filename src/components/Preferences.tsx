"use client";

import { languages, zone, type Lang } from "@/lib/locale";
import { readPrefs } from "./myside-store";

export function cookie(key:string) {
  return document.cookie.split("; ").find(p=>p.startsWith(key+"="))?.slice(key.length+1);
}
export function remember(k:string,v:string) {
  document.cookie=k+"="+v+"; Path=/; SameSite=Lax; Max-Age=31536000"+(location.protocol==="https:"?"; Secure":"");
}
export function syncZone() {
  const manual=readPrefs().timeZone;
  const tz=manual && manual!=="auto" ? zone(manual) :
    zone(Intl.DateTimeFormat().resolvedOptions().timeZone);
  if (cookie("ts-zone")===tz) return false;
  remember("ts-zone",tz);
  return cookie("ts-zone")===tz;
}
export function Languages({lang,choose}:{lang?:Lang;choose?:(v:Lang)=>void}) {
  return <div translate="no" className="flex flex-wrap justify-center gap-1 py-2">
    {(Object.keys(languages) as Lang[]).map(key=>
      <button type="button" lang={key} key={key} aria-pressed={lang===key}
        className={"rounded-full px-3 py-2 text-sm font-semibold "+(lang===key?"bg-brand text-night":"text-ink hover:bg-surface-2")}
        onClick={()=>{
          remember("ts-lang",key);
          if(choose)choose(key);else location.reload();
        }}>{languages[key]}</button>)}
  </div>;
}
