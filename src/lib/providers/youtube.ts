import "server-only";

/**
 * Résumé vidéo d'un match terminé via l'API YouTube Data v3 (clé gratuite, YOUTUBE_API_KEY).
 * On ne garde que des vidéos intégrables, publiées autour de la date du match.
 * Sans clé : null (la page propose alors un lien vers la recherche YouTube).
 */
export type Highlight = { videoId: string; title: string; channel: string };

/* eslint-disable @typescript-eslint/no-explicit-any */
export async function findHighlight(home: string, away: string, utcDate: string): Promise<Highlight | null> {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) return null;
  const d = new Date(utcDate);
  const after = new Date(d.getTime() - 3 * 3600_000).toISOString();
  const before = new Date(d.getTime() + 7 * 86_400_000).toISOString();
  const q = `${home} ${away} résumé highlights`;
  const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoEmbeddable=true&maxResults=5&order=relevance`
    + `&q=${encodeURIComponent(q)}&publishedAfter=${after}&publishedBefore=${before}&key=${key}`;
  try {
    const res = await fetch(url, { next: { revalidate: 30 * 86_400 } }); // un appel par match, gardé 30 jours
    if (!res.ok) return null;
    const json = await res.json();
    const words = [home, away].map((n) => n.toLowerCase().split(" ")[0]);
    const items: any[] = json.items ?? [];
    const best = items.find((i) => words.every((w) => String(i.snippet?.title ?? "").toLowerCase().includes(w))) ?? items[0];
    return best?.id?.videoId ? { videoId: best.id.videoId, title: best.snippet.title, channel: best.snippet.channelTitle } : null;
  } catch { return null; }
}

export const youtubeSearchUrl = (q: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
