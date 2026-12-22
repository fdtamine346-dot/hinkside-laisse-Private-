import Link from "next/link";
import type { Metadata } from "next";
import { Suspense,cache } from "react";
import * as fd from "@/lib/providers/football-data";
import { LEAGUE_COMPETITIONS,indexedLeague, compName, dataStatus } from "@/lib/data";
import { Crest, Portrait } from "@/components/media";
import { ComparePicker } from "@/components/ComparePicker";
import { Notice } from "@/components/football";
import { SetupNotice } from "@/components/SetupNotice";
import { ThinkAIPanel } from "@/components/ThinkAIPanel";
import { age, posFr } from "@/lib/text";

export const metadata: Metadata = { title: "ThinkCompare" };

import * as af from "@/lib/providers/api-football";
import {seasonTotals,seasonWindow} from "@/lib/player-season";
import type {Person,DataResult} from "@/lib/types";
const person=cache(async (n:number,hint?:string):Promise<DataResult<Person>>=>{
  if(hint&&LEAGUE_COMPETITIONS.has(hint)){
    const teams=await fd.getCompetitionTeams(hint);
    if(teams.ok)for(const t of teams.data.teams){
      const player=t.squad.find(x=>x.id===n);
      if(player)return {ok:true,data:{...player,currentTeam:t,source:t.source}};
    }
  }
  return fd.getPerson(n);
});
const load=cache(async (id?:string,hint?:string)=>{
  const n=Number(id);
  if(!Number.isSafeInteger(n)||n<=0)return null;
  const p=await person(n,hint);
  if(!p.ok)return {error:p.message};
  const t=p.data.currentTeam;
  const photos=t&&af.apiFootballEnabled()?af.getSquadPhotos(t.name):Promise.resolve(new Map<string,{apiId:number}>());
  const roster=t&&"squad" in t&&hint&&LEAGUE_COMPETITIONS.has(hint)?hint:undefined;
  const team=t&&!roster?await fd.getTeam(t.id):null;
  let code=roster??(team?.ok?team.data.competitions.find(c=>LEAGUE_COMPETITIONS.has(c.code))?.code:undefined)??indexedLeague(n,t?.id);
  if(!code&&t){
    const games=await fd.getTeamMatches(t.id);
    if(games.ok)code=games.data.filter(m=>LEAGUE_COMPETITIONS.has(m.competition.code)).sort((a,b)=>Math.abs(Date.parse(a.utcDate)-Date.now())-Math.abs(Date.parse(b.utcDate)-Date.now()))[0]?.competition.code;
  }
  if(!code&&(!t||t.area==="Brazil"||p.data.nationality==="Brazil")){
    const br=await fd.getCompetitionTeams("BSA");
    const club=br.ok?br.data.teams.find(x=>(!t||t.id===x.id)&&x.squad.some(player=>player.id===n)):undefined;
    if(club)code="BSA";
  }
  const w=seasonWindow(code);
  const profile=roster?fd.getPerson(n):null;
  const [pm,sc,details,st,full]=await Promise.all([
    fd.getPersonMatches(n,100,{...w,code}),
    code?fd.getAllScorers(code):null,
    photos.then(map=>af.playerDetails(p.data,map,w.year,w.from,code)),
    code?fd.getStandings(code):null,profile,
  ]);
  const ranking=sc?.ok?sc.data.find(s=>s.player.id===n):undefined;
  const stats=seasonTotals(pm.ok?pm.data.aggregations:null,details.rows,ranking);
  const row=st?.ok?st.data.total.find(r=>r.team.id===t?.id):undefined;
  const report=details.reports.find(r=>Date.parse(r.date)>Date.now()-7*86400000);
  return {person:full?.ok&&full.data.currentTeam?.id===t?.id?full.data:p.data,scope:code?compName(code):"Toutes compétitions suivies",stats,label:w.label,report,row,teamCount:st?.ok?st.data.total.length:null};
});
type Loaded = NonNullable<Awaited<ReturnType<typeof load>>>;
const ok = (x: Loaded | null): x is Extract<Loaded, { person: unknown }> => Boolean(x && "person" in x);

function Bar({ label, a, b, fmt = (v: number) => String(v), note }: { label: string; a: number | null; b: number | null; fmt?: (v: number) => string; note?: string }) {
  const max = Math.max(a ?? 0, b ?? 0) || 1;
  return (
    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 py-2.5">
      <div className="flex items-center justify-end gap-2"><span className={`text-sm font-bold tabular ${a !== null && b !== null && a > b ? "text-accent" : ""}`}>{a === null ? "—" : fmt(a)}</span><div className="h-2 w-full max-w-[180px] overflow-hidden rounded-full bg-surface-2"><div className="ml-auto h-full rounded-full bg-accent" style={{ width: `${((a ?? 0) / max) * 100}%` }} /></div></div>
      <div className="w-32 text-center text-xs text-muted">{label}{note && <span className="block text-[10px]">{note}</span>}</div>
      <div className="flex items-center gap-2"><div className="h-2 w-full max-w-[180px] overflow-hidden rounded-full bg-surface-2"><div className="h-full rounded-full bg-night dark:bg-white" style={{ width: `${((b ?? 0) / max) * 100}%` }} /></div><span className={`text-sm font-bold tabular ${a !== null && b !== null && b > a ? "text-accent" : ""}`}>{b === null ? "—" : fmt(b)}</span></div>
    </div>
  );
}

