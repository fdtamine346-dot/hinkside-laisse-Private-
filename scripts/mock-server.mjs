// Serveur FICTIF pour tester ThinkSide sans clé ni réseau.
// Clubs, joueurs et scores sont INVENTÉS (aucun nom réel) et reproduisent
// uniquement le FORMAT de l'API football-data.org v4.
// Usage : node scripts/mock-server.mjs  puis  FOOTBALL_DATA_BASE_URL=http://localhost:4010/v4 npm run dev
import http from "node:http";

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const PORT = Number(process.env.MOCK_PORT || 4010);
const BASE = `http://localhost:${PORT}`;

const COLORS = ["#C8102E", "#1D428A", "#FDB913", "#00A650", "#6C1D45", "#0B0B0B", "#E35205", "#5B2C83"];
const LEAGUES = {
  PL: { id: 2021, name: "Premier League", area: "England", clubs: ["Northbridge", "Kingsmoor", "Ashford Vale", "Redhaven", "Castleford Town", "Westerley", "Brookfield", "Harrowgate"] },
  FL1: { id: 2015, name: "Ligue 1", area: "France", clubs: ["Olympique Vauclair", "Stade Montrive", "FC Belleroche", "AS Corval", "Racing Lunel", "US Ambrière", "SC Valmont", "FC Saint-Aubry"] },
};
const FIRST = ["Léo", "Noah", "Elias", "Tom", "Sami", "Hugo", "Ilyes", "Matteo", "Owen", "Nils", "Yanis", "Adam", "Luca", "Jonas", "Rayan", "Milo", "Teo", "Isak"];
const LAST = ["Varenne", "Calder", "Morvan", "Ostrel", "Brunet", "Haldane", "Quillet", "Rennick", "Dorval", "Tessier", "Ambrose", "Lefort", "Kestrel", "Marlow", "Sorel", "Vidal", "Penrose", "Arnaud", "Grell", "Fenwick"];
const NATS = ["France", "England", "Spain", "Portugal", "Brazil", "Senegal", "Netherlands", "Belgium"];
const POS = [["Goalkeeper", 2], ["Centre-Back", 4], ["Left-Back", 1], ["Right-Back", 1], ["Defensive Midfield", 2], ["Central Midfield", 3], ["Attacking Midfield", 1], ["Left Winger", 1], ["Right Winger", 1], ["Centre-Forward", 2]];

const teams = new Map(), persons = new Map(), comps = {};
let tid = 9000, pid = 50000, mid = 700000;
for (const [code, L] of Object.entries(LEAGUES)) {
  comps[code] = { id: L.id, code, name: L.name, emblem: null, area: { name: L.area, flag: null }, teams: [] };
  L.clubs.forEach((name, i) => {
    const id = ++tid;
    const squad = [];
    let n = 1;
    for (const [pos, k] of POS) for (let j = 0; j < k; j++) {
      const p = { id: ++pid, name: `${pick(FIRST)} ${pick(LAST)}`, position: pos, dateOfBirth: `${1994 + Math.floor(rnd() * 12)}-0${1 + Math.floor(rnd() * 9)}-1${Math.floor(rnd() * 9)}`, nationality: pick(NATS), shirtNumber: n++ };
      squad.push(p);
    }
    const t = { id, name: `${name}${code === "PL" ? " FC" : ""}`, shortName: name, tla: name.slice(0, 3).toUpperCase(), crest: `${BASE}/crest/${id}.svg`, color: COLORS[i],
      founded: 1880 + Math.floor(rnd() * 60), venue: `${name} Park (stade fictif)`, clubColors: "Couleurs fictives", area: { name: L.area }, website: null,
      coach: { id: ++pid, name: `${pick(FIRST)} ${pick(LAST)}`, nationality: pick(NATS) }, squad,
      runningCompetitions: [{ id: L.id, code, name: L.name, emblem: null }, ...(i < 2 ? [{ id: 2001, code: "CL", name: "UEFA Champions League", emblem: null }] : [])] };
    teams.set(id, t); comps[code].teams.push(t);
    for (const p of squad) persons.set(p.id, { ...p, firstName: p.name.split(" ")[0], lastName: p.name.split(" ")[1], section: p.position, currentTeam: { id, name: t.name, shortName: t.shortName, tla: t.tla, crest: t.crest, area: t.area, contract: { start: "2023-07", until: "2028-06" } } });
  });
}

