"use client";
import { Languages,Privacy,syncZone,cookie } from "./Preferences";
import { language } from "@/lib/locale";
import { useState } from "react";
import { Settings, Clock, Ticket, Wind, Search, Download, Upload, Trash2, ShieldCheck } from "lucide-react";
import { DEFAULT_PREFS, readPrefs, useMySide, writePrefs, type MySidePrefs } from "./myside-store";

const ZONES: [string, string][] = [
  ["auto", "Automatique (heure de mon appareil)"], ["Europe/Paris", "France · Paris"], ["Europe/London", "Royaume-Uni · Londres"],
  ["Europe/Madrid", "Espagne · Madrid"], ["Africa/Casablanca", "Maroc · Casablanca"], ["Africa/Algiers", "Algérie · Alger"],
  ["Africa/Dakar", "Sénégal · Dakar"], ["America/Montreal", "Canada · Montréal"], ["America/New_York", "États-Unis · New York"],
  ["Atlantic/Canary","Canarias"],["Australia/Brisbane","Brisbane"],["Australia/Adelaide","Adelaide"],["Australia/Darwin","Darwin"],["Australia/Melbourne","Melbourne"],["Australia/Hobart","Hobart"],
  ["Australia/Perth", "Australie · Perth"], ["Australia/Sydney", "Australie · Sydney"], ["Asia/Dubai", "Émirats · Dubaï"],
];

/** Paramètres MySide : réglages importants du site, enregistrés sur cet appareil. */
export function MySideSettings({owner}:{owner:boolean}) {
  const { prefs, update, ready } = useMySide();
  const [msg, setMsg] = useState<string | null>(null);
  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(null), 3000); };

  const exportPrefs = () => {
    const blob = new Blob([JSON.stringify(readPrefs(), null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "thinkside-myside.json"; a.click();
    URL.revokeObjectURL(a.href);
    flash("Préférences exportées.");
  };
  const importPrefs = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; e.target.value = "";
    if (!f) return;
    try {
      const data = JSON.parse(await f.text()) as Partial<MySidePrefs>;
      if (typeof data !== "object" || !data || !Array.isArray(data.clubs ?? []) || !Array.isArray(data.players ?? [])) throw new Error();
      writePrefs({ ...DEFAULT_PREFS, ...data });
      flash("Préférences importées.");
    } catch { flash("Fichier invalide : choisis un fichier exporté depuis ThinkSide."); }
  };

  const row = "flex flex-wrap items-center gap-3 rounded-2xl bg-surface-2 p-3";
  const seg = (on: boolean) => `rounded-full px-3 py-1 text-xs font-semibold ${on ? "bg-surface shadow-sm" : "text-muted"}`;

  return (
    <section id="parametres" className="card grid gap-4 p-5">
      <h2 className="section-title flex items-center gap-2"><Settings size={18} className="text-accent" />Paramètres</h2>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Languages lang={language(!ready ? undefined : cookie("ts-lang"))} />
        {owner && <a className="rounded-full bg-brand px-5 py-2 font-bold text-night" href="/myside/dashboard">Dashboard →</a>}
        <a className="underline" href="/connexion">Mon compte · Déconnexion</a>
      </div>
      <Privacy lang={language(!ready ? undefined : cookie("ts-lang"))} />
      <div className="grid gap-3 md:grid-cols-2">
        <div className={row}>
          <Clock size={16} className="text-muted" />
          <span className="flex-1"><span className="block text-sm font-semibold">Fuseau horaire des matchs</span><span className="text-xs text-muted">Heures de coup d&apos;envoi affichées dans ce fuseau.</span></span>
          <select value={prefs.timeZone ?? "auto"} onChange={(e) => {update({ timeZone: e.target.value }); syncZone(); location.reload();}}
            className="h-10 rounded-xl border border-line bg-surface px-3 text-sm" aria-label="Fuseau horaire">
            {ZONES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <div className={row}>
          <Clock size={16} className="text-muted" />
          <span className="flex-1"><span className="block text-sm font-semibold">Format de l&apos;heure</span><span className="text-xs text-muted">20:45 ou 8:45 PM</span></span>
          <div className="flex gap-1 rounded-full bg-surface p-1">
            <button className={seg(!prefs.hour12)} onClick={() => update({ hour12: false })}>24 h</button>
            <button className={seg(Boolean(prefs.hour12))} onClick={() => update({ hour12: true })}>12 h</button>
          </div>
        </div>
        <Switch icon={<Ticket size={16} />} label="Masquer l'onglet Parier" desc="Retire Parier du menu sur cet appareil." on={Boolean(prefs.hideBets)} set={(v) => update({ hideBets: v })} />
        <Switch icon={<Wind size={16} />} label="Réduire les animations" desc="Site plus calme et plus rapide sur les anciens téléphones." on={Boolean(prefs.reduceMotion)} set={(v) => update({ reduceMotion: v })} />
      </div>

      <div>
        <div className="mb-2 text-[11px] font-bold uppercase tracking-[.12em] text-muted">Mes données</div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => { try { localStorage.removeItem("thinkside.search.history"); } catch {} flash("Historique de recherche effacé."); }}
            className="flex items-center gap-1.5 rounded-full border border-line px-3.5 py-2 text-sm font-semibold"><Search size={14} />Effacer l&apos;historique de recherche</button>
          <button onClick={exportPrefs} className="flex items-center gap-1.5 rounded-full border border-line px-3.5 py-2 text-sm font-semibold"><Download size={14} />Exporter mon MySide</button>
          <label className="flex cursor-pointer items-center gap-1.5 rounded-full border border-line px-3.5 py-2 text-sm font-semibold"><Upload size={14} />Importer un MySide<input type="file" accept="application/json,.json" className="hidden" onChange={importPrefs} /></label>
          <button onClick={() => { if (confirm("Réinitialiser MySide sur cet appareil ? Tes clubs, joueurs et réglages seront effacés.")) { writePrefs(DEFAULT_PREFS); flash("MySide réinitialisé."); } }}
            className="flex items-center gap-1.5 rounded-full border border-rose-300 px-3.5 py-2 text-sm font-semibold text-rose-600"><Trash2 size={14} />Tout réinitialiser</button>
        </div>
        {msg && <p className="mt-2 text-sm font-semibold text-accent" role="status">{msg}</p>}
      </div>

      <p className="flex items-start gap-2 text-xs text-muted"><ShieldCheck size={14} className="mt-0.5 shrink-0" />Exporte tes réglages pour les retrouver sur un autre appareil.</p>
    </section>
  );
}

function Switch({ icon, label, desc, on, set }: { icon: React.ReactNode; label: string; desc: string; on: boolean; set: (v: boolean) => void }) {
  return (
    <button onClick={() => set(!on)} role="switch" aria-checked={on} className="flex items-center gap-3 rounded-2xl bg-surface-2 p-3 text-left">
      <span className="text-muted">{icon}</span>
      <span className="flex-1"><span className="block text-sm font-semibold">{label}</span><span className="text-xs text-muted">{desc}</span></span>
      <span className={`h-6 w-11 shrink-0 rounded-full p-0.5 transition ${on ? "bg-accent" : "bg-line"}`}><span className={`block h-5 w-5 rounded-full bg-white shadow transition ${on ? "translate-x-5" : ""}`} /></span>
    </button>
  );
}
