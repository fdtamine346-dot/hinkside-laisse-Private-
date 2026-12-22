"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Sparkles, Heart } from "lucide-react";
import {useRouter} from "next/navigation";
import { useMySide,syncClub } from "./myside-store";
import { Crest, Portrait } from "./media";
import { LocalTime } from "./LocalTime";
import type { Match } from "@/lib/types";

type ClubBrief = { id: number; error?: string; team?: { id: number; name: string; shortName: string; crest?: string; venue?: string; coach?: string }; last?: Match[]; next?: Match[] };

/** Bloc personnalisé de l'accueil : le contenu change selon le club et le joueur choisis. */
export function MySideHome() {
  const { prefs, ready } = useMySide();
  const router=useRouter();
  useEffect(()=>{if(ready&&prefs.clubs.length&&syncClub(prefs))router.refresh()},[ready,prefs,router]);
  const [clubs, setClubs] = useState<ClubBrief[] | null>(null);
  const ids = prefs.clubs.slice(0, 3).map((c) => c.id).join(",");

  useEffect(() => {
    if (!ids) { setClubs(null); return; }
    fetch(`/api/myside?teams=${ids}`).then((r) => r.json()).then((j) => setClubs(j.clubs)).catch(() => setClubs([]));
  }, [ids]);

  if (!ready) return null;
  if (!prefs.clubs.length) {
    return (
      <Link href="/myside" className="group flex flex-col items-start gap-4 rounded-[24px] border border-dashed border-accent/50 bg-gradient-to-r from-brand/15 to-transparent p-6 sm:flex-row sm:items-center">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand text-night"><Sparkles size={22} /></span>
        <span className="flex-1"><span className="block font-display text-lg font-bold">Construis ton MySide</span><span className="text-sm text-ink-2">Choisis ton club et ton joueur : l&apos;accueil, les pages clubs et ThinkAI s&apos;adaptent à toi.</span></span>
        <span className="rounded-full bg-night px-4 py-2 text-sm font-semibold text-white group-hover:bg-brand-deep">Commencer</span>
      </Link>
    );
  }
  const fav = prefs.clubs[0];
  const favPlayer = prefs.players[0];
  const main = clubs?.find((c) => c.id === fav.id);
  const nextM = main?.next?.[0];
  const spoil = prefs.noSpoiler;

  return (
    <section className="relative overflow-hidden rounded-[28px] border border-line bg-surface p-6">
      <div className="pointer-events-none absolute inset-y-0 right-0 w-1/2 opacity-[.07]"><Crest src={fav.crest} name={fav.name} size={420} className="translate-x-1/4 -translate-y-10" /></div>
      <div className="relative flex flex-wrap items-center gap-3">
        <Heart size={16} className="text-accent" fill="currentColor" />
        <span className="text-[11px] font-bold uppercase tracking-[.14em] text-accent">MySide{prefs.displayName ? ` · ${prefs.displayName}` : ""}</span>
        <Link href="/myside" className="ml-auto text-sm font-semibold text-accent">Personnaliser</Link>
      </div>
      <div className="relative mt-4 grid gap-5 lg:grid-cols-[1.2fr_1fr_1fr]">
        <Link href={`/club/${fav.id}`} className="flex items-center gap-4">
          <Crest src={fav.crest} name={fav.name} size={64} />
          <div>
            <div className="font-display text-2xl font-bold">{fav.name}</div>
            <div className="text-sm text-muted">{main?.team?.coach ? `Entraîneur : ${main.team.coach}` : main?.error ?? "Chargement…"}</div>
          </div>
        </Link>
        <div className="rounded-2xl bg-surface-2 p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Prochain match</div>
          {nextM ? (
            <Link href={`/match/${nextM.id}`} className="mt-2 flex items-center gap-2 font-semibold">
              <Crest src={nextM.home.crest} name={nextM.home.name} size={22} />{nextM.home.shortName}<span className="text-muted">–</span>{nextM.away.shortName}<Crest src={nextM.away.crest} name={nextM.away.name} size={22} />
              <span className="ml-auto text-xs font-normal text-muted"><LocalTime iso={nextM.utcDate} mode="datetime" /></span>
            </Link>
          ) : <div className="mt-2 text-sm text-muted">{clubs ? "Aucun match programmé." : "…"}</div>}
        </div>
        <div className="rounded-2xl bg-surface-2 p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Derniers résultats</div>
          <div className="mt-2 flex gap-2">
            {(main?.last ?? []).map((m) => {
              const home = m.home.id === fav.id; const gf = home ? m.score.home : m.score.away; const ga = home ? m.score.away : m.score.home;
              const res = gf! > ga! ? "V" : gf === ga ? "N" : "D";
              return (
                <Link key={m.id} href={`/match/${m.id}`} className="flex flex-1 flex-col items-center gap-1 rounded-xl bg-surface p-2 text-center">
                  <Crest src={(home ? m.away : m.home).crest} name={(home ? m.away : m.home).name} size={22} />
                  <span className="text-xs font-medium">{(home?m.away:m.home).shortName}</span>
                  {spoil ? <span className="text-xs text-muted">Masqué</span> : <span className={`text-xs font-bold tabular ${res === "V" ? "text-emerald-600" : res === "D" ? "text-rose-500" : "text-muted"}`}>{res} {gf}-{ga}</span>}
                </Link>
              );
            })}
          </div>
        </div>
      </div>
      {(favPlayer || prefs.clubs.length > 1) && (
        <div className="relative mt-5 flex flex-wrap gap-2">
          {prefs.players.slice(0, 4).map((p) => (
            <Link key={p.id} href={`/player/${p.id}`} className="flex items-center gap-2 rounded-full border border-line bg-surface py-1 pl-1 pr-3 text-sm font-medium"><Portrait name={p.name} src={p.photo} size={28} />{p.name}</Link>
          ))}
          {prefs.clubs.slice(1, 5).map((c) => (
            <Link key={c.id} href={`/club/${c.id}`} className="flex items-center gap-2 rounded-full border border-line bg-surface py-1 pl-1.5 pr-3 text-sm font-medium"><Crest src={c.crest} name={c.name} size={22} />{c.name}</Link>
          ))}
        </div>
      )}
    </section>
  );
}
