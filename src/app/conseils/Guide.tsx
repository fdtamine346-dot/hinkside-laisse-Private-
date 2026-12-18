import { ExternalLink } from "lucide-react";

// Guide de l'analyste : textes rédigés pour ThinkSide, avec un lien pour approfondir en vidéo.
const yt = (q: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;

const LESSONS = [
  { t: "Les expected goals (xG)", d: "La probabilité qu'un tir devienne un but, selon sa position, l'angle et le type d'action. Une équipe qui crée 2,5 xG par match se procure beaucoup d'occasions nettes, même si elle ne les marque pas toutes. Sur plusieurs matchs, l'xG prédit mieux les résultats que le score lui-même.", q: "expected goals expliqué" },
  { t: "Le pressing", d: "Récupérer le ballon haut, près du but adverse. On le mesure souvent avec le PPDA (passes adverses autorisées avant une action défensive) : plus il est bas, plus l'équipe presse. Un pressing intense épuise les joueurs : regardez l'enchaînement des matchs.", q: "pressing football analyse PPDA" },
  { t: "Bloc haut, bloc bas", d: "La hauteur de la ligne défensive. Un bloc haut étouffe l'adversaire mais laisse de l'espace dans le dos ; un bloc bas protège la surface et mise sur les contre-attaques. Le duel entre deux blocs explique beaucoup de matchs.", q: "bloc haut bloc bas football tactique" },
  { t: "Les transitions", d: "Les secondes qui suivent une perte ou une récupération du ballon. Les équipes rapides vers l'avant y marquent une grande partie de leurs buts. Une équipe qui perd beaucoup de ballons au milieu est vulnérable en transition.", q: "transitions football analyse tactique" },
  { t: "Lire une composition", d: "4-3-3, 3-5-2… Le système ne dit pas tout : regardez qui occupe la largeur (latéraux ou ailiers), qui oriente le jeu au milieu et qui reste devant à la perte du ballon. Un seul changement de joueur peut modifier tout le plan de jeu.", q: "lire une composition football expliqué" },
  { t: "Les coups de pied arrêtés", d: "Corners et coups francs représentent environ un quart des buts. Une équipe grande et bien organisée sur ces phases peut gagner des matchs serrés sans dominer le jeu.", q: "coups de pied arrêtés analyse football" },
  { t: "Probabilités et cotes", d: "Une cote de 2,00 correspond à une probabilité implicite d'environ 50 %, avant la marge du bookmaker. Comparer cette probabilité à celle de ThinkPredict aide à comprendre un match, mais aucune probabilité n'est une certitude : ne misez jamais plus que ce que vous acceptez de perdre.", q: "probabilité implicite cote expliqué" },
  { t: "La fatigue et le calendrier", d: "Trois matchs en huit jours, un long déplacement, des prolongations : la fraîcheur physique pèse sur l'intensité et les fins de match. Vérifiez toujours le calendrier récent des deux équipes avant d'analyser un match.", q: "fatigue calendrier football performance analyse" },
];

export function Guide() {
  return (
    <section className="card p-5">
      <h2 className="section-title">Le guide de l&apos;analyste</h2>
      <p className="mb-4 text-sm text-muted">Les notions qu&apos;utilisent les pros pour lire un match, expliquées simplement.</p>
      <div className="grid gap-3 md:grid-cols-2">
        {LESSONS.map((l) => (
          <article key={l.t} className="flex flex-col rounded-2xl bg-surface-2 p-4">
            <h3 className="font-semibold">{l.t}</h3>
            <p className="mt-1 flex-1 text-sm text-ink-2">{l.d}</p>
            <a href={yt(l.q)} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-accent">Approfondir en vidéo <ExternalLink size={13} /></a>
          </article>
        ))}
      </div>
    </section>
  );
}
