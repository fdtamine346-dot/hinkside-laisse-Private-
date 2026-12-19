"use client";
import { useEffect,useState } from "react";
import { usePathname } from "next/navigation";
import { Privacy,cookie,syncZone } from "./Preferences";
import { language,type Lang } from "@/lib/locale";
import { localize } from "@/lib/messages";

export function Runtime({lang,entry}:{lang:Lang;entry:boolean}) {
  const path=usePathname();
  const [consent,set]=useState("");
  useEffect(()=>{
    let stop=()=>{};
    function update(){
      stop();
      const current=language(cookie("ts-lang")||lang);
      document.documentElement.lang=current;
      stop=localize(current);
    }
    update();
    window.addEventListener("ts-language",update);
    return ()=>{stop();window.removeEventListener("ts-language",update);};
  },[lang]);
  useEffect(()=>{
    if(entry) return;
    const read=()=>set(cookie("ts-visits")||"ask");
    const tz=()=>{if(syncZone())location.reload();};
    tz();read();
    window.addEventListener("ts-consent",read);
    window.addEventListener("thinkside:prefs",tz);
    return ()=>{window.removeEventListener("ts-consent",read);window.removeEventListener("thinkside:prefs",tz);};
  },[entry,path]);
  useEffect(()=>{
    if(entry || consent!=="yes" || path.startsWith("/myside/dashboard") || path==="/diagnostic") return;
    const id=setTimeout(()=>{
      if(document.visibilityState==="visible" && cookie("ts-visits")==="yes")
        void fetch("/api/visits",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({path})}).catch(()=>{});
    },300);
    return ()=>clearTimeout(id);
  },[path,entry,consent]);
  return !entry && consent==="ask" && path!=="/myside" ?
    <aside className="mx-auto max-w-2xl bg-surface px-3 py-2"><Privacy lang={lang}/></aside>:null;
}
