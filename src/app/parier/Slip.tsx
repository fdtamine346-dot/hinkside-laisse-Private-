"use client";
import { cookie } from "@/components/Preferences";
import { zone } from "@/lib/locale";
import { useState, useEffect } from "react";
import { AFFICHE_MIN, orderGames } from "./affiches";
import { marketKeys } from "./markets";
import { Crest } from "@/components/media";
import s from "./clubs.module.css";
import { ArenaDuel, ArenaLineups } from "./ArenaLineups";

type Game = {
  id: number;
  date: string;
  home: string;
  away: string;
  league: string;
  code: string;
  names: string[];
  ids: number[];
  logos: (string | undefined)[];
  fame: number;
};
type Book = {
  key: string;
  link?: string;
  last_update: string;
  markets: {
    key: string;
    link?: string;
    last_update?: string;
    outcomes: {
      description?: string;
      name: string;
      price: number;
      point?: number;
      link?: string;
    }[];
  }[];
};
type EventOdds = {
  home_team: string;
  id: string;
  away_team: string;
  commence_time: string;
  bookmakers: Book[];
};
const books: Record<string, [string, string, string]> = {
  betclic_fr: ["Betclic", "betclic.fr", "https://www.betclic.fr/football-s1"],
  winamax_fr: [
    "Winamax",
    "winamax.fr",
    "https://www.winamax.fr/paris-sportifs/sports/1",
  ],
  unibet_fr: ["Unibet", "unibet.fr", "https://www.unibet.fr/sport/football"],
};
const tabs = [
  "Résultat",
  "Buteurs",
  "Passeurs",
  "Total de buts",
  "Les deux marquent",
  "But avant la pause",
  "Résultat à la pause",
  "Double chance",
  "Premier but",
  "Score exact",
  "Corners",
  "Cartons",
];
const formatKickoff = (date: string) =>
  new Date(date).toLocaleString(document.documentElement.lang, {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: zone(cookie("ts-zone")),
  });
const norm = (x: string) =>
  x
    .normalize("NFD")
    .toLowerCase()
    .replace(/\b(fc|afc|ac|as|ssc|ss|cf|sc|rc|us|cd)\b/g, "")
    .replace(/[^a-z0-9]/g, "");
