import { cookies } from "next/headers";
import { language } from "@/lib/locale";
import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import * as fd from "@/lib/providers/football-data";
import { getMatchFull, getPrediction, getSearchIndex, searchItems, compName } from "@/lib/data";

/**
 * ThinkAI : un vrai modèle de langage (Claude, Anthropic) qui consulte les données
 * de ThinkSide via des outils avant de répondre. Aucune réponse préécrite.
 */

const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";

const SYSTEM = `Tu es ThinkAI, l'analyste football de ThinkSide ("Think Beyond the Game").
Règles impératives :
- Avant d'affirmer un fait actuel (club d'un joueur, résultat, classement, calendrier), consulte les outils. Ne te fie pas à ta mémoire pour l'actualité : elle peut être dépassée.
- Si une donnée n'est pas disponible via les outils, dis-le clairement. N'invente jamais un score, une statistique, une blessure ou un transfert.
- Les probabilités viennent de l'outil "prediction" (modèle statistique). Tu les expliques, tu ne les inventes pas et tu ne promets jamais un résultat.
- Distingue fait confirmé, estimation et opinion. Ne donne aucun conseil de pari.
- Réponds en français, de façon claire et structurée, sans jargon inutile (explique xG, etc. si tu l'emploies). Sois concis : 120 à 250 mots sauf demande contraire.
- Termine par une ligne "Sources :" listant les données consultées (fournisseur et type de donnée).`;

const tools: Anthropic.Tool[] = [
  { name: "search", description: "Cherche un joueur, un club ou une compétition par nom (tolère les fautes). Renvoie les identifiants.", input_schema: { type: "object", properties: { query: { type: "string" } }, required: ["query"] } },
  { name: "matches_between", description: "Matchs entre deux dates (AAAA-MM-JJ, écart max 10 jours) dans les compétitions couvertes.", input_schema: { type: "object", properties: { from: { type: "string" }, to: { type: "string" } }, required: ["from", "to"] } },
  { name: "standings", description: "Classement d'une compétition (codes : PL, FL1, PD, SA, BL1, CL, PPL, DED, ELC, BSA).", input_schema: { type: "object", properties: { code: { type: "string" } }, required: ["code"] } },
  { name: "scorers", description: "Meilleurs buteurs et passeurs d'une compétition.", input_schema: { type: "object", properties: { code: { type: "string" } }, required: ["code"] } },
  { name: "team", description: "Fiche d'un club par identifiant : effectif actuel, entraîneur, stade, compétitions, derniers et prochains matchs.", input_schema: { type: "object", properties: { id: { type: "number" } }, required: ["id"] } },
  { name: "player", description: "Fiche d'un joueur par identifiant : club actuel, contrat, poste, nationalité.", input_schema: { type: "object", properties: { id: { type: "number" } }, required: ["id"] } },
  { name: "match", description: "Détail d'un match par identifiant : score, événements, compositions, absences.", input_schema: { type: "object", properties: { id: { type: "number" } }, required: ["id"] } },
  { name: "prediction", description: "Probabilités ThinkPredict (modèle de Poisson) pour un match de championnat, avec facteurs explicatifs.", input_schema: { type: "object", properties: { matchId: { type: "number" } }, required: ["matchId"] } },
];

