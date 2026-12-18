const sports: Record<string, string> = {
  CL: "uefa_champs_league",
  PL: "epl",
  FL1: "france_ligue_one",
  SA: "italy_serie_a",
  PD: "spain_la_liga",
  BL1: "germany_bundesliga",
  PPL: "portugal_primeira_liga",
  DED: "netherlands_eredivisie",
  ELC: "efl_champ",
  BSA: "brazil_campeonato",
};
export async function GET(request: Request) {
  const key = process.env.ODDS_API_KEY;
  const code = new URL(request.url).searchParams.get("code") || "";
  if (!key || !Object.prototype.hasOwnProperty.call(sports, code))
    return Response.json([]);
  const query = new URLSearchParams({
    apiKey: key,
    bookmakers: "betclic_fr,winamax_fr,unibet_fr",
    markets: "h2h,totals",
    oddsFormat: "decimal",
    includeLinks: "true",
  });
  try {
    const r = await fetch(
      "https://api.the-odds-api.com/v4/sports/soccer_" +
        sports[code] +
        "/odds?" +
        query,
      { next: { revalidate: 300 }, signal: AbortSignal.timeout(6000) },
    );
    if (r.ok) return Response.json(await r.json());
  } catch {
    /* Les pronostics restent disponibles hors ligne. */
  }
  return Response.json([]);
}
