"use client";
import { useSignedIn,requestLogin } from "./Access";
import { useEffect, useState, useCallback } from "react";

// Préférences MySide. Stockées dans le navigateur (localStorage) dans cette version ;
// la synchronisation entre appareils passera par un compte (Supabase, voir README).

export type FollowedClub = { id: number; name: string; crest?: string };
export type FollowedPlayer = { id: number; name: string; teamId?: number; teamName?: string; crest?: string; photo?: string };

export type MySidePrefs = {
  displayName: string;
  profilePhoto?: string;
  avatar: string; // emoji ou initiales
  clubs: FollowedClub[]; // le premier = club de cœur
  players: FollowedPlayer[]; // le premier = joueur préféré
  competitions: string[];
  accent: string;
  theme: "light" | "dark" | "system";
  expert: boolean; // ThinkSimple : mode simple / expert
  noSpoiler: boolean;
  // Paramètres
  timeZone?: string; // "auto" (appareil) ou fuseau IANA, ex. "Europe/Paris"
  hour12?: boolean; // format 12 h (AM/PM)
  hideBets?: boolean; // masquer l'onglet Parier
  reduceMotion?: boolean; // réduire les animations
};

export const DEFAULT_PREFS: MySidePrefs = {
  profilePhoto: undefined, displayName: "", avatar: "⚽", clubs: [], players: [], competitions: ["CL", "PL", "FL1", "PD"],
  accent: "#087C56", theme: "system", expert: false, noSpoiler: false,
};

const KEY = "thinkside.myside.v1";
const EVT = "thinkside:prefs";

export function readPrefs(): MySidePrefs {
  if (typeof window === "undefined") return DEFAULT_PREFS;
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...DEFAULT_PREFS, ...JSON.parse(raw) } : DEFAULT_PREFS;
  } catch { return DEFAULT_PREFS; }
}

export function syncClub(p:MySidePrefs){
  const id=String(p.clubs[0]?.id||0);
  if(document.cookie.split("; ").includes("ts-club="+id))return false;
  document.cookie="ts-club="+id+"; Path=/; SameSite=Lax; Max-Age=31536000";
  return document.cookie.split("; ").includes("ts-club="+id);
}
export function writePrefs(p: MySidePrefs) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* stockage indisponible */ }
  syncClub(p);
  window.dispatchEvent(new Event(EVT));
}

export function useMySide() {
  const signed=useSignedIn();
  const [prefs, setPrefs] = useState<MySidePrefs>(DEFAULT_PREFS);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const sync = () => setPrefs(signed ? readPrefs() : DEFAULT_PREFS);
    sync(); setReady(true);
    window.addEventListener(EVT, sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener(EVT, sync); window.removeEventListener("storage", sync); };
  }, [signed]);
  const update = useCallback((patch: Partial<MySidePrefs> | ((p: MySidePrefs) => Partial<MySidePrefs>)) => {
    if(!signed){requestLogin();return;}
    const cur = readPrefs();
    const next = { ...cur, ...(typeof patch === "function" ? patch(cur) : patch) };
    writePrefs(next);
  }, [signed]);
  return { prefs, update, ready };
}

export function applyTheme(p: MySidePrefs) {
  const dark = p.theme === "dark" || (p.theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.classList.toggle("reduce-motion", Boolean(p.reduceMotion));
  if (!dark) document.documentElement.style.setProperty("--accent", p.accent);
  else document.documentElement.style.removeProperty("--accent");
}