// Calendrier : aller-retour, un match par équipe tous les 3,5 jours, centré sur aujourd'hui
const day = 86400000, now = Date.now();
const matches = [];
for (const [code, C] of Object.entries(comps)) {
  const ids = C.teams.map((t) => t.id), n = ids.length;
  const rounds = [];
  const arr = [...ids];
  for (let r = 0; r < n - 1; r++) {
    const pairs = []; for (let i = 0; i < n / 2; i++) pairs.push(r % 2 ? [arr[n - 1 - i], arr[i]] : [arr[i], arr[n - 1 - i]]);
    rounds.push(pairs); arr.splice(1, 0, arr.pop());
  }
  const all = [...rounds, ...rounds.map((p) => p.map(([a, b]) => [b, a]))];
  all.forEach((pairs, r) => pairs.forEach(([h, a], k) => {
    const date = new Date(now + (r - 9) * 3.5 * day); date.setUTCHours(15 + (k % 3) * 2 + (code === "FL1" ? 1 : 0), 0, 0, 0);
    if (r === 9 && k === 0) date.setTime(now - 50 * 60000); // un match en cours
    matches.push({ id: ++mid, code, matchday: r + 1, home: h, away: a, utcDate: date.toISOString() });
  }));
}

function strength(id) { return 0.6 + ((id * 37) % 10) / 10; }
const poisson = (l) => { let k = 0, p = Math.exp(-l), s = p; const u = rnd(); while (u > s && k < 9) { k++; p *= l / k; s += p; } return k; };
for (const m of matches) {
  const t = new Date(m.utcDate).getTime();
  if (t + 2 * 3600000 < now) m.status = "FINISHED";
  else if (t < now) { m.status = "IN_PLAY"; m.minute = Math.round((now - t) / 60000); }
  else m.status = "TIMED";
  if (m.status !== "TIMED") {
    const f = m.status === "IN_PLAY" ? 0.55 : 1;
    m.gh = poisson(1.45 * strength(m.home) / strength(m.away) * f); m.ga = poisson(1.1 * strength(m.away) / strength(m.home) * f);
    const H = teams.get(m.home), A = teams.get(m.away);
    const scorer = (T) => { const att = T.squad.filter((p) => /Forward|Winger|Attacking/.test(p.position)); return att[Math.floor(rnd() * att.length)]; };
    m.goals = [];
    for (let i = 0; i < m.gh; i++) { const s = scorer(H); m.goals.push({ minute: 5 + Math.floor(rnd() * 85), type: "REGULAR", team: { id: H.id, name: H.name }, scorer: { id: s.id, name: s.name }, assist: rnd() > 0.4 ? { id: H.squad[8].id, name: H.squad[8].name } : null }); }
    for (let i = 0; i < m.ga; i++) { const s = scorer(A); m.goals.push({ minute: 5 + Math.floor(rnd() * 85), type: "REGULAR", team: { id: A.id, name: A.name }, scorer: { id: s.id, name: s.name }, assist: null }); }
    m.goals.sort((a, b) => a.minute - b.minute);
    m.bookings = [{ minute: 30 + Math.floor(rnd() * 50), team: { id: H.id, name: H.name }, player: { id: H.squad[3].id, name: H.squad[3].name }, card: "YELLOW" }];
  }
}

