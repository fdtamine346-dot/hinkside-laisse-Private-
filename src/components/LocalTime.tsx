"use client";
import { useEffect, useState } from "react";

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
    setTxt(new Intl.DateTimeFormat("fr-FR", opts).format(d));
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
