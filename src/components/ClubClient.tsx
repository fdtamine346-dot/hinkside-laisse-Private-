"use client";
import Link from "next/link";
import { Heart, Star } from "lucide-react";
import { useMySide } from "./myside-store";
import { Portrait } from "./media";
import { age, posFr, posGroup, samePlayer } from "@/lib/text";
import type { SquadPlayer } from "@/lib/types";

export function FollowClub({ id, name, crest }: { id: number; name: string; crest?: string }) {
  const { prefs, update, ready } = useMySide();
  const on = prefs.clubs.some((c) => c.id === id);
  const fav = prefs.clubs[0]?.id === id;
  if (!ready) return null;
  return (
    <div className="flex gap-2">
      <button onClick={() => update((p) => ({ clubs: on ? p.clubs.filter((c) => c.id !== id) : [...p.clubs, { id, name, crest }] }))}
        className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold ${on ? "bg-white/15 text-white ring-1 ring-white/40" : "bg-brand text-night"}`}>
        <Star size={15} fill={on ? "currentColor" : "none"} />{on ? "Suivi" : "Suivre"}
      </button>
      {on && !fav && (
        <button onClick={() => update((p) => ({ clubs: [p.clubs.find((c) => c.id === id)!, ...p.clubs.filter((c) => c.id !== id)] }))}
          className="flex items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white ring-1 ring-white/30">
          <Heart size={15} />Club de cœur
        </button>
      )}
    </div>
  );
}

/** Photo du joueur préféré en arrière-plan de la page de son club actuel (si un portrait autorisé existe). */
export function FavBackdrop({ teamId, squad }: { teamId: number; squad: SquadPlayer[] }) {
  const { prefs, ready } = useMySide();
  if (!ready) return null;
  const fav = prefs.players.find((p) => squad.some((s) => s.id === p.id || samePlayer(s.name, p.name)));
  if (!fav) return null;
  const inSquad = squad.find((s) => s.id === fav.id) ?? squad.find((s) => samePlayer(s.name, fav.name));
  const photo = inSquad?.photo ?? fav.photo;
  void teamId;
  return (
    <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[46%] sm:block" aria-hidden>
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={photo} src={photo} alt="" onError={(e) => { e.currentTarget.style.display = "none"; }} className="absolute bottom-0 right-6 h-[115%] object-contain object-bottom opacity-40 [mask-image:linear-gradient(to_left,black_40%,transparent)]" />
      ) : (
        <div className="absolute bottom-3 right-6 text-right font-display text-6xl font-bold leading-none text-white/10 lg:text-8xl">{fav.name.split(" ").slice(-1)[0]}</div>
      )}
      <div className="absolute bottom-4 right-6 rounded-full bg-black/40 px-3 py-1 text-[11px] font-semibold text-white/80">★ Ton joueur : {fav.name}</div>
    </div>
  );
}

const GROUPS = [["GK", "Gardiens"], ["DEF", "Défenseurs"], ["MID", "Milieux"], ["ATT", "Attaquants"], ["OTHER", "Autres"]] as const;

export function SquadGrid({ squad }: { squad: SquadPlayer[] }) {
  const { prefs } = useMySide();
  const favIds = new Set(prefs.players.map((p) => p.id));
  return (
    <div className="grid gap-6">
      {GROUPS.map(([g, label]) => {
        const ps = squad.filter((p) => posGroup(p.position) === g).sort((a, b) => Number(favIds.has(b.id)) - Number(favIds.has(a.id)));
        if (!ps.length) return null;
        return (
          <div key={g}>
            <div className="mb-3 text-[11px] font-bold uppercase tracking-[.14em] text-muted">{label} · {ps.length}</div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {ps.map((p) => {
                const fav = favIds.has(p.id);
                return (
                  <Link key={p.id} href={`/player/${p.id}`} className={`card flex flex-col items-center gap-2 p-4 text-center transition hover:-translate-y-0.5 hover:shadow-md ${fav ? "!border-accent bg-brand/5" : ""}`}>
                    <Portrait src={p.photo} name={p.name} size={76} ring={fav} />
                    <span className="line-clamp-1 text-sm font-semibold">{p.name}</span>
                    <span className="text-xs text-muted">{posFr(p.position)}{age(p.dateOfBirth) ? ` · ${age(p.dateOfBirth)} ans` : ""}</span>
                    <span className="text-xs text-muted">{p.nationality}</span>
                    {fav && <span className="chip !bg-brand !text-night">★ Ton joueur</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
