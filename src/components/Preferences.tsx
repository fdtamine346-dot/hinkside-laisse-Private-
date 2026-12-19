"use client";

import { countries, countryZone, languages, language, zone, type Lang } from "@/lib/locale";
import { readPrefs, writePrefs } from "./myside-store";

export function cookie(key:string) {
  return document.cookie.split("; ").find(p=>p.startsWith(key+"="))?.slice(key.length+1);
}
export function remember(k:string,v:string) {
  document.cookie=k+"="+v+"; Path=/; SameSite=Lax; Max-Age=31536000"+(location.protocol==="https:"?"; Secure":"");
}
export function syncZone() {
  const manual=readPrefs().timeZone;
  const tz=manual && manual!=="auto" ? zone(manual) :
    countryZone(language(cookie("ts-lang")), Intl.DateTimeFormat().resolvedOptions().timeZone);
  if (cookie("ts-zone")===tz) return false;
  remember("ts-zone",tz);
  return cookie("ts-zone")===tz;
}
export function Languages({lang,choose}:{lang?:Lang;choose?:(v:Lang)=>void}) {
  const initial=!!choose && !lang;
  return <div className={initial?"mx-auto mt-7 grid max-w-md gap-3":"flex flex-wrap justify-center gap-2 py-3"} translate="no">
    {(Object.keys(countries) as Lang[]).map(key=>
      <button type="button" lang={key} key={key} aria-pressed={lang===key}
        className={(initial?"flex w-full items-center justify-between rounded-2xl bg-white/10 p-5 text-left text-white hover:bg-white/20 ":
          "rounded-full px-3 py-2 text-sm "+(lang===key?"border-brand bg-brand text-night":"border-line bg-surface text-ink"))+" cursor-pointer border font-semibold transition"}
        onClick={()=>{
          remember("ts-lang",key);
          remember("ts-country",key);
          writePrefs({...readPrefs(),timeZone:"auto"});
          syncZone();
          if(choose) choose(key); else location.reload();
        }}>
        <span>{countries[key]}</span>
        <span className={initial?"text-sm text-emerald-200":"ml-1 hidden font-normal sm:inline"}>{languages[key]}{initial?"  →":""}</span>
      </button>)}
  </div>;
}
