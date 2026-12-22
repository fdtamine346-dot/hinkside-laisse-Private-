"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {assess,type Saved,type PickRecord} from "@/lib/history";
import type {Match} from "@/lib/types";
const key="thinkside.forecasts.1";
function read():Saved[]{try{return JSON.parse(localStorage.getItem(key)||"[]")}catch{return []}}
function write(rows:Saved[]){try{localStorage.setItem(key,JSON.stringify(rows))}catch{}}
export function RecordPick({pick}:{pick:PickRecord|null}){
 useEffect(()=>{
  if(!pick||Date.now()>=Date.parse(pick.kick))return;
  const rows=read();
  if(!rows.some(x=>x.id===pick.id))write([pick,...rows]);
 },[pick]);
 return null;
}
function Badges({p}:{p:Saved}){
 const g=p.grade;
 if(!g)return null;
 return <div className="flex flex-wrap items-center gap-2 px-4 pb-3 text-xs">
  <span className="text-muted">ThinkPredict · {p.h}–{p.a}</span>
  {g.result&&<b className="text-accent">✓ Bon résultat</b>}
  {g.exact&&<b className="rounded-full bg-brand px-2 py-1 text-night">✓ Score exact</b>}
  {g.goals.map(n=><b key={n} className="text-accent">✓ But · {n}</b>)}
  {g.passes.map(n=><b key={n} className="text-accent">✓ Passe · {n}</b>)}
  {g.missing&&<span>Détails des buts incomplets</span>}
 </div>
}
export function History({pool,children}:{pool:Match[];children:React.ReactNode}){
 const [rows,set]=useState<Saved[]>([]);
 const [tab,select]=useState(0);
 useEffect(()=>{
  let done=false;
  const ctl=new AbortController();
  const initial=read();
  function update(m:Match){
    const all=read(),p=all.find(x=>x.id===m.id);
    if(!p||done)return;
    const grade=assess(p,m);
    if(grade&&(!p.grade||!grade.missing)){p.grade=grade;write(all);set(all)}
  }
  set(initial);
  for(const p of initial){
   const m=pool.find(x=>x.id===p.id);
   if(m&&m.status==="FINISHED"&&!p.grade)update(m);
  }
  async function fill(){
   for(const p of read().filter(x=>(!x.grade||x.grade.missing)&&Date.parse(x.kick)+95*60000<Date.now()).sort((x,y)=>Number(Boolean(x.grade))-Number(Boolean(y.grade))).slice(0,4)){
    if(done)return;
    try{const m=await fetch("/api/recap?id="+p.id,{signal:ctl.signal}).then(r=>r.json());if(m)update(m)}catch{}
   }
  }
  void fill();
  return ()=>{done=true;ctl.abort()};
 },[pool]);
 const scores=rows.filter(x=>x.grade),wins=scores.filter(x=>x.grade?.hit);
 return <>
 <div className="flex flex-wrap gap-2">{["Matchs","Réussites","Bilan complet"].map((l,i)=><button key={i} aria-pressed={tab===i} className={`chip ${tab===i?"!bg-brand !text-night":""}`} onClick={()=>select(i)}>{l}{i===1&&` · ${wins.length}`}</button>)}</div>
 {tab===0?<Board.Provider value={rows}>{children}</Board.Provider>:<section className="card grid gap-3 p-5">
 <h2 className="section-title">{wins.length} / {scores.length} · Matchs avec au moins une réussite</h2>
 <p className="text-sm text-muted">Premier pronostic consulté avant le coup d’envoi sur cet appareil. Bilan à la fin du temps réglementaire, hors matchs prolongés. Seuls les événements confirmés sont comptés.</p>
 {!scores.length&&<Link className="text-accent" href="/probabilites">Consulter les prochains pronostics →</Link>}
 {(tab===1?wins:scores).map(p=><div key={p.id} className="rounded-xl bg-surface-2">
 <Link className="flex justify-between p-4 font-bold" href={"/match/"+p.id}>{p.title} <span>{p.grade?.score}</span></Link>
 <Badges p={p}/>
 <details className="px-4 pb-3 text-xs"><summary className="cursor-pointer">{new Date(p.at).toLocaleString()} · Pronostic initial</summary>
 <p>Buteurs · {p.scorers.map(x=>x.name).join(", ")||"—"}</p><p>Passeurs · {p.assists.map(x=>x.name).join(", ")||"—"}</p></details>
 </div>)}
 </section>}
 </>
}
import {createContext,useContext} from "react";
const Board=createContext<Saved[]>([]);
export function LiveBadges({id}:{id:number}){
 const p=useContext(Board).find(x=>x.id===id);
 return p?<Badges p={p}/>:null;
}
