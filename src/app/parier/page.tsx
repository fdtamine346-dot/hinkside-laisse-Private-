import { enabled, member } from "@/lib/account";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getMatchesAround } from "@/lib/data";
import { Slip } from "./Slip";

export const dynamic = "force-dynamic";

export default async function BettingPage() {
  if (enabled && !(await member())) redirect("/connexion");
  const result = await getMatchesAround(0, 5);
  const games = result.ok
    ? result.data
        .filter(
          (m) =>
            ["SCHEDULED", "TIMED"].includes(m.status) &&
            Date.parse(m.utcDate) > Date.now() &&
            m.home.name &&
            m.away.name,
        )
        .sort((a, b) => a.utcDate.localeCompare(b.utcDate))
        .map((m) => ({
          id: m.id,
          date: m.utcDate,
          home: m.home.name,
          away: m.away.name,
          league: m.competition.name,
          code: m.competition.code,
          ids: [m.home.id, m.away.id],
          logos: [m.home.crest, m.away.crest],
          names: [m.home.shortName, m.away.shortName],
        }))
    : [];
  return (
    <section className="grid gap-5">
      {enabled && (
        <Link className="justify-self-end text-sm underline" href="/connexion">
          Mon compte · Déconnexion
        </Link>
      )}
      {result.ok ? (
        <Slip games={games} connected={Boolean(process.env.ODDS_API_KEY)} />
      ) : (
        <p>Calendrier indisponible pour le moment.</p>
      )}
      <p className="rounded-2xl border border-line p-4 text-sm">
        Interdit aux mineurs. Jouer comporte des risques de pertes financières,
        d’isolement et de dépendance.{" "}
        <a className="underline" href="https://www.joueurs-info-service.fr/">
          Joueurs Info Service
        </a>{" "}
        · 09 74 75 13 13.
      </p>
      <a
        className="text-xs text-muted"
        href="https://images.unsplash.com/photo-1522778119026-d647f0596c20"
      >
        Photo du stade · Unsplash
      </a>
    </section>
  );
}
