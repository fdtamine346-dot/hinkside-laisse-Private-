"use client";
import { useState, useEffect } from "react";

type Game = { id:number; home:string; away:string; date:string; league:string };
const dateLabel = (iso:string) => new Date(iso).toLocaleString("fr-FR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit",timeZone:"Europe/Paris"});

export function Slip({ games }: { games:Game[] }) {
  const [now, setNow] = useState(0);
  const [choices, setChoices] = useState<Record<number,string>>({});
  const [search,setSearch] = useState("");
  const [copied,setCopied] = useState("");
  const [adult,setAdult] = useState(false);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 10000);
    return () => clearInterval(timer);
  },[]);
  const upcoming = games.filter(g => Date.parse(g.date)>now);
  const shown = upcoming.filter(g => [g.home,g.away,g.league].join(" ").toLowerCase().includes(search.toLowerCase().trim()));
  const selected = upcoming.filter(g => choices[g.id]);
  const summary = selected.map(g => dateLabel(g.date)+" · "+g.home+" – "+g.away+" → "+choices[g.id]).join("\n");
  function pick(id:number,value:string) {
    setCopied("");
    setChoices(prev => ({...prev,[id]: prev[id]===value ? "" : value}));
  }
  return <div className="grid items-start gap-5 lg:grid-cols-[1.6fr_1fr]">
    <div className="grid min-w-0 gap-3">
      <a className="text-accent lg:hidden" href="#ticket">Voir ma sélection ({selected.length}) ↓</a>
      <input type="search" aria-label="Rechercher" placeholder="Équipe ou compétition" className="min-w-0 rounded-xl border border-line bg-surface p-3" value={search} onChange={e=>setSearch(e.target.value)} />
      {!shown.length && <p>Aucun match à venir pour cette recherche.</p>}
      {shown.map(g=><div key={g.id} className="rounded-2xl border border-line bg-surface p-4">
        <p className="mb-3 text-sm text-muted">{g.league} · {dateLabel(g.date)} (Paris)</p>
        <div className="grid grid-cols-[1fr_auto_1fr] gap-2">
          {[g.home,"Nul",g.away].map((v,i)=><button key={i} aria-pressed={choices[g.id]===v} onClick={()=>pick(g.id,v)}
            className="rounded-xl border border-line bg-surface-2 p-3 text-sm font-semibold aria-pressed:bg-brand aria-pressed:text-night">{v}</button>)}
        </div>
      </div>)}
    </div>
    <aside id="ticket" className="grid scroll-mt-20 gap-4 rounded-3xl border border-line bg-surface p-5 lg:sticky lg:top-20 lg:max-h-[80vh] lg:overflow-auto">
      <h2 className="text-xl font-bold">Ma sélection ({selected.length})</h2>
      {!selected.length ? <p>Choisis une équipe ou un match nul.</p> : <>
        {selected.map(g=><button key={g.id} className="border-b border-line pb-2 text-left text-sm" onClick={()=>pick(g.id,choices[g.id])}>
          {g.home} – {g.away} · {dateLabel(g.date)}<br/><b className="text-accent">{choices[g.id]}</b> · Retirer
        </button>)}
        <button className="rounded-full bg-brand p-3 font-bold text-night" onClick={async()=>{
          try { await navigator.clipboard.writeText(summary); setCopied("Sélection copiée."); }
          catch { setCopied("manual"); }
        }}>Copier ma sélection</button>
        {copied==="manual" ? <textarea aria-label="Sélection à copier manuellement" readOnly value={summary} onFocus={e=>e.target.select()} /> : <span role="status">{copied}</span>}
        <p className="text-sm">Les liens ouvrent la rubrique football. Reporte tes choix et vérifie les cotes chez l’opérateur. Aucun pari ni paiement sur ThinkSide.</p>
        <label><input type="checkbox" checked={adult} onChange={e=>setAdult(e.target.checked)} /> Je confirme avoir au moins 18 ans.</label>
        {adult && <div className="flex flex-wrap gap-4 font-semibold text-accent">
          <a target="_blank" rel="noopener noreferrer" href="https://www.betclic.fr/football-s1">Betclic ↗</a>
          <a target="_blank" rel="noopener noreferrer" href="https://www.winamax.fr/paris-sportifs/sports/1">Winamax ↗</a>
        </div>}
      </>}
    </aside>
  </div>;
}