/* eslint-disable @typescript-eslint/no-explicit-any */
async function runTool(name: string, input: any): Promise<{ out: unknown; source: string }> {
  const fail = (r: { message: string }) => ({ error: r.message });
  switch (name) {
    case "search": {
      const idx = await getSearchIndex();
      return { out: searchItems(idx.items, String(input.query), undefined, 8).map(({ key: _k, ...x }) => { void _k; return x; }), source: "Index ThinkSide (football-data.org)" };
    }
    case "matches_between": {
      const r = await fd.getMatchesByDate(input.from, input.to);
      return { out: r.ok ? r.data.slice(0, 60).map((m) => ({ id: m.id, date: m.utcDate, status: m.status, comp: m.competition.code, home: m.home.name, away: m.away.name, score: m.score })) : fail(r), source: "football-data.org · calendrier" };
    }
    case "standings": {
      const r = await fd.getStandings(input.code);
      return { out: r.ok ? { competition: compName(input.code), season: r.data.season, table: r.data.total.map((x) => ({ pos: x.position, team: x.team.name, id: x.team.id, p: x.played, w: x.won, d: x.draw, l: x.lost, gf: x.goalsFor, ga: x.goalsAgainst, pts: x.points, form: x.form })) } : fail(r), source: `football-data.org · classement ${input.code}` };
    }
    case "scorers": {
      const r = await fd.getScorers(input.code, 15);
      return { out: r.ok ? r.data : fail(r), source: `football-data.org · buteurs ${input.code}` };
    }
    case "team": {
      const [t, m] = await Promise.all([fd.getTeam(input.id), fd.getTeamMatches(input.id)]);
      if (!t.ok) return { out: fail(t), source: "football-data.org" };
      const ms = m.ok ? m.data : [];
      const past = ms.filter((x) => x.status === "FINISHED").slice(-6), next = ms.filter((x) => x.status !== "FINISHED").slice(0, 4);
      const brief = (x: typeof ms[number]) => ({ id: x.id, date: x.utcDate, comp: x.competition.code, home: x.home.name, away: x.away.name, score: `${x.score.home ?? "-"}-${x.score.away ?? "-"}` });
      return { out: { name: t.data.name, coach: t.data.coach, venue: t.data.venue, founded: t.data.founded, competitions: t.data.competitions.map((c) => c.name), squad: t.data.squad.map((p) => ({ id: p.id, name: p.name, pos: p.position, nat: p.nationality, dob: p.dateOfBirth })), recent: past.map(brief), upcoming: next.map(brief) }, source: `football-data.org · club ${t.data.shortName}` };
    }
    case "player": {
      const r = await fd.getPerson(input.id);
      return { out: r.ok ? r.data : fail(r), source: "football-data.org · joueur" };
    }
    case "match": {
      const r = await getMatchFull(input.id);
      if (!r.ok) return { out: fail(r), source: "football-data.org" };
      const { match, injuries } = r.data;
      return { out: { ...match, injuries }, source: `${match.source.provider} · match ${match.home.shortName}-${match.away.shortName}` };
    }
    case "prediction": {
      const m = await fd.getMatch(input.matchId);
      if (!m.ok) return { out: fail(m), source: "ThinkPredict" };
      const p = await getPrediction(m.data);
      return { out: p.ok ? p.data : fail(p), source: "ThinkPredict (modèle de Poisson, classements football-data.org)" };
    }
  }
  return { out: { error: "Outil inconnu" }, source: "" };
}

export type ChatTurn = { role: "user" | "assistant"; content: string };

export async function askThinkAI(history: ChatTurn[], context?: string) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return { ok: false as const, message: "ThinkAI n'est pas encore connecté : ajoutez ANTHROPIC_API_KEY dans les variables d'environnement (voir README)." };
  }
  const client = new Anthropic();
  const today = new Date().toISOString().slice(0, 10);
  const locale=language((await cookies()).get("ts-lang")?.value);
  const system = `${SYSTEM.replace("en français", {fr:"en français",es:"en espagnol",en:"en anglais"}[locale])}\nDate du jour : ${today}.${context ? `\nContexte de la page consultée par l'utilisateur : ${context}` : ""}`;
  const messages: Anthropic.MessageParam[] = history.slice(-10).map((t) => ({ role: t.role, content: t.content }));
  const sources = new Set<string>();

  for (let round = 0; round < 6; round++) {
    const res = await client.messages.create({ model: MODEL, max_tokens: 1200, system, tools, messages });
    if (res.stop_reason !== "tool_use") {
      const text = res.content.filter((b): b is Anthropic.TextBlock => b.type === "text").map((b) => b.text).join("\n").trim();
      return { ok: true as const, answer: text, sources: [...sources], model: MODEL };
    }
    messages.push({ role: "assistant", content: res.content });
    const results: Anthropic.ToolResultBlockParam[] = [];
    for (const b of res.content) {
      if (b.type !== "tool_use") continue;
      const { out, source } = await runTool(b.name, b.input);
      if (source) sources.add(source);
      results.push({ type: "tool_result", tool_use_id: b.id, content: JSON.stringify(out).slice(0, 24_000) });
    }
    messages.push({ role: "user", content: results });
  }
  return { ok: false as const, message: "ThinkAI n'a pas pu terminer son analyse (trop d'étapes). Reformulez la question plus précisément." };
}
