"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { cookie,syncZone,remember } from "./Preferences";
import { language,type Lang } from "@/lib/locale";
import { localize } from "@/lib/messages";

export function Runtime({lang,entry}:{lang:Lang;entry:boolean}) {
  const path=usePathname();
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
    if(!cookie("ts-lang")) remember("ts-lang",lang);
    if(entry) return;
    const tz=()=>{if(syncZone())location.reload();};
    tz();
    window.addEventListener("thinkside:prefs",tz);
    return ()=>{window.removeEventListener("thinkside:prefs",tz);};
  },[entry,path,lang]);
  return null;
}
