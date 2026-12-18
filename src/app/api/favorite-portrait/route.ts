import * as fd from "@/lib/providers/football-data";
import * as af from "@/lib/providers/api-football";

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id");
  if (!id || !/^[1-9]\d{0,8}$/.test(id) || !af.apiFootballEnabled()) {
    return Response.json(null);
  }
  const person = await fd.getPerson(Number(id));
  if (!person.ok || !person.data.currentTeam?.name) return Response.json(null);
  const photos = await af.getSquadPhotos(person.data.currentTeam.name);
  return Response.json(af.matchPhoto(photos, person.data.name) ?? null, {
    headers: { "Cache-Control": "public, max-age=3600, s-maxage=3600" }
  });
}
