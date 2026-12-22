import {History,LiveBadges} from "@/components/History";
import { cookies } from "next/headers";
import { language, zone, localDay } from "@/lib/locale";
import Link from "next/link";
import type { Metadata } from "next";
import { COMPETITION_META, compName, dataStatus, dayRange, getMatchesForDay, isLive, sortByCompetition } from "@/lib/data";
import { MatchRow, Notice } from "@/components/football";
import { Crest } from "@/components/media";
import { SetupNotice } from "@/components/SetupNotice";
import type { Match } from "@/lib/types";

export const metadata: Metadata = { title: "ThinkLive — centre de matchs" };
export const dynamic = "force-dynamic";



export default async function Live({ searchParams }: { searchParams: Promise<{ day?: string; comp?: string; live?: string }> }) {
  if (!dataStatus().footballData) return <SetupNotice />;
  const sp = await searchParams;
  const day = Math.max(-14, Math.min(14, Math.trunc(Number(sp.day ?? 0) || 0)));
  const comp = sp.comp && COMPETITION_META[sp.comp] ? sp.comp : undefined;
  const liveOnly = sp.live === "1";
  const jar=await cookies();
  const tz=zone(jar.get("ts-zone")?.value);
  const lang=language(jar.get("ts-lang")?.value);
  const now=new Date();
  const date=localDay(now,tz,day);
  const offset=Math.round((Date.parse(date)-Date.parse(dayRange(0)))/86400000);
  const [r,prev,next]=await Promise.all([offset,offset-1,offset+1].map(o=>getMatchesForDay(o)));
  const pool=[...new Map([r,prev,next].flatMap(x=>x.ok?x.data:[]).map(m=>[m.id,m])).values()];
  let matches: Match[]=pool.filter(m=>localDay(new Date(m.utcDate),tz)===date).sort((a,b)=>a.utcDate.localeCompare(b.utcDate));
  const compsToday = [...new Set(matches.map((m) => m.competition.code))];
  if (comp) matches = matches.filter((m) => m.competition.code === comp);
  if (liveOnly) matches = matches.filter(isLive);
  const groups = new Map<string, Match[]>();
  for (const m of sortByCompetition(matches)) (groups.get(m.competition.code) ?? groups.set(m.competition.code, []).get(m.competition.code)!).push(m);

  const q = (p: Record<string, string | number | undefined>) => {
    const s = new URLSearchParams();
    const all = { day, comp, live: liveOnly ? "1" : undefined, ...p };
    for (const [k, v] of Object.entries(all)) if (v !== undefined && v !== "" && !(k === "day" && v === 0)) s.set(k, String(v));
    return `/live${s.toString() ? `?${s}` : ""}`;
  };

  return (
    <div className="grid gap-6">
      <div>
        <div className="text-[11px] font-bold uppercase tracking-[.14em] text-accent">ThinkLive</div>
        <h1 className="font-display text-3xl font-bold">Centre de matchs</h1>
      </div>
      <History pool={pool.filter(m=>m.status==="FINISHED")}>

      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
        {Array.from({ length: 15 }, (_, i) => i + Math.max(-14, day - 3)).filter((o) => o <= 14).map((o) => {
          const d = new Date(`${localDay(now,tz,o)}T12:00:00Z`);
          return (
            <Link key={o} href={q({ day: o })}
              className={`flex min-w-[64px] flex-col items-center rounded-2xl px-3 py-2 text-center ${o === day ? "bg-night text-white dark:bg-brand dark:text-night" : "bg-surface hover:bg-surface-2"}`}>
              <span className="text-[11px] uppercase opacity-70">{o === 0 ? "auj." : o === -1 ? "hier" : o === 1 ? "dem." : d.toLocaleDateString(lang,{weekday:"short",timeZone:"UTC"})}</span>
              <span className="font-display text-lg font-bold tabular">{d.getUTCDate()}</span>
            </Link>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Link href={q({ comp: undefined })} className={`chip !px-3 !py-1.5 ${!comp ? "!bg-night !text-white dark:!bg-brand dark:!text-night" : ""}`}>Toutes</Link>
        {Object.keys(COMPETITION_META).filter((c) => compsToday.includes(c) || c === comp).map((c) => (
          <Link key={c} href={q({ comp: c })} className={`chip !px-3 !py-1.5 ${comp === c ? "!bg-night !text-white dark:!bg-brand dark:!text-night" : ""}`}>{compName(c)}</Link>
        ))}
        <Link href={q({ live: liveOnly ? undefined : "1" })} className={`chip ml-auto !px-3 !py-1.5 ${liveOnly ? "!bg-live !text-white" : ""}`}><span className="live-dot" />En direct</Link>
      </div>

      {!r.ok && <Notice title="Calendrier momentanément indisponible" tone="warn">{r.message}</Notice>}
      {r.ok && groups.size === 0 && (
        <div className="card p-10 text-center text-muted">{liveOnly ? "Aucun match en direct en ce moment." : "Aucun match ce jour-là dans les compétitions couvertes."}</div>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        {[...groups.entries()].map(([code, ms]) => (
          <div key={code} className="card overflow-hidden">
            <Link href={`/competition/${code}`} className="flex items-center gap-2.5 border-b border-line px-4 py-3 hover:bg-surface-2">
              <Crest src={ms[0].competition.emblem} name={ms[0].competition.name} size={22} />
              <span className="font-semibold">{compName(code, ms[0].competition.name)}</span>
              <span className="text-xs text-muted">{COMPETITION_META[code]?.country}</span>
            </Link>
            <div className="divide-y divide-line">{ms.map((m) => <div key={m.id}><MatchRow m={m} />{m.status==="FINISHED"&&<LiveBadges id={m.id}/>}</div>)}</div>
          </div>
        ))}
      </div>
      <p className="text-[11px] text-muted">{tz} · football-data.org</p>
      </History>
    </div>
  );
}
