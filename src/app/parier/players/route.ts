import { enabled, member } from "@/lib/account";
import { getTeam } from "@/lib/providers/football-data";
import { getMatchesAround } from "@/lib/data";

export async function GET(request: Request) {
  if (enabled && !(await member()))
    return Response.json([], {
      status: 401,
      headers: { "Cache-Control": "private, no-store" },
    });
  const id = Number(new URL(request.url).searchParams.get("match"));
  const matches = await getMatchesAround(0, 5);
  const game =
    matches.ok &&
    matches.data.find((m) => m.id === id && Date.parse(m.utcDate) > Date.now());
  if (!game) return Response.json([]);
  const squads = await Promise.all(
    [game.home, game.away].map(async (team) => {
      if (!team.id) return [];
      const r = await getTeam(team.id);
      return r.ok
        ? r.data.squad.map((p) => p.name + " · " + team.shortName)
        : [];
    }),
  );
  return Response.json(squads.flat());
}
