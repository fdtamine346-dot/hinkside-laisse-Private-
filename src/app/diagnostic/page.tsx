import type { Metadata } from "next";

// Page de diagnostic : interroge directement football-data.org (sans cache) et affiche
// ce que la source renvoie réellement. Ne montre jamais la clé.
export const metadata: Metadata = { title: "Diagnostic", robots: { index: false } };
export const dynamic = "force-dynamic";

const BASE = process.env.FOOTBALL_DATA_BASE_URL || "https://api.football-data.org/v4";

/* eslint-disable @typescript-eslint/no-explicit-any */
async function probe(path: string, summarize: (j: any) => string) {
  const t = Date.now();
  try {
    const res = await fetch(`${BASE}${path}`, { headers: process.env.FOOTBALL_DATA_KEY ? { "X-Auth-Token": process.env.FOOTBALL_DATA_KEY } : {}, cache: "no-store" });
    const text = await res.text();
    let info = "";
    try { const j = JSON.parse(text); info = res.ok ? summarize(j) : String(j.message ?? text).slice(0, 200); } catch { info = text.slice(0, 200); }
    return { path, status: res.status, ms: Date.now() - t, left: res.headers.get("X-Requests-Available-Minute"), info };
  } catch (e) {
    return { path, status: 0, ms: Date.now() - t, left: null, info: String(e).slice(0, 200) };
  }
}

export default async function Diagnostic() {
  const d = (o: number) => { const x = new Date(); x.setUTCDate(x.getUTCDate() + o); return x.toISOString().slice(0, 10); };
  const rows = [];
  rows.push(await probe("/competitions/PL/standings", (j) => (j.standings ?? []).map((s: any) => `${s.type}/${s.group ?? "-"}: ${s.table?.length ?? 0} lignes`).join(" · ") || "aucun classement"));
  rows.push(await probe(`/matches?dateFrom=${d(-4)}&dateTo=${d(5)}`, (j) => `${j.matches?.length ?? 0} matchs`));
  rows.push(await probe("/teams/64/matches", (j) => { const m = j.matches ?? []; return `${m.length} matchs (Liverpool) · ${m.filter((x: any) => x.status === "FINISHED").length} terminés · ${m.filter((x: any) => ["SCHEDULED", "TIMED"].includes(x.status)).length} à venir`; }));
  rows.push(await probe("/competitions/FL1/scorers?limit=3", (j) => (j.scorers ?? []).map((s: any) => `${s.player?.name} ${s.goals}`).join(", ")));
  return (
    <div className="mx-auto grid max-w-3xl gap-4">
      <h1 className="font-display text-3xl font-bold">Diagnostic des données</h1>
      <p className="text-sm text-muted">Clé football-data : {process.env.FOOTBALL_DATA_KEY ? "présente" : "ABSENTE"} · Clé ThinkAI : {process.env.ANTHROPIC_API_KEY ? "présente" : "absente"} · Clé YouTube : {process.env.YOUTUBE_API_KEY ? "présente" : "absente"}</p>
      <div className="card divide-y divide-line text-sm">
        {rows.map((r) => (
          <div key={r.path} className="grid gap-1 p-4">
            <div className="flex flex-wrap items-center gap-2"><span className={`chip ${r.status === 200 ? "!bg-brand/20 !text-brand-deep" : "!bg-rose-100 !text-rose-700"}`}>HTTP {r.status}</span><code className="text-xs">{r.path}</code></div>
            <div>{r.info}</div>
            <div className="text-xs text-muted">{r.ms} ms · requêtes restantes cette minute : {r.left ?? "?"}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
