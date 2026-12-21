import type { Metadata } from "next";
import { Check, Minus, Sparkles } from "lucide-react";

export const metadata: Metadata = { title: "ThinkSide Plus" };

// Prix provisoires, modifiables ici (et plus tard dans Stripe).
const FOUNDER = "4,99 €";
const STANDARD = "7,99 €";

const ROWS: [string, boolean | string, boolean | string][] = [
  ["Résultats, calendriers, classements", true, true],
  ["Pages clubs, fiches joueurs, compositions", true, true],
  ["MySide (clubs, joueurs, thème)", true, "Avancé"],
  ["ThinkCompare", "Essentiel", "Toutes périodes"],
  ["ThinkAI", "3 questions / jour · 15 avec compte", "Usage étendu"],
  ["Probabilités (résultat, buts, scores, joueurs)", "Tous les matchs", "Avis de pros, analyses et articles"],
  ["ThinkPredict", "Probabilités 1/N/2", "Facteurs détaillés et historique"],
  ["Briefing football quotidien (ThinkDaily)", false, true],
  ["Sans publicité", false, true],
  ["Accès anticipé aux nouveautés", false, true],
  ["Badge fondateur", false, "Offre fondateur"],
];

export default function Plus() {
  return (
    <div className="grid gap-10">
      <section className="relative overflow-hidden rounded-[32px] bg-night px-6 py-14 text-center text-white">
        <div className="pointer-events-none absolute left-1/2 top-0 h-72 w-[42rem] -translate-x-1/2 rounded-full bg-brand/25 blur-3xl" />
        <div className="relative mx-auto max-w-2xl">
          <span className="chip !bg-brand !text-night"><Sparkles size={13} />ThinkSide Plus</span>
          <h1 className="mt-4 font-display text-4xl font-bold sm:text-5xl">Va plus loin que le score.</h1>
          <p className="mt-4 text-white/70">L&apos;essentiel du football reste gratuit. Plus débloque l&apos;analyse approfondie et soutient un projet indépendant.</p>
        </div>
      </section>

      <section className="mx-auto grid w-full max-w-4xl gap-5 md:grid-cols-2">
        <div className="card p-7">
          <div className="font-display text-xl font-bold">ThinkSide Free</div>
          <div className="mt-3 font-display text-4xl font-bold">0 €</div>
          <p className="mt-2 text-sm text-muted">Pour suivre tous les matchs et comprendre l&apos;essentiel.</p>
          <div className="mt-6 rounded-full bg-surface-2 py-3 text-center text-sm font-semibold">Votre offre actuelle</div>
        </div>
        <div className="relative rounded-[18px] border-2 border-accent bg-surface p-7 shadow-xl">
          <span className="absolute -top-3 left-7 rounded-full bg-brand px-3 py-1 text-xs font-bold text-night">Offre fondateur</span>
          <div className="font-display text-xl font-bold">ThinkSide Plus</div>
          <div className="mt-3 flex items-baseline gap-2"><span className="font-display text-4xl font-bold">{FOUNDER}</span><span className="text-muted">/ mois</span></div>
          <p className="mt-1 text-sm text-muted">Tarif fondateur garanti tant que l&apos;abonnement reste actif. Tarif standard prévu : {STANDARD} / mois. Sans engagement.</p>
          <button disabled className="mt-6 w-full cursor-not-allowed rounded-full bg-night py-3 text-sm font-semibold text-white opacity-70 dark:bg-brand dark:text-night">Ouverture des abonnements prochainement</button>
          <p className="mt-2 text-center text-[11px] text-muted">Le paiement n&apos;est pas encore activé : aucun prélèvement possible.</p>
        </div>
      </section>

      <section className="card mx-auto w-full max-w-4xl overflow-hidden">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-line bg-surface-2 text-left"><th className="p-4 font-semibold">Fonctionnalité</th><th className="p-4 text-center font-semibold">Free</th><th className="p-4 text-center font-semibold text-accent">Plus</th></tr></thead>
          <tbody>
            {ROWS.map(([l, f, p]) => (
              <tr key={l} className="border-b border-line/60 last:border-0">
                <td className="p-4">{l}</td>
                {[f, p].map((v, i) => <td key={i} className="p-4 text-center">{v === true ? <Check size={18} className="mx-auto text-accent" /> : v === false ? <Minus size={18} className="mx-auto text-muted" /> : <span className="text-xs font-semibold">{v}</span>}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="mx-auto grid w-full max-w-4xl gap-3 text-sm sm:grid-cols-2">
        {[
          ["Puis-je annuler facilement ?", "Oui, en un clic depuis votre compte, sans frais. L'accès reste actif jusqu'à la fin de la période payée."],
          ["Les prédictions sont-elles des conseils de pari ?", "Non. ThinkPredict publie des probabilités statistiques expliquées, jamais des certitudes ni des conseils de mise."],
          ["Et la communauté Discord / Telegram ?", "Les espaces membres seront ouverts avec le lancement de Plus. Ils ne sont pas encore créés."],
          ["Les sponsors influencent-ils les analyses ?", "Jamais. Les contenus sponsorisés seront clairement signalés et séparés des analyses."],
        ].map(([q, a]) => <div key={q} className="card p-5"><div className="font-semibold">{q}</div><div className="mt-1 text-muted">{a}</div></div>)}
      </section>
    </div>
  );
}
