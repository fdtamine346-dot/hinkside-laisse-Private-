"use client";
import {useState} from "react";
import { LocalTime } from "@/components/LocalTime";

export type Visit={account:string;email:string;visited:string;page:string;device:string;lang:string;zone:string};
export function Activity({all,days,now}:{all:Visit[];days:number;now:number}){
  const [query,setQuery]=useState("");
  const q=query.trim().toLowerCase();
  const rows=all.filter(v=>[v.email,v.page,v.zone,v.device,v.lang].some(s=>s?.toLowerCase().includes(q)));
  const accounts=new Map<string,Visit[]>();
  for(const v of rows){
    const list=accounts.get(v.account)??[];
    list.push(v);accounts.set(v.account,list);
  }
  const active=[...accounts.values()].filter(a=>Date.parse(a[0].visited)>now-300000).length;
  function ranking(field:"page"|"zone"|"device"|"lang"){
    const map=new Map<string,number>();
    for(const v of rows)map.set(v[field],(map.get(v[field])||0)+1);
    return [...map].sort((a,b)=>b[1]-a[1]).slice(0,6).map(([k,n])=>
      <div key={k} className="mt-3 text-sm"><div className="flex justify-between gap-3"><span>{k}</span><b>{n}</b></div>
        <div className="mt-1 h-1.5 rounded bg-surface-2"><div className="h-full rounded bg-brand" style={{width:n/rows.length*100+"%"}}/></div></div>);
  }
  return <div className="grid gap-5">
    <section className="rounded-3xl bg-night p-6 text-white">
      <a href="/myside#parametres" className="text-sm text-brand">← MySide</a>
      <h1 className="my-3 text-3xl font-bold">Dashboard</h1>
      <p>Comptes ayant accepté la mesure d’audience uniquement.</p>
      <div className="mt-6 flex flex-wrap gap-3">{[1,7,30].map(n=><a key={n} className={"rounded-full px-4 py-2 "+(n===days?"bg-brand text-night":"border border-white/40")} href={"?days="+n}>{n===1?"24 h":n===7?"7 jours":"30 jours"}</a>)}</div>
    </section>
    <div className="flex flex-wrap gap-3"><input type="search" className="min-w-0 flex-1 rounded-xl border border-line bg-surface p-3" value={query} onChange={e=>setQuery(e.target.value)} placeholder="E-mail, page, langue, fuseau…"/></div>
    {all.length===5000 && <p>Limité aux 5 000 dernières vues.</p>}
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{[["Visiteurs uniques",accounts.size],["Pages vues",rows.length],["Actifs sur 5 min",active],["Vues par compte",accounts.size?(rows.length/accounts.size).toFixed(1):"—"]].map(([k,v])=><div key={k} className="card p-4"><span className="text-sm text-muted">{k}</span><div className="mt-2 text-3xl font-bold">{v}</div></div>)}</div>
    {!rows.length?<p className="card p-6">Aucune visite sur cette période.</p>:<>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{(["page","zone","device","lang"] as const).map((k,i)=><section key={k} className="card p-4"><h2 className="font-bold">{["Pages","Fuseaux horaires","Appareils","Langues"][i]}</h2>{ranking(k)}</section>)}</div>
      <h2 className="section-title">Historique par compte</h2>
      <div className="card divide-y divide-line">{[...accounts.values()].map(list=><details key={list[0].account} className="p-4">
        <summary className="cursor-pointer break-all font-semibold">{list[0].email} · {list.length} · <LocalTime iso={list[0].visited} mode="datetime"/></summary>
        {list.map((v,i)=><div key={i} className="mt-3 grid gap-1 text-sm md:grid-cols-4"><LocalTime iso={v.visited} mode="datetime"/><span>{v.page}</span><span>{v.zone}</span><span>{v.device} · {v.lang}</span></div>)}
      </details>)}</div>
    </>}
  </div>;
}
