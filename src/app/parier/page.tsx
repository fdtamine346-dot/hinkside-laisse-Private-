import { getMatchesAround } from "@/lib/data";
import { Slip } from "./Slip";

export const dynamic = "force-dynamic";

export default async function BettingPage() {
  const result = await getMatchesAround(0,5);
  const games = result.ok ? result.data
    .filter(m => ["SCHEDULED","TIMED"].includes(m.status) && Date.parse(m.utcDate) > Date.now() && m.home.name && m.away.name)
    .sort((a,b) => a.utcDate.localeCompare(b.utcDate))
    .map(m => ({ id:m.id, date:m.utcDate, home:m.home.name, away:m.away.name, league:m.competition.name })) : [];
  return <section className="grid gap-5">
    <h1 className="font-display text-3xl font-bold">Parier <span className="text-base text-muted">18+</span></h1>
    <p>Prépare tes pronostics sur les matchs à venir. Résultat à 90 minutes, temps additionnel inclus.</p>
    <p className="rounded-2xl border border-line p-4 text-sm">Interdit aux mineurs. Jouer comporte des risques de pertes financières, d’isolement et de dépendance. <a className="underline" href="https://www.joueurs-info-service.fr/">Joueurs Info Service</a> · 09 74 75 13 13.</p>
    {result.ok ? <Slip games={games} /> : <p>Calendrier indisponible pour le moment.</p>}
  </section>;
}
