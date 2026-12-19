"use client";
import { useEffect, useState } from "react";
import { languages, language, zone, type Lang } from "@/lib/locale";
import { readPrefs } from "./myside-store";

export function cookie(key:string) {
  return document.cookie.split("; ").find(p=>p.startsWith(key+"="))?.slice(key.length+1);
}
export function remember(k:string,v:string) {
  document.cookie=k+"="+v+"; Path=/; SameSite=Lax; Max-Age=31536000"+(location.protocol==="https:"?"; Secure":"");
}
export function syncZone() {
  const manual=readPrefs().timeZone;
  const tz=zone(manual && manual!=="auto" ? manual : Intl.DateTimeFormat().resolvedOptions().timeZone);
  if (cookie("ts-zone")===tz) return false;
  remember("ts-zone",tz);
  return cookie("ts-zone")===tz;
}
export function Languages({lang,choose}:{lang?:Lang;choose?:(v:Lang)=>void}) {
  return <div className="flex flex-wrap justify-center gap-2 py-3" translate="no">
    {Object.entries(languages).map(([key,label])=>
      <button type="button" lang={key} key={key} aria-pressed={lang===key}
        className={"rounded-full border px-4 py-2 text-sm font-semibold "+(lang===key?"border-brand bg-brand text-night":"border-line bg-surface text-ink")}
        onClick={()=>{
          remember("ts-lang",key);
          syncZone();
          if(choose) choose(language(key)); else location.reload();
        }}>{label}</button>)}
  </div>;
}
export function Privacy({lang}:{lang:Lang}) {
  const [choice,set]=useState<string>();
  useEffect(()=>set(cookie("ts-visits")),[ ]);
  const [copy,yes,no]={
    fr:["Partager avec le créateur mon e-mail de compte, les pages consultées, les dates, la langue, le fuseau et le type d’appareil pour mesurer l’audience pendant 30 jours. Facultatif, modifiable dans MySide.","Accepter","Refuser"],
    en:["Share my account email, pages viewed, dates, language, time zone and device type with the creator for 30-day audience analytics. Optional. Change this in MySide.","Accept","Decline"],
    es:["Compartir con el creador mi correo, páginas vistas, fechas, idioma, zona horaria y tipo de dispositivo para medir la audiencia durante 30 días. Es opcional y se puede cambiar en MySide.","Aceptar","Rechazar"]
  }[lang];
  return <div translate="no" className="mx-auto max-w-2xl rounded-2xl border border-line p-4 text-sm">
    <p>{copy}</p><div className="mt-3 flex gap-2">{[yes,no].map((label,i)=>{
      const v=i?"no":"yes";
      return <button key={v} type="button" aria-pressed={choice===v} className={"rounded-xl border border-line px-4 py-2 "+(choice===v?"bg-night text-white":"")} onClick={()=>{
        remember("ts-visits",v);set(v);window.dispatchEvent(new Event("ts-consent"));
        if(i && location.pathname==="/myside") void fetch("/api/visits",{method:"DELETE"});
      }}>{label}</button>;
    })}</div>
  </div>;
}
