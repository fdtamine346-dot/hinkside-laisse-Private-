"use client";
import { PhotoPicker } from "./PhotoPicker";
import Link from "next/link";
import { Heart, Star, X, Palette, Bell, Eye, Sparkles, Trophy, Trash2 } from "lucide-react";
import { DEFAULT_PREFS, useMySide } from "./myside-store";
import { SearchBox } from "./SearchBox";
import { MySideSettings } from "./MySideSettings";
import { Crest, Portrait } from "./media";

const ACCENTS = ["#087C56", "#0B63CE", "#D7263D", "#7A3FD1", "#E07A00", "#0F172A"];
const AVATARS = ["⚽", "🦁", "🦅", "🐓", "🐺", "🔥", "⭐", "🧠"];
const COMPS: [string, string][] = [["CL", "Ligue des champions"], ["PL", "Premier League"], ["FL1", "Ligue 1"], ["PD", "LaLiga"], ["SA", "Serie A"], ["BL1", "Bundesliga"], ["PPL", "Liga Portugal"], ["DED", "Eredivisie"], ["BSA", "Brasileirão"]];

export function MySideEditor() {
  const { prefs, update, ready } = useMySide();
  if (!ready) return <div className="h-96" />;
  const favClub = prefs.clubs[0];
  const favPlayer = prefs.players[0];

  return (
    <div className="grid gap-6">
      {/* Carte membre */}
      <section className="relative overflow-hidden rounded-[28px] bg-night p-6 text-white sm:p-8">
        <div className="pointer-events-none absolute -right-20 -top-20 h-80 w-80 rounded-full blur-3xl" style={{ background: prefs.accent, opacity: 0.45 }} />
        {favClub && <div className="pointer-events-none absolute -bottom-16 right-4 opacity-15"><Crest src={favClub.crest} name={favClub.name} size={300} /></div>}
        <div className="relative flex flex-wrap items-center gap-5">
          <span className="grid h-20 w-20 place-items-center rounded-3xl bg-white/10 text-4xl ring-1 ring-white/20">{prefs.profilePhoto ? <span className="size-full rounded-3xl bg-cover" style={{ backgroundImage: `url("${prefs.profilePhoto}")` }} /> : prefs.avatar}</span>
          <div className="flex-1">
            <div className="text-[11px] font-bold uppercase tracking-[.14em] text-brand">MySide</div>
            <input value={prefs.displayName} maxLength={30} onChange={(e) => update({ displayName: e.target.value })} placeholder="Ton pseudo"
              className="w-full bg-transparent font-display text-3xl font-bold outline-none placeholder:text-white/30 sm:text-4xl" aria-label="Pseudo" />
            <div className="mt-1 text-sm text-white/60">{favClub ? `Supporter de ${favClub.name}` : "Choisis ton club de cœur"}{favPlayer ? ` · fan de ${favPlayer.name}` : ""}</div>
          </div>
          {favPlayer && <Portrait name={favPlayer.name} src={favPlayer.photo} size={84} ring />}
        </div>
        <div className="relative mt-5 flex flex-wrap gap-2">
          <PhotoPicker />
          {AVATARS.map((a) => <button key={a} onClick={() => update({ avatar: a, profilePhoto: undefined })} className={`grid h-9 w-9 place-items-center rounded-xl text-lg ${!prefs.profilePhoto && prefs.avatar === a ? "bg-white/25 ring-1 ring-white" : "bg-white/10"}`}>{a}</button>)}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="section-title flex items-center gap-2"><Heart size={18} className="text-accent" />Mes clubs</h2>
          <p className="mb-3 text-sm text-muted">Le premier est ton club de cœur : il personnalise l&apos;accueil.</p>
          <SearchBox kinds={["team"]} placeholder="Ajouter un club (ex. Arsenal, Real Madrid)…" compact
            onSelect={(r) => update((p) => ({ clubs: p.clubs.some((c) => c.id === r.id) ? p.clubs : [...p.clubs, { id: Number(r.id), name: r.name, crest: r.crest }] }))} />
          <ul className="mt-4 grid gap-2">
            {prefs.clubs.map((c, i) => (
              <li key={c.id} className={`flex items-center gap-3 rounded-2xl p-2.5 ${i === 0 ? "bg-brand/10 ring-1 ring-accent/40" : "bg-surface-2"}`}>
                <Crest src={c.crest} name={c.name} size={32} />
                <Link href={`/club/${c.id}`} className="flex-1 font-semibold">{c.name}</Link>
                {i === 0 ? <span className="chip !bg-brand !text-night">Club de cœur</span>
                  : <button onClick={() => update((p) => ({ clubs: [c, ...p.clubs.filter((x) => x.id !== c.id)] }))} className="text-xs font-semibold text-accent">Mettre en premier</button>}
                <button aria-label={`Retirer ${c.name}`} onClick={() => update((p) => ({ clubs: p.clubs.filter((x) => x.id !== c.id) }))}><X size={16} className="text-muted" /></button>
              </li>
            ))}
            {!prefs.clubs.length && <li className="rounded-2xl border border-dashed border-line p-5 text-center text-sm text-muted">Aucun club suivi.</li>}
          </ul>
        </section>

        <section className="card p-5">
          <h2 className="section-title flex items-center gap-2"><Star size={18} className="text-accent" />Mes joueurs</h2>
          <p className="mb-3 text-sm text-muted">Ton favori apparaît sur la page de son club et en fond d’accueil si sa photo est disponible.</p>
          <SearchBox kinds={["player"]} placeholder="Ajouter un joueur (ex. Camavinga, Saka)…" compact
            onSelect={(r) => update((p) => ({ players: p.players.some((x) => x.id === r.id) ? p.players : [...p.players, { id: Number(r.id), name: r.name, teamId: r.teamId, teamName: r.sub, crest: r.crest }] }))} />
          <ul className="mt-4 grid gap-2">
            {prefs.players.map((pl, i) => (
              <li key={pl.id} className={`flex items-center gap-3 rounded-2xl p-2.5 ${i === 0 ? "bg-brand/10 ring-1 ring-accent/40" : "bg-surface-2"}`}>
                <Portrait name={pl.name} src={pl.photo} size={36} />
                <Link href={`/player/${pl.id}`} className="min-w-0 flex-1"><span className="block truncate font-semibold">{pl.name}</span><span className="flex items-center gap-1 text-xs text-muted">{pl.crest && <Crest src={pl.crest} name={pl.teamName ?? ""} size={12} />}{pl.teamName}</span></Link>
                {i === 0 ? <span className="chip !bg-brand !text-night">Préféré</span>
                  : <button onClick={() => update((p) => ({ players: [pl, ...p.players.filter((x) => x.id !== pl.id)] }))} className="text-xs font-semibold text-accent">Préféré</button>}
                <button aria-label={`Retirer ${pl.name}`} onClick={() => update((p) => ({ players: p.players.filter((x) => x.id !== pl.id) }))}><X size={16} className="text-muted" /></button>
              </li>
            ))}
            {!prefs.players.length && <li className="rounded-2xl border border-dashed border-line p-5 text-center text-sm text-muted">Aucun joueur suivi.</li>}
          </ul>
        </section>

        <section className="card p-5">
          <h2 className="section-title mb-3 flex items-center gap-2"><Trophy size={18} className="text-accent" />Mes compétitions</h2>
          <div className="flex flex-wrap gap-2">
            {COMPS.map(([c, n]) => { const on = prefs.competitions.includes(c); return (
              <button key={c} onClick={() => update((p) => ({ competitions: on ? p.competitions.filter((x) => x !== c) : [...p.competitions, c] }))}
                className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${on ? "bg-night text-white dark:bg-brand dark:text-night" : "bg-surface-2"}`}>{n}</button>); })}
          </div>
        </section>

        <section className="card grid gap-5 p-5">
          <div>
            <h2 className="section-title mb-3 flex items-center gap-2"><Palette size={18} className="text-accent" />Apparence</h2>
            <div className="flex flex-wrap items-center gap-2">
              {ACCENTS.map((c) => <button key={c} aria-label={`Couleur ${c}`} onClick={() => update({ accent: c })} className={`h-9 w-9 rounded-full ${prefs.accent === c ? "ring-2 ring-offset-2 ring-offset-surface" : ""}`} style={{ background: c, ["--tw-ring-color" as string]: c }} />)}
              <div className="ml-auto flex gap-1 rounded-full bg-surface-2 p-1 text-xs font-semibold">
                {([["light", "Clair"], ["dark", "Sombre"], ["system", "Auto"]] as const).map(([v, l]) => <button key={v} onClick={() => update({ theme: v })} className={`rounded-full px-3 py-1 ${prefs.theme === v ? "bg-surface shadow-sm" : "text-muted"}`}>{l}</button>)}
              </div>
            </div>
          </div>
          <Toggle icon={<Sparkles size={16} />} label="Mode expert (ThinkSimple)" desc="Affiche les statistiques avancées et les détails du modèle." on={prefs.expert} set={(v) => update({ expert: v })} />
          <Toggle icon={<Eye size={16} />} label="Mode sans spoiler" desc="Masque les scores de tes clubs dans MySide." on={prefs.noSpoiler} set={(v) => update({ noSpoiler: v })} />
          <div className="flex items-start gap-3 rounded-2xl bg-surface-2 p-3 text-sm"><Bell size={16} className="mt-0.5 text-muted" /><div><div className="font-semibold">Notifications</div><div className="text-muted">Les alertes (buts, compositions, transferts) arrivent avec les comptes utilisateurs. Elles ne sont pas encore actives.</div></div></div>
        </section>
      </div>

      <MySideSettings />

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
        <span>Tes préférences sont enregistrées sur cet appareil. La synchronisation entre appareils arrivera avec la création de compte.</span>
        <button onClick={() => { if (confirm("Réinitialiser MySide sur cet appareil ?")) update(DEFAULT_PREFS); }} className="flex items-center gap-1.5 font-semibold text-rose-600"><Trash2 size={14} />Réinitialiser</button>
      </div>
    </div>
  );
}

function Toggle({ icon, label, desc, on, set }: { icon: React.ReactNode; label: string; desc: string; on: boolean; set: (v: boolean) => void }) {
  return (
    <button onClick={() => set(!on)} className="flex items-start gap-3 text-left" role="switch" aria-checked={on}>
      <span className="mt-0.5 text-muted">{icon}</span>
      <span className="flex-1"><span className="block text-sm font-semibold">{label}</span><span className="text-sm text-muted">{desc}</span></span>
      <span className={`mt-1 h-6 w-11 shrink-0 rounded-full p-0.5 transition ${on ? "bg-accent" : "bg-line"}`}><span className={`block h-5 w-5 rounded-full bg-white shadow transition ${on ? "translate-x-5" : ""}`} /></span>
    </button>
  );
}
