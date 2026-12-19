"use client";
import { useEffect, useState } from "react";
import { cookie } from "./Preferences";
import { zone } from "@/lib/locale";
import { readPrefs } from "./myside-store";

/** Heure affichée dans le fuseau horaire de l'utilisateur (rendue côté navigateur). */
export function LocalTime({ iso, mode = "time" }: { iso: string; mode?: "time" | "date" | "datetime" | "day" }) {
  const [txt, setTxt] = useState<string>("");
  useEffect(() => {
    const d = new Date(iso);
    const opts: Intl.DateTimeFormatOptions =
      mode === "time" ? { hour: "2-digit", minute: "2-digit" }
      : mode === "date" ? { day: "numeric", month: "short" }
      : mode === "day" ? { weekday: "long", day: "numeric", month: "long" }
      : { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" };
    // Paramètres MySide : fuseau horaire et format 12 h / 24 h choisis par l'utilisateur.
    const p = readPrefs();
    opts.timeZone = iso.length===10 ? "UTC" : zone(cookie("ts-zone"));
    if (opts.hour) opts.hour12 = Boolean(p.hour12);
    try { setTxt(new Intl.DateTimeFormat(document.documentElement.lang, opts).format(d)); }
    catch { setTxt(new Intl.DateTimeFormat(document.documentElement.lang, { ...opts, timeZone: undefined }).format(d)); }
  }, [iso, mode]);
  return <time dateTime={iso} suppressHydrationWarning>{txt || "\u00a0"}</time>;
}

export function UpdatedAt({ iso, provider }: { iso: string; provider: string }) {
  return (
    <span className="text-[11px] text-muted">
      Source : {provider} · mis à jour <LocalTime iso={iso} mode="datetime" />
    </span>
  );
}
