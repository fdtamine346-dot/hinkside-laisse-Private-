import { enabled } from "@/lib/account";
/* eslint-disable @next/next/no-html-link-for-pages -- reinitialise the private layout on account change */
import { getMatchesForDay } from "@/lib/data";
import { Slip } from "./Slip";
import { afficheScore, orderGames } from "./affiches";

export const dynamic = "force-dynamic";

export default async function BettingPage({searchParams}: {searchParams: Promise<{club?:string; joueur?:string}>}) {
  const {club, joueur} = await searchParams;
  const initialClub = typeof club === "string" ? club.slice(0,100) : "";
  const initialPlayer = typeof joueur === "string" ? joueur.slice(0,100) : "";
  const result = await getMatchesForDay(0); // même requête en cache que l'accueil et ThinkLive
  const games = result.ok
    ? orderGames(result.data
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
          fame: afficheScore(m.home.id, m.away.id, m.competition.code),
        })))
    : [];
  return (
    <section className="grid gap-5">
      {enabled && (
        <a className="justify-self-end text-sm underline" href="/connexion">
          Mon compte · Déconnexion
        </a>
      )}
      {result.ok ? (
        <Slip key={initialClub + "/" + initialPlayer} initialClub={initialClub} initialPlayer={initialPlayer} games={games} connected={Boolean(process.env.ODDS_API_KEY)} />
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
    </section>
  );
}
