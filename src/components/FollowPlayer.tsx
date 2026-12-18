"use client";
import { Heart, Star } from "lucide-react";
import { useMySide } from "./myside-store";

export function FollowPlayer(p: { id: number; name: string; teamId?: number; teamName?: string; crest?: string; photo?: string }) {
  const { prefs, update, ready } = useMySide();
  if (!ready) return null;
  const on = prefs.players.some((x) => x.id === p.id);
  const fav = prefs.players[0]?.id === p.id;
  return (
    <div className="flex flex-wrap gap-2">
      <button onClick={() => update((s) => ({ players: on ? s.players.filter((x) => x.id !== p.id) : [...s.players, p] }))}
        className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold ${on ? "border border-line" : "bg-brand text-night"}`}>
        <Star size={15} fill={on ? "currentColor" : "none"} />{on ? "Suivi" : "Suivre"}
      </button>
      {!fav && (
        <button onClick={() => update((s) => ({ players: [p, ...s.players.filter((x) => x.id !== p.id)] }))} className="flex items-center gap-1.5 rounded-full border border-line px-4 py-2 text-sm font-semibold">
          <Heart size={15} />Joueur préféré
        </button>
      )}
      {fav && <span className="chip !bg-brand !text-night !py-2 !px-3">★ Ton joueur préféré</span>}
    </div>
  );
}
