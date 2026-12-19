import { enabled, member } from "@/lib/account";
import { unstable_cache } from "next/cache";
import { createHash } from "node:crypto";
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

const base = "https://api.the-odds-api.com/v4/sports/";
const reserve = 35;
const lifetime = 6 * 3600;
type Balance = { used: number; remaining: number };

async function balance(): Promise<Balance> {
  const response = await fetch(
    base + "?apiKey=" + encodeURIComponent(process.env.ODDS_API_KEY!),
    {
      cache: "no-store",
      signal: AbortSignal.timeout(4500),
    },
  );
  const used = response.headers.get("x-requests-used");
  const remaining = response.headers.get("x-requests-remaining");
  if (
    !response.ok ||
    !used ||
    !remaining ||
    !/^\d+$/.test(used) ||
    !/^\d+$/.test(remaining)
  ) {
    throw new Error("Quota inconnu");
  }
  return { used: Number(used), remaining: Number(remaining) };
}

// Snapshot per UTC day and account. Never put the API key into the cache key.
const opening = unstable_cache(balanceForDay, ["odds-opening-v1"], {
  revalidate: 86400,
});
async function balanceForDay(_account: string, _date: string) {
  return balance();
}

let queue = Promise.resolve();
let localDay = "";
let highWater = 0;
let start = 0;
const blocked = new Map<string, number>();
async function reserveCall(account: string, cost: number) {
  const today = new Date().toISOString().slice(0, 10);
  const tag = account + today;
  if ((blocked.get(tag) || 0) > Date.now()) return false;
  const first = await opening(account, today);
  const live = await balance();
  if (localDay !== tag) {
    localDay = tag;
    start = first.used;
    highWater = start;
    blocked.clear();
  }
  start = Math.min(start, first.used);
  highWater = Math.max(highWater, live.used);
  const spent = highWater - start;
  const left = live.remaining - (highWater - live.used);
  // Budget du jour : le crédit restant du mois (hors réserve) réparti sur les jours qui restent,
  // jamais moins de 15. Un forfait plus gros est donc utilisé automatiquement.
  const d = new Date();
  const daysLeft = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate() - d.getUTCDate() + 1;
  const daily = Math.max(15, Math.floor((left + spent - reserve) / daysLeft));
  if (spent >= daily || left <= reserve) {
    blocked.set(tag, Date.now() + 3600000);
    return false;
  }
  if (
    spent + cost > daily ||
    left - cost < reserve ||
    new Date().toISOString().slice(0, 10) !== today
  )
    return false;
  highWater += cost;
  return true;
}

// Cache entries are shared across visitors. All three bookmakers fit in one region.
const cached = unstable_cache(
  async (
    account: string,
    code: string,
    eventId: string,
    markets: string,
    day: string,
  ) => {
    const cost = markets.split(",").length;
    const slot = queue.then(
      () =>
        day === new Date().toISOString().slice(0, 10) &&
        reserveCall(account, cost),
    );
    queue = slot.then(
      () => {},
      () => {},
    );
    if (!(await slot)) return null;
    const query = new URLSearchParams({
      apiKey: process.env.ODDS_API_KEY!,
      bookmakers: "betclic_fr,winamax_fr,unibet_fr",
      markets,
      oddsFormat: "decimal",
      includeLinks: "true",
    });
    const path =
      "soccer_" +
      sports[code] +
      (eventId ? "/events/" + eventId : "") +
      "/odds?";
    const response = await fetch(base + path + query, {
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) throw new Error("Cotes indisponibles");
    return response.json();
  },
  ["odds-shared-v2"],
  { revalidate: lifetime },
);

const pending = new Map<string, Promise<unknown>>();
function load(
  account: string,
  code: string,
  id: string,
  markets: string,
): Promise<unknown> {
  const day = new Date().toISOString().slice(0, 10);
  const k = [account, code, id, markets, day].join(":");
  const hit = pending.get(k);
  if (hit) return hit;
  const task = cached(account, code, id, markets, day).finally(() =>
    pending.delete(k),
  );
  pending.set(k, task);
  return task;
}

export async function GET(request: Request) {
  if (enabled && !(await member()))
    return Response.json([], {
      status: 401,
      headers: { "Cache-Control": "private, no-store" },
    });
  const key = process.env.ODDS_API_KEY;
  const params = new URL(request.url).searchParams;
  const code = params.get("code") || "";
  const event = params.get("event");
  const parts = event?.match(/^([a-f0-9]{32})-(1|2|4|5|6|7|9|10|11)$/);
  if (
    !key ||
    !Object.prototype.hasOwnProperty.call(sports, code) ||
    (event !== null && !parts)
  )
    return Response.json([]);
  const account = createHash("sha256").update(key).digest("hex").slice(0, 16);
  try {
    const games = await load(account, code, "", "h2h,totals");
    if (!Array.isArray(games)) return Response.json([]);
    const future = games.filter(
      (g) => Date.parse(g.commence_time) > Date.now(),
    );
    if (!parts) return Response.json(future);
    const market = marketKeys[Number(parts[2])];
    if (!market || !future.some((g) => g.id === parts[1]))
      return Response.json([]);
    return Response.json((await load(account, code, parts[1], market)) ?? []);
  } catch {
    return Response.json([]);
  }
}
