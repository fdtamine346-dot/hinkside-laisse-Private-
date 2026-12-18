import { marketKeys } from "../markets";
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
    if (r.ok) {
      const data = await r.json();
      const event = new URL(request.url).searchParams.get("event");
      if (!event) return Response.json(data);
      const parts = /^([a-f0-9]{32})-(\d{1,2})$/.exec(event);
      if (
        !parts ||
        !marketKeys[Number(parts[2])] ||
        !Array.isArray(data) ||
        !data.some((e) => e.id === parts[1])
      )
        return Response.json([]);
      query.set("markets", marketKeys[Number(parts[2])]);
      const detail = await fetch(
        "https://api.the-odds-api.com/v4/sports/soccer_" +
          sports[code] +
          "/events/" +
          parts[1] +
          "/odds?" +
          query,
        { next: { revalidate: 300 }, signal: AbortSignal.timeout(6000) },
      );
      if (detail.ok) return Response.json(await detail.json());
    }
  } catch {
    /* Les pronostics restent disponibles hors ligne. */
  }
  return Response.json([]);
}