const fmt = (n: number) => n.toFixed(2).replace(".", ",");
function matchEvent(g: Game, data: EventOdds[]) {
  const events = data.filter(
    (e) =>
      Math.abs(Date.parse(e.commence_time) - Date.parse(g.date)) < 60000 &&
      [g.home, g.names[0]].some((x) => x && norm(x) === norm(e.home_team)) &&
      [g.away, g.names[1]].some((x) => x && norm(x) === norm(e.away_team)),
  );
  return events.length === 1 ? events[0] : undefined;
}
function quotes(
  g: Game,
  m: number,
  v: string,
  e: EventOdds | undefined,
  now: number,
  operator: string,
) {
  if (!e) return [];
  const key = marketKeys[m];
  const team = v === g.home ? e.home_team : v === g.away ? e.away_team : "Draw";
  return e.bookmakers
    .filter((b) => b.key === operator)
    .flatMap((b) => {
      const book = books[b.key];
      const market = b.markets.find((a) => a.key === key);
      const o = market?.outcomes.find((a) => {
        if (m === 0 || m === 6) return a.name === team;
        if (m === 4) return a.name === (v === "Oui" ? "Yes" : "No");
        if (m === 5)
          return a.description === team && a.point === 0.5 && a.name === "Over";
        if (m === 1 || m === 2)
          return (
            a.description === v.split(" · ")[0] &&
            (m === 1 ? a.name === "Yes" : a.name === "Over" && a.point === 0.5)
          );
        if (m === 7)
          return (
            a.name ===
            (
              {
                "1 ou N": "Home or Draw",
                "1 ou 2": "Home or Away",
                "N ou 2": "Draw or Away",
              } as Record<string, string>
            )[v]
          );
        if (m === 9) return a.name.replace(/\s/g, "").replace(":", "-") === v;
        if (m === 3 || m === 10 || m === 11)
          return (
            a.name === (v.startsWith("Plus") ? "Over" : "Under") &&
            a.point === Number(v.split(" ")[1].replace(",", "."))
          );
        return false;
      });

      const updated = market?.last_update || b.last_update;
      if (
        !book ||
        !o ||
        !(o.price > 1) ||
        !(Date.parse(updated) > (now || Date.now()) - 6 * 60 * 60 * 1000)
      )
        return [];
      const link = [o.link, market?.link, b.link].find((url) => {
        if (!url) return false;
        try {
          const u = new URL(url);
          return (
            u.protocol === "https:" &&
            (u.hostname === book[1] || u.hostname.endsWith("." + book[1]))
          );
        } catch {
          return false;
        }
      });
      return [
        {
          name: book[0],
          price: o.price,
          url: link || book[2],
          updated,
          direct: !!link,
        },
      ];
    })
    .sort((a, b) => b.price - a.price);
}
export function Slip({
  initialClub = "", initialPlayer = "",
  games,
  connected,
}: {
  initialClub?: string; initialPlayer?: string;
  games: Game[];
  connected: boolean;
}) {
  const [mounted,setMounted]=useState(false);
  useEffect(()=>setMounted(true),[]);
  const label=(date:string)=>mounted?formatKickoff(date):"…";
  const [operator, setOperator] = useState("winamax_fr");
  const [extra, setExtra] = useState<Record<string, EventOdds>>({});
  const [now, setNow] = useState(0),
    [focus, setFocus] = useState(0),
    [market, setMarket] = useState(initialPlayer ? 1 : 0);
  const [search, setSearch] = useState(initialClub),
    [adult, setAdult] = useState(false),
    [copy, setCopy] = useState("");
  const [choices, setChoices] = useState<Record<string, string>>({});
  const [players, setPlayers] = useState<Record<number, string[]>>({});
  const [odds, setOdds] = useState<Record<string, EventOdds[]>>({});
  useEffect(() => {
    setNow(Date.now()); // tout de suite, sinon les matchs déjà commencés restent affichés 15 s
    const t = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(t);
  }, []);
  const upcoming = games.filter((g) => Date.parse(g.date) > now);
  // Plus grosse cote 1N2 chez l'opérateur choisi (null si les cotes ne sont pas encore chargées).
  function topOdds(g: Game) {
    const e = matchEvent(g, odds[g.code] || []);
    if (!e) return null;
    const best = [g.home, "Nul", g.away]
      .map((v) => quotes(g, 0, v, e, now, operator)[0]?.price ?? 0)
      .reduce((a, b) => Math.max(a, b), 0);
    return best > 1 ? best : null;
  }
  const list = orderGames(
    upcoming.filter((g) =>
      [g.home, g.away, g.league]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase().trim()),
    ),
    topOdds,
  );
  // Charge les cotes de chaque compétition affichée, une à une (cache partagé de 6 h et quota protégé côté serveur).
  const codes = connected ? Array.from(new Set(upcoming.map((g) => g.code))).join(",") : "";
  useEffect(() => {
    if (!codes) return;
    const controller = new AbortController();
    const timers = codes.split(",").map((c, i) =>
      setTimeout(() => {
        fetch("/parier/odds?code=" + encodeURIComponent(c), { signal: controller.signal })
          .then((r) => r.json())
          .then((data) =>
            setOdds((old) => (old[c]?.length ? old : { ...old, [c]: Array.isArray(data) ? data : [] })),
          )
          .catch(() => {});
      }, 900 + i * 700),
    );
    return () => {
      timers.forEach(clearTimeout);
      controller.abort();
    };
  }, [codes]);
  const current = list.find((g) => g.id === focus) || list[0];
  const index = list.indexOf(current);
  const id = current?.id;
  const code = connected ? current?.code : undefined;
  useEffect(() => {
    if (!code) return;
    const controller = new AbortController();
    const delay = setTimeout(() => {
      fetch("/parier/odds?code=" + encodeURIComponent(code), {
        signal: controller.signal,
      })
        .then((r) => r.json())
        .then((data) =>
          setOdds((old) => ({
            ...old,
            [code]: Array.isArray(data) ? data : [],
          })),
        )
        .catch(() => {});
    }, 450);
    return () => {
      clearTimeout(delay);
      controller.abort();
    };
  }, [code]);
  const playerMarket = market === 1 || market === 2;
  useEffect(() => {
    if (!playerMarket || !id || players[id]) return;
    const controller = new AbortController();
    fetch("/parier/players?match=" + id, { signal: controller.signal })
      .then((r) => r.json())
      .then((data) => setPlayers((old) => ({ ...old, [id]: data })))
      .catch(() => {
        if (!controller.signal.aborted)
          setPlayers((old) => ({ ...old, [id]: [] }));
      });
    return () => controller.abort();
  }, [playerMarket, id, players]);
  function pick(g: Game, m: number, v: string) {
    setFocus(g.id);
    setCopy("");
    const key = g.id + "-" + m;
    setChoices((prev) => ({ ...prev, [key]: prev[key] === v ? "" : v }));
  }
  const event = current && matchEvent(current, odds[current.code] || []);
  const requestKey =
    event?.id && marketKeys[market] && market !== 0 && market !== 3
      ? event.id + "-" + market
      : "";
  const league = current?.code;
  useEffect(() => {
    if (!requestKey || !league) return;
    const controller = new AbortController();
    const refresh = () =>
      fetch(
        "/parier/odds?code=" +
          encodeURIComponent(league) +
          "&event=" +
          requestKey,
        { signal: controller.signal },
      )
        .then((r) => r.json())
        .then((data) => {
          if (
            data.id &&
            data.id === requestKey.split("-")[0] &&
            Array.isArray(data.bookmakers)
          )
            setExtra((old) => ({ ...old, [requestKey]: data }));
        })
        .catch(() => {});
    const delay = setTimeout(refresh, 600);
    return () => {
      controller.abort();
      clearTimeout(delay);
    };
  }, [requestKey, league]);
  function prices(g: Game, m: number, v: string) {
    const base = matchEvent(g, odds[g.code] || []);
    return quotes(
      g,
      m,
      v,
      m === 0 || m === 3 ? base : base && extra[base.id + "-" + m],
      now,
      operator,
    );
  }
  const selected = upcoming.flatMap((g) =>
    tabs.flatMap((tab, m) => {
      const v = choices[g.id + "-" + m];
      return v ? [{ g, m, tab, v, best: prices(g, m, v)[0] }] : [];
    }),
  );
  const different =
    new Set(selected.map((x) => x.g.id)).size === selected.length;
  const total =
    different && selected.every((x) => x.best)
      ? selected.reduce((n, x) => n * x.best.price, 1)
      : null;
  const summary =
    books[operator][0] +
    "\n" +
    selected
      .map(
        ({ g, tab, v, best }) =>
          label(g.date) +
          " " +
          g.home +
          " – " +
          g.away +
          " · " +
          tab +
          " : " +
          v +
          (best ? " " + fmt(best.price) + " " + best.name : ""),
      )
      .join("\n");
  return (
    <div className={s.root}>
      <div className={s.arena}>
        <div>
          <strong>FOOTBALL　 /　 18+</strong>
          <h1>Parier</h1>
          <p>Pronostics · 90 minutes · Heure locale</p>
          {current && (
            <div className={s.pager}>
              <button
                aria-label="Match précédent"
                onClick={() =>
                  setFocus(list[(index + list.length - 1) % list.length].id)
                }
              >
                ‹
              </button>{" "}
              {index + 1} / {list.length}{" "}
              <button
                aria-label="Match suivant"
                onClick={() => setFocus(list[(index + 1) % list.length].id)}
              >
                ›
              </button>
            </div>
          )}
        </div>
        {current && (
          <div className={s.duel} key={id}>
            <ArenaDuel matchId={current.id} home={current.home} away={current.away} crests={current.logos} />
            <h2>
              {current.home} – {current.away}
            </h2>
          </div>
        )}
      </div>
      {current && (
        <ArenaLineups key={current.id} matchId={current.id}
          nextIds={[list[(index + 1) % list.length]?.id, list[(index + list.length - 1) % list.length]?.id].filter((x): x is number => typeof x === "number")} />
      )}
      <nav aria-label="Opérateur">
        <strong>Choisis ton opérateur</strong>
        {Object.entries(books).map(([key, [name]]) => (
          <button
            key={key}
            aria-pressed={operator === key}
            onClick={() => {
              setOperator(key);
              setCopy("");
            }}
          >
            {name}
          </button>
        ))}
      </nav>
      <nav aria-label="Marché">
        {tabs.map((tab, m) => (
          <button
            key={tab}
            aria-pressed={market === m}
            onClick={() => setMarket(m)}
          >
            {tab}
          </button>
        ))}
      </nav>
      <div className={s.grid}>
        <div>
          <input
            className={s.search}
            type="search"
            aria-label="Rechercher un match"
            placeholder="Équipe ou compétition"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <a className={s.mobile} href="#ticket">
            Ma sélection ({selected.length}) ↓
          </a>
          <p>
            {books[operator][0]} ·{" "}
            {!connected
              ? "Cotes indisponibles · Pronostics libres"
              : "Cotes indicatives · Cache de 6 h · Vérifie le prix chez l’opérateur"}
          </p>
          {!list.length && <p>Aucun match à venir pour cette recherche.</p>}
          {list.map((g, i) => {
            const opts = [
              [g.home, "Nul", g.away],
              players[g.id] || [],
              players[g.id] || [],
              ["Plus de 2,5", "Moins de 2,5"],
              ["Oui", "Non"],
              [g.home, g.away],
              [g.home, "Nul", g.away],
              ["1 ou N", "1 ou 2", "N ou 2"],
              [g.home, g.away, "Aucun but"],
              Array.from(
                { length: 25 },
                (_, n) => Math.floor(n / 5) + "-" + (n % 5),
              ),
              ["Plus de 9,5", "Moins de 9,5"],
              ["Plus de 3,5", "Moins de 3,5"],
            ][market];

            const rows = opts.map((v) => ({
              v,
              offers: prices(g, market, v),
            }));
            if (playerMarket && initialPlayer) {
              const priority = (v: string) => Number(v.split(" · ")[0] === initialPlayer);
              rows.sort((a, b) => priority(b.v) - priority(a.v));
            }
            const head =
              i === 0 && g.fame >= AFFICHE_MIN
                ? "Les grandes affiches"
                : g.fame < AFFICHE_MIN && (i === 0 || list[i - 1].fame >= AFFICHE_MIN)
                  ? "Les plus grosses cotes"
                  : "";
            return (
              <article key={g.id}>
                {head && <strong className={s.head}>{head}</strong>}
                <small>
                  {g.league} · {label(g.date)}
                </small>
                <h2>
                  <button onClick={() => setFocus(g.id)}>
                    <Crest src={g.logos[0]} name={g.home} size={34} />
                    {g.home} <i>VS</i> {g.away}
                    <Crest src={g.logos[1]} name={g.away} size={34} />
                  </button>
                </h2>
                {playerMarket && !opts.length ? (
                  <button className={s.load} onClick={() => setFocus(g.id)}>
                    {players[g.id]
                      ? "Effectif indisponible"
                      : id === g.id
                        ? "Chargement…"
                        : "Afficher les joueurs"}
                  </button>
                ) : (
                  <>
                    {playerMarket && (
                      <p>
                        Effectif du club · Présence sur le terrain non confirmée
                      </p>
                    )}
                    <section className={playerMarket ? s.players : undefined}>
                      {rows.map(({ v, offers }) => (
                        <button
                          key={v}
                          aria-pressed={choices[g.id + "-" + market] === v}
                          onClick={() => pick(g, market, v)}
                        >
                          {v}
                          {!offers.length && connected && (
                            <small style={{ display: "block" }}>
                              Indisponible
                            </small>
                          )}{" "}
                          {offers.length > 0 && (
                            <>
                              <b>{fmt(offers[0].price)}</b>
                              <small>
                                {offers[0].name} · {label(offers[0].updated)}
                              </small>
                            </>
                          )}
                        </button>
                      ))}
                    </section>
                    {rows.some((r) => r.offers.length > 0) && (
                      <details>
                        <summary>Horodatage des cotes</summary>
                        {rows.map((r) => (
                          <div key={r.v}>
                            <strong>{r.v}</strong>
                            {r.offers.map((o) => (
                              <p key={o.name}>
                                {o.name} · {fmt(o.price)} · {label(o.updated)}
                              </p>
                            ))}
                          </div>
                        ))}
                      </details>
                    )}
                  </>
                )}
              </article>
            );
          })}
        </div>
        <aside id="ticket">
          <h2>Ma sélection · {selected.length}</h2>
          <p>{books[operator][0]} · Aucun paiement sur ThinkSide</p>
          {!selected.length ? (
            <p>Choisis un pronostic pour l’ajouter.</p>
          ) : (
            <>
              {selected.map(({ g, m, v, tab, best }) => (
                <div key={g.id + "-" + m} className={s.item}>
                  <button aria-label="Retirer" onClick={() => pick(g, m, v)}>
                    ×
                  </button>
                  <small>
                    {g.home} – {g.away} · {label(g.date)}
                  </small>
                  <div>
                    {tab} · {v}
                  </div>
                  {!best && <small>Cote indisponible</small>}{" "}
                  {best && (
                    <>
                      <b>
                        {fmt(best.price)} · {best.name}
                      </b>
                      {adult && (
                        <a
                          className={s.go}
                          href={best.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {best.direct ? "Voir sur " : "Football · "}
                          {best.name} ↗
                        </a>
                      )}
                    </>
                  )}
                </div>
              ))}
              <p>
                {!different ? (
                  "Plusieurs choix sur un match · Combiné à vérifier chez l’opérateur"
                ) : total !== null ? (
                  <b>
                    {selected.length === 1
                      ? "Cote simple"
                      : "Cote globale indicative"}{" "}
                    · {fmt(total)}
                  </b>
                ) : (
                  "Cote globale indisponible"
                )}
              </p>{" "}
              <button
                className={s.go}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(summary);
                    setCopy("Copié");
                  } catch {
                    setCopy("manual");
                  }
                }}
              >
                Copier ma sélection
              </button>
              {copy === "manual" ? (
                <textarea
                  readOnly
                  value={summary}
                  onFocus={(e) => e.target.select()}
                />
              ) : (
                copy
              )}
              <label>
                <input
                  type="checkbox"
                  checked={adult}
                  onChange={(e) => setAdult(e.target.checked)}
                />{" "}
                Je confirme avoir au moins 18 ans.
              </label>
              {adult && (
                <>
                  <p>Rubriques football · Choix à reporter sur place</p>
                  {[books[operator]].map(([name, , url]) => (
                    <a
                      key={name}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {name} ↗　
                    </a>
                  ))}
                </>
              )}
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
