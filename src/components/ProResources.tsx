import { Newspaper, PlayCircle, LineChart, GraduationCap, Globe, ExternalLink } from "lucide-react";

/**
 * Conseils de pro : liens vers des contenus professionnels (articles de presse,
 * vidéos d'analyse, données de référence) sur un joueur, un club ou un match.
 * Liens de recherche ouverts dans un nouvel onglet : toujours à jour, aucun contenu copié.
 */
export type ProTarget =
  | { kind: "player"; name: string; club?: string }
  | { kind: "team"; name: string; website?: string }
  | { kind: "match"; home: string; away: string; date?: string; finished?: boolean }
  | { kind: "competition"; name: string };

type Item = { icon: React.ReactNode; title: string; source: string; href: string };

const yt = (q: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
const news = (q: string) => `https://news.google.com/search?q=${encodeURIComponent(q)}&hl=fr&gl=FR&ceid=FR:fr`;
const wiki = (q: string) => `https://fr.wikipedia.org/w/index.php?search=${encodeURIComponent(q)}`;
const fbref = (q: string) => `https://fbref.com/fr/search/search.fcgi?search=${encodeURIComponent(q)}`;

function host(u?: string) {
  try { return u && /^https?:/.test(u) ? new URL(u).hostname : undefined; } catch { return undefined; }
}

export function proItems(t: ProTarget): Item[] {
  const I = { news: <Newspaper size={18} />, video: <PlayCircle size={18} />, data: <LineChart size={18} />, learn: <GraduationCap size={18} />, web: <Globe size={18} /> };
  if (t.kind === "player") {
    const q = t.club ? `${t.name} ${t.club}` : t.name;
    return [
      { icon: I.news, title: `Dernières actualités sur ${t.name}`, source: "Presse sportive (Google Actualités)", href: news(q) },
      { icon: I.video, title: `Analyse tactique de ${t.name}`, source: "Vidéos YouTube", href: yt(`${t.name} analyse tactique`) },
      { icon: I.video, title: `Ses meilleures actions`, source: "Vidéos YouTube", href: yt(`${t.name} skills goals ${new Date().getFullYear()}`) },
      { icon: I.data, title: "Statistiques avancées détaillées", source: "FBref (données Opta)", href: fbref(t.name) },
      { icon: I.learn, title: "Carrière et parcours", source: "Wikipédia", href: wiki(t.name) },
    ];
  }
  if (t.kind === "team") {
    return [
      { icon: I.news, title: `Actualités de ${t.name}`, source: "Presse sportive (Google Actualités)", href: news(t.name) },
      { icon: I.video, title: "Analyse tactique du jeu de l'équipe", source: "Vidéos YouTube", href: yt(`${t.name} analyse tactique`) },
      { icon: I.video, title: "Conférences de presse de l'entraîneur", source: "Vidéos YouTube", href: yt(`${t.name} conférence de presse`) },
      { icon: I.data, title: "Statistiques avancées de l'équipe", source: "FBref (données Opta)", href: fbref(t.name) },
      ...(host(t.website) ? [{ icon: I.web, title: "Site officiel du club", source: host(t.website)!, href: t.website! }] : []),
    ];
  }
  if (t.kind === "match") {
    const q = `${t.home} ${t.away}`;
    return [
      ...(t.finished ? [{ icon: I.video, title: "Résumé vidéo du match", source: "YouTube", href: yt(`${q} résumé ${t.date ?? ""}`.trim()) }] : []),
      { icon: I.news, title: t.finished ? "Comptes rendus et notes des joueurs" : "Avant-match : compositions probables et enjeux", source: "Presse sportive (Google Actualités)", href: news(q) },
      { icon: I.video, title: t.finished ? "Analyse tactique du match" : "Présentation tactique du match", source: "Vidéos YouTube", href: yt(`${q} analyse tactique`) },
      { icon: I.video, title: "Conférences de presse", source: "Vidéos YouTube", href: yt(`${q} conférence de presse`) },
    ];
  }
  return [
    { icon: I.news, title: `Actualités : ${t.name}`, source: "Presse sportive (Google Actualités)", href: news(t.name) },
    { icon: I.video, title: "Résumés et analyses", source: "Vidéos YouTube", href: yt(`${t.name} résumé analyse`) },
    { icon: I.data, title: "Statistiques de la compétition", source: "FBref (données Opta)", href: fbref(t.name) },
  ];
}

export function ProResources({ target, title = "Conseils de pro" }: { target: ProTarget; title?: string }) {
  return (
    <section className="card p-5">
      <div className="mb-1 flex items-center gap-2"><GraduationCap size={18} className="text-accent" /><h2 className="section-title">{title}</h2></div>
      <p className="mb-3 text-sm text-muted">Articles, vidéos et analyses de professionnels, toujours à jour.</p>
      <ul className="grid gap-2">
        {proItems(target).map((it) => (
          <li key={it.title}>
            <a href={it.href} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-2xl bg-surface-2 p-3 transition hover:ring-1 hover:ring-accent">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-surface text-accent">{it.icon}</span>
              <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{it.title}</span><span className="text-xs text-muted">{it.source}</span></span>
              <ExternalLink size={15} className="shrink-0 text-muted" />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
