import type { Metadata } from "next";
import { Check, Minus, Sparkles } from "lucide-react";

export const metadata: Metadata = { title: "ThinkSide Plus" };

// Prix provisoires, modifiables ici (et plus tard dans Stripe).
const STANDARD = "9,99 €";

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
  ["Communauté Discord / Telegram", false, true],
];

export default function Plus() {
  return (
    <div className="grid gap-10">
      <section className="relative overflow-hidden rounded-[32px] bg-night px-6 py-14 text-center text-white">
        <div className="pointer-events-none absolute left-1/2 top-0 h-72 w-[42rem] -translate-x-1/2 rounded-full bg-brand/25 blur-3xl" />
        <div className="relative mx-auto max-w-2xl">
          <span className="chip !bg-brand !text-night"><Sparkles size={13} />ThinkSide Plus</span>
          <h1 className="mt-4 font-display text-4xl font-bold sm:text-5xl">Va plus loin que le score.</h1>
          <p className="mt-4 text-white/70">L&apos;essentiel du football reste gratuit. À son lancement, Plus proposera l&apos;analyse approfondie et soutiendra un projet indépendant.</p>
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
          <span className="absolute -top-3 left-7 rounded-full bg-brand px-3 py-1 text-xs font-bold text-night">Bientôt disponible</span>
          <div className="font-display text-xl font-bold">ThinkSide Plus</div>
          <div className="mt-3 flex items-baseline gap-2"><span className="font-display text-4xl font-bold">{STANDARD}</span><span className="text-muted">/ mois</span></div>
          <p className="mt-1 text-sm text-muted">Un briefing quotidien, des analyses de matchs et un espace privé pour poser tes questions.</p>
          <button disabled className="mt-6 w-full cursor-not-allowed rounded-full bg-night py-3 text-sm font-semibold text-white opacity-70 dark:bg-brand dark:text-night">Ouverture des abonnements prochainement</button>
          <p className="mt-2 text-center text-[11px] text-muted">Le paiement n&apos;est pas encore activé : aucun prélèvement possible.</p>
        </div>
      </section>

      <section className="mx-auto grid w-full max-w-4xl gap-4">
        <h2 className="section-title">Une journée avec Plus · aperçu de l’offre prévue</h2>
        <div className="grid gap-3 sm:grid-cols-2">
        {[
          ["01 · ThinkDaily","Le matin, retrouve les affiches à suivre, les absences confirmées et les duels qui pourraient décider du match."],
          ["02 · Avant le coup d’envoi","Comprends les probabilités avec les performances à domicile et à l’extérieur. Repère les scénarios qui changeraient si un titulaire devait manquer."],
          ["03 · Après le match","Compare le scénario prévu au résultat final. Le débrief revient sur le score, les buteurs et les passes décisives, y compris les prévisions manquées."],
          ["04 · Espace membres","Retrouve les synthèses sur Discord et Telegram, échange sur les analyses et approfondis tes comparaisons avec ThinkAI."],
        ].map(([title,body])=><article key={title} className="card p-5"><h3 className="font-bold text-accent">{title}</h3><p className="mt-2 text-sm leading-relaxed text-ink-2">{body}</p></article>)}
        </div>
      </section>
      <section className="card mx-auto w-full max-w-4xl overflow-auto">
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
