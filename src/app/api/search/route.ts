import { NextResponse } from "next/server";
import { getSearchIndex, searchItems, type SearchItem } from "@/lib/data";
import { isConfigured } from "@/lib/providers/football-data";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") || "").slice(0, 60);
  const kinds = url.searchParams.get("kinds")?.split(",").filter((k): k is SearchItem["kind"] => ["player", "team", "competition"].includes(k));
  if (!isConfigured()) return NextResponse.json({ results: [], note: "Recherche indisponible : source de données non configurée." });
  const idx = await getSearchIndex();
  const results = searchItems(idx.items, q, kinds?.length ? kinds : undefined).map(({ key, ...r }) => { void key; return r; });
  return NextResponse.json({
    results,
    note: idx.partial ? "Index en cours de construction : certains championnats ne sont pas encore indexés." : null,
  });
}
