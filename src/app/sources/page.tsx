import type { Metadata } from "next";
import { CheckCircle2, CircleDashed } from "lucide-react";
import { dataStatus } from "@/lib/data";

export const metadata: Metadata = { title: "Données et méthodologie" };
export const dynamic = "force-dynamic";

export default function Sources() {
  const s = dataStatus();
  const rows = [
    { n: "football-data.org", d: "Calendriers, scores, classements, effectifs, buteurs, fiches joueurs (12 compétitions).", on: s.footballData },
    { n: "API-Football", d: "Compositions positionnées, portraits, événements détaillés, statistiques de match, blessures, transferts.", on: s.apiFootball },
    { n: "Anthropic (Claude)", d: "Modèle de langage de ThinkAI, qui consulte les données ci-dessus avant de répondre.", on: s.ai },
  ];
  return (
    <div className="mx-auto grid max-w-3xl gap-6">
      <div><div className="text-[11px] font-bold uppercase tracking-[.14em] text-accent">ThinkSources</div><h1 className="font-display text-3xl font-bold">Données et méthodologie</h1></div>
      <div className="card divide-y divide-line">
        {rows.map((r) => (
          <div key={r.n} className="flex gap-3 p-4">
            {r.on ? <CheckCircle2 size={20} className="mt-0.5 text-accent" /> : <CircleDashed size={20} className="mt-0.5 text-muted" />}
            <div><div className="font-semibold">{r.n} <span className="text-xs font-normal text-muted">· {r.on ? "connecté" : "non connecté"}</span></div><div className="text-sm text-muted">{r.d}</div></div>
          </div>
        ))}
      </div>
      <div className="card grid gap-3 p-5 text-sm text-ink-2">
        <h2 className="section-title text-ink">Nos règles</h2>
        <p>Aucune donnée n&apos;est inventée : si une information n&apos;est pas fournie par une source, ThinkSide l&apos;indique au lieu de la remplacer par une valeur fictive.</p>
        <p>Les portraits ne sont affichés que lorsqu&apos;ils sont associés au joueur par la source. Jamais la photo d&apos;un autre joueur.</p>
        <p>ThinkPredict utilise un modèle de Poisson avec correction de Dixon-Coles, alimenté par les résultats domicile/extérieur de la saison, régularisés vers la moyenne du championnat. L&apos;IA explique ces chiffres, elle ne les produit pas.</p>
        <p>Les rumeurs de transfert ne sont jamais présentées comme des faits. Les contenus sponsorisés seront toujours identifiés.</p>
      </div>
    </div>
  );
}
