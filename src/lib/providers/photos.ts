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


// ---------- Photo d'équipe championne (Wikimedia Commons) ----------
export type TeamPhoto = { url: string; title: string; author: string; license: string; page: string };

const COMP_WORDS: Record<string, string[]> = {
  CL: ["Champions League", "UEFA Champions League final"],
  PL: ["Premier League", "champions"], FL1: ["Ligue 1", "champions de France"], PD: ["La Liga", "LaLiga"],
  SA: ["Serie A", "scudetto"], BL1: ["Bundesliga", "Meisterschale"], PPL: ["Primeira Liga", "campeão"],
  DED: ["Eredivisie", "kampioen"], ELC: ["Championship", "promotion"], BSA: ["Brasileirão", "campeão"],
  EC: ["Euro", "UEFA Euro"], WC: ["World Cup", "FIFA World Cup"],
};

const strip = (h?: string) => (h ?? "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

/**
 * Photo libre de droits du dernier vainqueur (célébration, trophée ou équipe).
 * Exige : nom du club dans le titre du fichier, année du titre, licence libre (CC / domaine public).
 * Sinon null : la page garde son fond trophée + écusson.
 */
export async function findChampionPhoto(club: string, year: number, code: string): Promise<TeamPhoto | null> {
  const key = clubKey(club).split(" ").filter((w) => w.length >= 3);
  const words = COMP_WORDS[code] ?? [""];
  const queries = [`${club} ${year} ${words[0]} trophy`, `${club} ${year} ${words[1] ?? words[0]}`, `${club} ${year} celebration`, `${club} ${year} champions`];
  for (const q of queries) {
    try {
      const url = "https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=15"
        + `&gsrsearch=${encodeURIComponent(q + " filetype:bitmap")}&prop=imageinfo&iiprop=url|mime|size|extmetadata&iiurlwidth=1800`;
      const res = await fetch(url, { headers: { "User-Agent": "ThinkSide/1.0 (site football)" }, next: { revalidate: 30 * 86_400 } });
      if (!res.ok) continue;
      const json: any = await res.json();
      const pages: any[] = Object.values(json?.query?.pages ?? {}).sort((a: any, b: any) => (a.index ?? 0) - (b.index ?? 0));
      for (const p of pages) {
        const ii = p.imageinfo?.[0];
        if (!ii || !/jpeg|png|webp/.test(ii.mime ?? "") || (ii.width ?? 0) < 1000 || ii.width < ii.height) continue; // paysage, assez grande
        const title = fold(String(p.title ?? ""));
        if (!key.some((w) => title.includes(w))) continue; // le club doit être nommé dans le fichier
        if (![String(year), String(year - 1)].some((y) => title.includes(y) || String(ii.extmetadata?.DateTimeOriginal?.value ?? "").includes(y))) continue;
        const license = strip(ii.extmetadata?.LicenseShortName?.value);
        if (!/^(CC|Public domain|PD|CC0)/i.test(license)) continue; // licence libre uniquement
        return {
          url: ii.thumburl ?? ii.url, title: String(p.title).replace(/^File:/, ""),
          author: strip(ii.extmetadata?.Artist?.value) || "Auteur inconnu", license, page: ii.descriptionurl ?? "",
        };
      }
    } catch { /* source indisponible : on essaie la requête suivante */ }
  }
  return null;
}