const teamRef = (id) => { const t = teams.get(id); return { id, name: t.name, shortName: t.shortName, tla: t.tla, crest: t.crest }; };
function lineupSide(id) {
  const t = teams.get(id); const s = t.squad;
  const xi = [s[0], s[7], s[2], s[3], s[6], s[8], s[10], s[11], s[14], s[17], s[15]];
  return { ...teamRef(id), coach: { name: t.coach.name }, formation: "4-3-3", lineup: xi.map((p) => ({ id: p.id, name: p.name, position: p.position, shirtNumber: p.shirtNumber })), bench: s.filter((p) => !xi.includes(p)).slice(0, 7).map((p) => ({ id: p.id, name: p.name, position: p.position, shirtNumber: p.shirtNumber })) };
}
function ser(m, detail = false) {
  const C = comps[m.code];
  const done = m.status !== "TIMED";
  const o = {
    id: m.id, utcDate: m.utcDate, status: m.status, minute: m.minute ?? null, matchday: m.matchday, stage: "REGULAR_SEASON",
    competition: { id: C.id, code: m.code, name: C.name, emblem: null }, area: C.area,
    homeTeam: detail && (done || new Date(m.utcDate).getTime() - now < 3600000) ? lineupSide(m.home) : teamRef(m.home),
    awayTeam: detail && (done || new Date(m.utcDate).getTime() - now < 3600000) ? lineupSide(m.away) : teamRef(m.away),
    score: { winner: null, duration: "REGULAR", fullTime: { home: done ? m.gh : null, away: done ? m.ga : null }, halfTime: { home: done ? Math.min(m.gh, 1) : null, away: done ? Math.min(m.ga, 1) : null } },
    referees: [{ id: 1, name: "Arbitre Fictif", type: "REFEREE", nationality: "France" }],
  };
  if (detail) { o.venue = teams.get(m.home).venue; o.goals = m.goals ?? []; o.bookings = m.bookings ?? []; o.substitutions = []; }
  return o;
}
function table(code, kind) {
  const rows = new Map(comps[code].teams.map((t) => [t.id, { team: teamRef(t.id), playedGames: 0, won: 0, draw: 0, lost: 0, points: 0, goalsFor: 0, goalsAgainst: 0, res: [] }]));
  for (const m of matches.filter((x) => x.code === code && x.status === "FINISHED")) {
    for (const [id, gf, ga, side] of [[m.home, m.gh, m.ga, "HOME"], [m.away, m.ga, m.gh, "AWAY"]]) {
      if (kind !== "TOTAL" && kind !== side) continue;
      const r = rows.get(id); r.playedGames++; r.goalsFor += gf; r.goalsAgainst += ga;
      const res = gf > ga ? "W" : gf === ga ? "D" : "L"; r.res.unshift(res);
      if (res === "W") { r.won++; r.points += 3; } else if (res === "D") { r.draw++; r.points++; } else r.lost++;
    }
  }
  return [...rows.values()].map((r) => ({ ...r, goalDifference: r.goalsFor - r.goalsAgainst, form: r.res.slice(0, 5).join(","), res: undefined }))
    .sort((a, b) => b.points - a.points || b.goalDifference - a.goalDifference || b.goalsFor - a.goalsFor).map((r, i) => ({ position: i + 1, ...r }));
}
function scorers(code) {
  const c = new Map();
  for (const m of matches.filter((x) => x.code === code && x.status === "FINISHED")) for (const g of m.goals) {
    const e = c.get(g.scorer.id) ?? { player: persons.get(g.scorer.id), team: teamRef(g.team.id), goals: 0, assists: 0, playedMatches: m.matchday, penalties: 0 }; e.goals++; c.set(g.scorer.id, e);
  }
  return [...c.values()].sort((a, b) => b.goals - a.goals).map((s) => ({ ...s, player: { id: s.player.id, name: s.player.name, nationality: s.player.nationality, section: s.player.position } }));
}
const crestSvg = (t) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 56"><path d="M24 2 4 9v16c0 13 8.6 23.3 20 28 11.4-4.7 20-15 20-28V9L24 2Z" fill="${t.color}" stroke="#fff" stroke-width="2"/><text x="24" y="33" text-anchor="middle" font-family="Arial" font-weight="700" font-size="13" fill="#fff">${t.tla}</text></svg>`;

