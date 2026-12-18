import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { Database, ShieldCheck, Calculator } from "lucide-react";
import { ThinkAIPanel } from "@/components/ThinkAIPanel";
import { Notice } from "@/components/football";
import { dataStatus } from "@/lib/data";

export const metadata: Metadata = { title: "ThinkAI" };
export const dynamic = "force-dynamic";

export default function AIPage() {
  if (!dataStatus().ai) redirect("/conseils"); // ThinkAI masqué tant qu'aucune clé n'est configurée
  const s = dataStatus();
  return (
    <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
      <div className="grid content-start gap-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[.14em] text-accent">ThinkAI</div>
          <h1 className="font-display text-3xl font-bold">L&apos;analyste football qui vérifie avant de répondre</h1>
        </div>
        {!s.ai && <Notice title="ThinkAI n'est pas encore connecté" tone="warn">Ajoutez ANTHROPIC_API_KEY dans les variables d&apos;environnement pour activer le modèle (voir README).</Notice>}
        <ThinkAIPanel big title="ThinkAI" context="Page ThinkAI (question libre)." suggestions={[
          "Pourquoi l'équipe en tête de Ligue 1 encaisse-t-elle si peu ?",
          "Quels jeunes joueurs progressent le plus en Premier League ?",
          "Quels sont les gros matchs de ce week-end et leurs enjeux ?",
          "Comment ThinkPredict calcule-t-il ses probabilités ?",
        ]} />
      </div>
      <aside className="grid content-start gap-3">
        {[
          { i: <Database size={18} />, t: "Connecté aux données", d: "Avant chaque réponse, ThinkAI interroge les classements, calendriers, effectifs et fiches ThinkSide." },
          { i: <Calculator size={18} />, t: "Probabilités calculées, pas inventées", d: "Les chiffres viennent du modèle statistique ThinkPredict ; l'IA les explique." },
          { i: <ShieldCheck size={18} />, t: "Transparent", d: "Chaque réponse indique les données consultées. Si une information manque, ThinkAI le dit." },
        ].map((x) => (
          <div key={x.t} className="card flex gap-3 p-4"><span className="text-accent">{x.i}</span><div><div className="font-semibold">{x.t}</div><div className="text-sm text-muted">{x.d}</div></div></div>
        ))}
      </aside>
    </div>
  );
}
