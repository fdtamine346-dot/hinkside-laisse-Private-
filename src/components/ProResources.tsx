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

export type Group = { title: string; items: Item[] };

const tm = (q: string) => `https://www.transfermarkt.fr/schnellsuche/ergebnis/schnellsuche?query=${encodeURIComponent(q)}`;
const newsEn = (q: string) => `https://news.google.com/search?q=${encodeURIComponent(q)}&hl=en-GB&gl=GB&ceid=GB:en`;
const year = new Date().getFullYear();

/** Ressources regroupées par type (actualités, vidéos, analyse, données, officiel). */
export function proGroups(t: ProTarget): Group[] {
  const I = { news: <Newspaper size={18} />, video: <PlayCircle size={18} />, data: <LineChart size={18} />, learn: <GraduationCap size={18} />, web: <Globe size={18} /> };
  if (t.kind === "player") {
    const q = t.club ? `${t.name} ${t.club}` : t.name;
    return [
      { title: "Actualités", items: [
        { icon: I.news, title: `Dernières actualités sur ${t.name}`, source: "Presse française (Google Actualités)", href: news(q) },
        { icon: I.news, title: "Presse internationale", source: "Presse anglophone (Google Actualités)", href: newsEn(q) },
        { icon: I.news, title: "Interviews et déclarations", source: "Presse (Google Actualités)", href: news(`${t.name} interview`) },
      ] },
      { title: "Vidéos", items: [
        { icon: I.video, title: "Ses meilleures actions de la saison", source: "YouTube", href: yt(`${t.name} skills goals ${year}`) },
        { icon: I.video, title: "Tous ses buts", source: "YouTube", href: yt(`${t.name} all goals ${year}`) },
        { icon: I.video, title: "Interviews vidéo", source: "YouTube", href: yt(`${t.name} interview`) },
      ] },
      { title: "Analyse de pro", items: [
        { icon: I.learn, title: `Analyse tactique : le rôle de ${t.name}`, source: "YouTube", href: yt(`${t.name} analyse tactique`) },
        { icon: I.learn, title: "Points forts et axes de progression", source: "YouTube", href: yt(`${t.name} scouting report`) },
      ] },
      { title: "Données et carrière", items: [
        { icon: I.data, title: "Statistiques avancées (xG, passes, duels)", source: "FBref (données Opta)", href: fbref(t.name) },
        { icon: I.data, title: "Valeur marchande et historique des transferts", source: "Transfermarkt", href: tm(t.name) },
        { icon: I.learn, title: "Carrière et parcours", source: "Wikipédia", href: wiki(t.name) },
      ] },
    ];
  }
  if (t.kind === "team") {
    return [
      { title: "Actualités", items: [
        { icon: I.news, title: `Actualités de ${t.name}`, source: "Presse française (Google Actualités)", href: news(t.name) },
        { icon: I.news, title: "Mercato et rumeurs (à vérifier)", source: "Presse (Google Actualités)", href: news(`${t.name} mercato transfert`) },
        { icon: I.news, title: "Blessures et absences", source: "Presse (Google Actualités)", href: news(`${t.name} blessure absent`) },
      ] },
      { title: "Vidéos", items: [
        { icon: I.video, title: "Derniers résumés de matchs", source: "YouTube", href: yt(`${t.name} résumé`) },
        { icon: I.video, title: "Conférences de presse de l'entraîneur", source: "YouTube", href: yt(`${t.name} conférence de presse`) },
      ] },
      { title: "Analyse de pro", items: [
        { icon: I.learn, title: "Système de jeu et animation tactique", source: "YouTube", href: yt(`${t.name} analyse tactique`) },
        { icon: I.learn, title: "Forces et faiblesses de l'équipe", source: "YouTube", href: yt(`${t.name} tactical analysis`) },
      ] },
      { title: "Données et officiel", items: [
        { icon: I.data, title: "Statistiques avancées de l'équipe", source: "FBref (données Opta)", href: fbref(t.name) },
        { icon: I.data, title: "Effectif, valeurs et transferts", source: "Transfermarkt", href: tm(t.name) },
        ...(host(t.website) ? [{ icon: I.web, title: "Site officiel du club", source: host(t.website)!, href: t.website! }] : []),
        { icon: I.learn, title: "Histoire et palmarès", source: "Wikipédia", href: wiki(t.name) },
      ] },
    ];
  }
  if (t.kind === "match") {
    const q = `${t.home} ${t.away}`;
    return [
      { title: t.finished ? "Après le match" : "Avant le match", items: [
        ...(t.finished ? [{ icon: I.video, title: "Résumé vidéo du match", source: "YouTube", href: yt(`${q} résumé ${t.date ?? ""}`.trim()) }] : []),
        { icon: I.news, title: t.finished ? "Comptes rendus et notes des joueurs" : "Compositions probables et enjeux", source: "Presse (Google Actualités)", href: news(q) },
        { icon: I.video, title: "Conférences de presse", source: "YouTube", href: yt(`${q} conférence de presse`) },
      ] },
      { title: "Analyse de pro", items: [
        { icon: I.learn, title: t.finished ? "Analyse tactique du match" : "Présentation tactique du match", source: "YouTube", href: yt(`${q} analyse tactique`) },
        { icon: I.data, title: "Historique des confrontations", source: "Presse (Google Actualités)", href: news(`${q} historique confrontations`) },
      ] },
    ];
  }
  return [
    { title: "Actualités", items: [
      { icon: I.news, title: `Actualités : ${t.name}`, source: "Presse (Google Actualités)", href: news(t.name) },
      { icon: I.news, title: "Classement et course au titre", source: "Presse (Google Actualités)", href: news(`${t.name} classement titre`) },
    ] },
    { title: "Vidéos et analyse", items: [
      { icon: I.video, title: "Résumés de la dernière journée", source: "YouTube", href: yt(`${t.name} résumé journée`) },
      { icon: I.learn, title: "Analyses tactiques", source: "YouTube", href: yt(`${t.name} analyse tactique`) },
    ] },
    { title: "Données", items: [
      { icon: I.data, title: "Statistiques de la compétition", source: "FBref (données Opta)", href: fbref(t.name) },
      { icon: I.learn, title: "Histoire et palmarès", source: "Wikipédia", href: wiki(t.name) },
    ] },
  ];
}

export function proItems(t: ProTarget): Item[] { return proGroups(t).flatMap((g) => g.items); }

export function ProResources({ target, title = "Conseils de pro" }: { target: ProTarget; title?: string }) {
  return (
    <section className="card p-5">
      <div className="mb-1 flex items-center gap-2"><GraduationCap size={18} className="text-accent" /><h2 className="section-title">{title}</h2></div>
      <p className="mb-3 text-sm text-muted">Articles, vidéos et analyses de professionnels, toujours à jour.</p>
      <div className="grid gap-4">
        {proGroups(target).map((g) => (
          <div key={g.title}>
            <div className="mb-2 text-[11px] font-bold uppercase tracking-[.12em] text-muted">{g.title}</div>
            <ul className="grid gap-2 sm:grid-cols-2">
              {g.items.map((it) => (
                <li key={it.title}>
                  <a href={it.href} target="_blank" rel="noopener noreferrer" className="flex h-full items-center gap-3 rounded-2xl bg-surface-2 p-3 transition hover:ring-1 hover:ring-accent">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-surface text-accent">{it.icon}</span>
                    <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{it.title}</span><span className="text-xs text-muted">{it.source}</span></span>
                    <ExternalLink size={15} className="shrink-0 text-muted" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