export default async function Compare({ searchParams }: { searchParams: Promise<{ a?: string; b?: string; aLeague?:string;bLeague?:string }> }) {
  if (!dataStatus().footballData) return <SetupNotice />;
  const sp = await searchParams;
  return (
    <div className="grid gap-6">
      <div>
        <div className="text-[11px] font-bold uppercase tracking-[.14em] text-accent">ThinkCompare</div>
        <h1 className="font-display text-3xl font-bold">Comparer deux joueurs</h1>
        <p className="mt-1 text-sm text-muted">Recherchez n&apos;importe quel joueur des championnats couverts. Les comparaisons s&apos;adaptent aux données réellement disponibles.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {([["a", sp.a, "Premier joueur…"], ["b", sp.b, "Second joueur…"]] as const).map(([slot, id, label]) => (
          <div key={slot} className={`card p-5 ${slot === "a" ? "border-t-4 !border-t-accent" : "border-t-4 !border-t-night dark:!border-t-white"}`}>
            <Suspense><ComparePicker slot={slot} label={label} /></Suspense>
            <Suspense key={id} fallback={<p className="p-4 animate-pulse">Chargement…</p>}><Identity id={id} hint={slot==="a"?sp.aLeague:sp.bLeague}/></Suspense>
          </div>
        ))}
      </div>

      {sp.a&&sp.b&&<Suspense key={sp.a+":"+sp.b} fallback={<p role="status" className="card p-5 animate-pulse">Chargement des statistiques…</p>}><Comparison a={sp.a} b={sp.b} ah={sp.aLeague} bh={sp.bLeague}/></Suspense>}
    </div>
  );
}
async function Identity({id,hint}:{id?:string;hint?:string}){
 const raw=id&&Number.isSafeInteger(+id)&&+id>0?await person(+id,hint):null;
 const d=raw?.ok?{person:raw.data}:null;
             return d ? (
              <Link href={`/player/${d.person.id}`} className="mt-4 flex items-center gap-4">
                <Portrait name={d.person.name} size={72} />
                <div className="min-w-0">
                  <div className="truncate font-display text-xl font-bold">{d.person.name}</div>
                  <div className="flex items-center gap-1.5 text-sm text-muted">{d.person.currentTeam && <Crest src={d.person.currentTeam.crest} name={d.person.currentTeam.name} size={16} />}{d.person.currentTeam?.shortName ?? "Sans club"}</div>
                  <div className="text-xs text-muted">{posFr(d.person.position)}{age(d.person.dateOfBirth) ? ` · ${age(d.person.dateOfBirth)} ans` : ""}{d.person.nationality ? ` · ${d.person.nationality}` : ""}</div>
                </div>
              </Link>
            ) : raw&&!raw.ok ? <div className="mt-4"><Notice title="Joueur introuvable">{raw.message}</Notice></div> : <div className="mt-4 rounded-2xl border border-dashed border-line p-6 text-center text-sm text-muted">Choisissez un joueur</div>;

}
async function Comparison({a,b,ah,bh}:{a:string;b:string;ah?:string;bh?:string}){
 const [pa,pb]=await Promise.all([load(a,ah),load(b,bh)]);
 if(!ok(pa)||!ok(pb))return null;
 type Player=Extract<Loaded,{person:unknown}>;
 const goals=(x:Player)=>x.stats.goals??null,assists=(x:Player)=>x.stats.assists??null,games=(x:Player)=>x.stats.played??null;
        const share = (x: Player) => { const g = goals(x); return g !== null && x.row?.goalsFor ? (g / x.row.goalsFor) * 100 : null; };
        const A = (x: Player) => age(x.person.dateOfBirth);
        const contract = (x: Player) => x.person.currentTeam?.contractUntil?.slice(0, 7) ?? "Non communiqué";
        return (
        <>
          <div className="card p-5">
            <div className="mb-3 section-title">Profil</div>
            {([
              ["Club", <span key="a" className="inline-flex items-center gap-1.5"><Crest src={pa.person.currentTeam?.crest} name={pa.person.currentTeam?.name ?? ""} size={18} />{pa.person.currentTeam?.shortName ?? "Sans club"}</span>,
                <span key="b" className="inline-flex items-center gap-1.5"><Crest src={pb.person.currentTeam?.crest} name={pb.person.currentTeam?.name ?? ""} size={18} />{pb.person.currentTeam?.shortName ?? "Sans club"}</span>],
              ["Championnat", pa.scope || "—", pb.scope || "—"],
              ["Poste", posFr(pa.person.position) ?? "—", posFr(pb.person.position) ?? "—"],
              ["Âge", A(pa) ? `${A(pa)} ans` : "—", A(pb) ? `${A(pb)} ans` : "—"],
              ["Nationalité", pa.person.nationality ?? "—", pb.person.nationality ?? "—"],
              ["Numéro", pa.person.shirtNumber ?? "—", pb.person.shirtNumber ?? "—"],
              ["Fin de contrat", contract(pa), contract(pb)],
              ["Classement du club", pa.row ? `${pa.row.position}ᵉ / ${pa.teamCount} · ${pa.row.points} pts` : "—", pb.row ? `${pb.row.position}ᵉ / ${pb.teamCount} · ${pb.row.points} pts` : "—"],
            ] as [string, React.ReactNode, React.ReactNode][]).map(([l, a, b]) => (
              <div key={l} className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 border-b border-line/60 py-2.5 text-sm last:border-0">
                <span className="text-right font-semibold">{a}</span><span className="w-36 text-center text-xs text-muted">{l}</span><span className="font-semibold">{b}</span>
              </div>
            ))}
          </div>
          <div className="card p-5">
            <div className="mb-2 flex items-center justify-between"><span className="section-title">Saison en cours</span><span className="text-xs text-muted">{pa.scope} vs {pb.scope}</span></div>
            <Bar label="Buts" a={goals(pa)} b={goals(pb)} />
            <Bar label="Passes décisives" a={assists(pa)} b={assists(pb)} />
            <Bar label="Buts + passes" a={goals(pa) !== null && assists(pa) !== null ? (goals(pa) ?? 0) + (assists(pa) ?? 0) : null} b={goals(pb) !== null && assists(pb) !== null ? (goals(pb) ?? 0) + (assists(pb) ?? 0) : null} />
            <Bar label="Matchs joués" a={games(pa)} b={games(pb)} />
            <Bar label="Buts / match" a={games(pa) && goals(pa)!==null ? (goals(pa) ?? 0) / games(pa)! : null} b={games(pb) && goals(pb)!==null ? (goals(pb) ?? 0) / games(pb)! : null} fmt={(v) => v.toFixed(2)} />
            <Bar label="Penalties marqués" a={pa.stats.penalties ?? null} b={pb.stats.penalties ?? null} />
            <Bar label="Part des buts du club" a={share(pa)} b={share(pb)} fmt={(v) => `${Math.round(v)} %`} note="buts du joueur / buts de l'équipe" />
            {([["minutes","Minutes jouées"],["starts","Titularisations"],["yellow","Cartons jaunes"],["second","Seconds jaunes"],["red","Cartons rouges directs"]] as const).map(([k,l])=><Bar key={k} label={l} a={pa.stats[k]??null} b={pb.stats[k]??null}/>)}
            <div className="mt-3 grid gap-3 sm:grid-cols-2">{[pa,pb].map((x,i)=><div key={i} className="rounded-xl bg-surface-2 p-3 text-xs">
             <strong>{x.person.name} · {x.label} · {x.scope}</strong>
             <p>{x.stats.sources.join(" · ")||"Aucune statistique publiée pour cette période."}</p>
             {x.report&&<p>{x.report.status} · {x.report.date.slice(0,10)} · {x.report.reason} · API-Football</p>}
            </div>)}</div>
            <p className="mt-3 text-xs text-muted">« — » indique une donnée indisponible. Une statistique manquante ne confirme aucune blessure.</p>
          </div>
          <div className="card p-5">
            <div className="mb-2 section-title">Le club en saison</div>
            <Bar label="Points" a={pa.row?.points ?? null} b={pb.row?.points ?? null} />
            <Bar label="Buts marqués (équipe)" a={pa.row?.goalsFor ?? null} b={pb.row?.goalsFor ?? null} />
            <Bar label="Buts encaissés (équipe)" a={pa.row?.goalsAgainst ?? null} b={pb.row?.goalsAgainst ?? null} note="moins = mieux" />
            <Bar label="Victoires" a={pa.row?.won ?? null} b={pb.row?.won ?? null} />
          </div>
          <ThinkAIPanel big context={`ThinkCompare : ${pa.person.name} (id ${pa.person.id}, ${pa.person.currentTeam?.name}) vs ${pb.person.name} (id ${pb.person.id}, ${pb.person.currentTeam?.name}).`}
            suggestions={["Dans quels domaines chacun est-il meilleur ?", "Lequel a le profil le plus adapté à un rôle de finisseur ?", "Le niveau de leurs championnats change-t-il la lecture des chiffres ?"]} title="Synthèse ThinkAI" />
        </>
        );
}
