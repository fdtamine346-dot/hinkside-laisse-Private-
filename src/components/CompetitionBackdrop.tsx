import { Crest } from "./media";
import type { TeamRef } from "@/lib/types";
import type { TeamPhoto } from "@/lib/providers/photos";

/** Trophée stylisé (dessin original ThinkSide, aucune image protégée). */
function Trophy({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 160" className={className} aria-hidden="true">
      <defs><linearGradient id="cup" x1="0" x2="1"><stop offset="0" stopColor="#f6e7b0" /><stop offset=".5" stopColor="#d9b45a" /><stop offset="1" stopColor="#a67c2e" /></linearGradient></defs>
      <path d="M30 8h60v34c0 22-13 40-30 40S30 64 30 42Z" fill="url(#cup)" />
      <path d="M30 18H14c0 20 8 32 20 34M90 18h16c0 20-8 32-20 34" fill="none" stroke="url(#cup)" strokeWidth="6" strokeLinecap="round" />
      <path d="M52 82h16v30H52z" fill="url(#cup)" />
      <path d="M34 112h52l6 16H28z" fill="url(#cup)" />
      <rect x="22" y="128" width="76" height="18" rx="4" fill="#3b2a10" opacity=".85" />
    </svg>
  );
}

/** Arrière-plan de toute la page compétition : trophée et écusson du dernier vainqueur. */
export function CompetitionBackdrop({ winner, photo }: { winner: { team: TeamRef; season: string } | null; photo?: TeamPhoto | null }) {
  if (photo) {
    return (
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo.url} alt="" className="h-full w-full object-cover opacity-30 dark:opacity-35" />
        <div className="absolute inset-0 bg-gradient-to-b from-bg/70 via-bg/80 to-bg" />
      </div>
    );
  }
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      <div className="absolute inset-0 bg-gradient-to-b from-bg via-bg/80 to-bg" />
      <Trophy className="absolute -left-10 top-24 h-[70vh] opacity-[.10] dark:opacity-[.14]" />
      {winner?.team.crest && (
        <div className="absolute -right-24 top-32 opacity-[.09] dark:opacity-[.12]">
          <Crest src={winner.team.crest} name={winner.team.name} size={620} />
        </div>
      )}
    </div>
  );
}

export function TitleHolder({ winner }: { winner: { team: TeamRef; season: string } | null }) {
  if (!winner) return null;
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/15">
      <Trophy className="h-10 w-8" />
      <span className="grid h-11 w-11 place-items-center rounded-xl bg-white p-1.5"><Crest src={winner.team.crest} name={winner.team.name} size={32} /></span>
      <span><span className="block text-[11px] uppercase tracking-[.12em] text-brand">Tenant du titre · {winner.season}</span><span className="font-display text-lg font-bold">{winner.team.shortName}</span></span>
    </div>
  );
}

export function PhotoCredit({ photo }: { photo?: TeamPhoto | null }) {
  if (!photo) return null;
  return (
    <p className="text-[11px] text-muted">
      Photo de fond : <a className="underline" href={photo.page} target="_blank" rel="noopener noreferrer">{photo.title}</a> · {photo.author} · {photo.license} (Wikimedia Commons)
    </p>
  );
}
