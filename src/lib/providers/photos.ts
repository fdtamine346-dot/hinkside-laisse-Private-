import "server-only";
import { clubKey, fold } from "@/lib/text";

/**
 * Portraits de joueurs sous licence libre (Wikimedia Commons, via les résumés Wikipédia).
 * Règle : on n'affiche une photo que si la page décrit bien un footballeur ET mentionne
 * son club actuel. En cas de doute, pas de photo (jamais la photo d'un autre joueur).
 */

export type Photo = { url: string; credit: string; page: string };

/* eslint-disable @typescript-eslint/no-explicit-any */
async function summary(lang: "fr" | "en", title: string): Promise<any | null> {
  try {
    const res = await fetch(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, "_"))}?redirect=true`, {
      headers: { "User-Agent": "ThinkSide/1.0 (contact: site ThinkSide)", Accept: "application/json" },
      next: { revalidate: 7 * 86_400 },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch { return null; }
}

const FOOT = /football|soccer/i;

function clubMentioned(text: string, club?: string) {
  if (!club) return false;
  const words = clubKey(club).split(" ").filter((w) => w.length >= 4);
  const t = fold(text);
  return words.length > 0 && words.some((w) => t.includes(w));
}

function bigger(url: string) {
  return url.replace(/\/(\d+)px-/, "/480px-");
}

export async function findPlayerPhoto(name: string, club?: string): Promise<Photo | null> {
  const candidates = [name, `${name} (football)`, `${name} (footballeur)`, `${name} (footballer)`];
  for (const lang of ["fr", "en"] as const) {
    for (const title of candidates) {
      const s = await summary(lang, title);
      if (!s || s.type === "disambiguation" || !s.thumbnail?.source) continue;
      const text = `${s.description ?? ""} ${s.extract ?? ""}`;
      if (!FOOT.test(text)) continue;
      // Le club actuel doit apparaître dans le résumé : évite les homonymes.
      if (club && !clubMentioned(text, club)) continue;
      return { url: bigger(s.thumbnail.source), credit: "Wikimedia Commons", page: s.content_urls?.desktop?.page ?? "" };
    }
  }
  return null;
}