http.createServer((req, res) => {
  const u = new URL(req.url, BASE), p = u.pathname.replace(/^\/v4/, "");
  const send = (o, s = 200) => { res.writeHead(s, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
  let m;
  if ((m = p.match(/^\/crest\/(\d+)\.svg$/))) { const t = teams.get(+m[1]); res.writeHead(t ? 200 : 404, { "content-type": "image/svg+xml" }); return res.end(t ? crestSvg(t) : ""); }
  if (p === "/matches") { const f = u.searchParams.get("dateFrom"), t = u.searchParams.get("dateTo"); return send({ matches: matches.filter((x) => x.utcDate.slice(0, 10) >= f && x.utcDate.slice(0, 10) <= t).map((x) => ser(x)) }); }
  if ((m = p.match(/^\/matches\/(\d+)$/))) { const x = matches.find((y) => y.id === +m[1]); return x ? send(ser(x, true)) : send({ message: "Not found" }, 404); }
  if ((m = p.match(/^\/matches\/(\d+)\/head2head$/))) { const x = matches.find((y) => y.id === +m[1]); return send({ matches: matches.filter((y) => y.status === "FINISHED" && [y.home, y.away].sort().join() === [x.home, x.away].sort().join()).map((y) => ser(y)) }); }
  if ((m = p.match(/^\/competitions\/(\w+)\/(standings|scorers|matches|teams)$/))) {
    const C = comps[m[1]]; if (!C) return send({ message: "Not found" }, 404);
    const head = { competition: { id: C.id, code: C.code, name: C.name, emblem: null }, area: C.area, season: { startDate: "2026-08-15", endDate: "2027-05-23" } };
    if (m[2] === "standings") return send({ ...head, standings: ["TOTAL", "HOME", "AWAY"].map((k) => ({ stage: "REGULAR_SEASON", type: k, group: null, table: table(C.code, k) })) });
    if (m[2] === "scorers") return send({ ...head, scorers: scorers(C.code) });
    if (m[2] === "matches") return send({ ...head, matches: matches.filter((x) => x.code === C.code).map((x) => ser(x)) });
    return send({ ...head, teams: C.teams });
  }
  if ((m = p.match(/^\/teams\/(\d+)$/))) { const t = teams.get(+m[1]); return t ? send(t) : send({ message: "Not found" }, 404); }
  if ((m = p.match(/^\/teams\/(\d+)\/matches$/))) return send({ matches: matches.filter((x) => x.home === +m[1] || x.away === +m[1]).map((x) => ser(x)) });
  if ((m = p.match(/^\/persons\/(\d+)$/))) { const x = persons.get(+m[1]); return x ? send(x) : send({ message: "Not found" }, 404); }
  if ((m = p.match(/^\/persons\/(\d+)\/matches$/))) {
    const x = persons.get(+m[1]); if (!x) return send({ message: "Not found" }, 404);
    const ms = matches.filter((y) => y.status === "FINISHED" && (y.home === x.currentTeam.id || y.away === x.currentTeam.id));
    const goals = ms.flatMap((y) => y.goals).filter((g) => g.scorer.id === x.id).length;
    return send({ aggregations: { matchesOnPitch: ms.length, startingXI: ms.length - 1, minutesPlayed: ms.length * 84, goals, ownGoals: 0, assists: Math.floor(goals / 2), yellowCards: 1, redCards: 0 }, matches: ms.slice(-10).map((y) => ser(y)) });
  }
  send({ message: "Not found" }, 404);
}).listen(PORT, () => console.log(`Serveur FICTIF ThinkSide sur ${BASE}/v4`));
