import { NextResponse } from "next/server";
import { findPlayerPhoto } from "@/lib/providers/photos";

// Portrait d'un joueur : /api/photo?name=Bradley%20Barcola&club=Paris%20Saint-Germain
export async function GET(req: Request) {
  const u = new URL(req.url);
  const name = (u.searchParams.get("name") || "").slice(0, 80).trim();
  const club = (u.searchParams.get("club") || "").slice(0, 80).trim() || undefined;
  if (name.length < 3) return NextResponse.json({ photo: null });
  const photo = await findPlayerPhoto(name, club);
  return NextResponse.json({ photo }, { headers: { "Cache-Control": "public, s-maxage=604800, stale-while-revalidate=86400" } });
}
