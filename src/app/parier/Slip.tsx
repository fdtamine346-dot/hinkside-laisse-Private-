"use client";
import { useState, useEffect } from "react";
import { Crest } from "@/components/media";
import s from "./clubs.module.css";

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
};
type Book = {
  key: string;
  link?: string;
  last_update: string;
  markets: {
    key: string;
    link?: string;
    last_update?: string;
    outcomes: { name: string; price: number; point?: number; link?: string }[];
  }[];
};
type EventOdds = {
  home_team: string;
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
];
const label = (date: string) =>
  new Date(date).toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Paris",
  });
const norm = (x: string) =>
  x
    .normalize("NFD")
    .toLowerCase()
    .replace(/\b(fc|afc|ac|as|ssc|ss|cf|sc|rc|us|cd)\b/g, "")
    .replace(/[^a-z0-9]/g, "");
const fmt = (n: number) => n.toFixed(2).replace(".", ",");
function quotes(g: Game, m: number, v: string, data: EventOdds[], now: number) {
  if (m !== 0 && m !== 3) return [];
  const events = data.filter(
    (e) =>
      Math.abs(Date.parse(e.commence_time) - Date.parse(g.date)) < 60000 &&
      [g.home, g.names[0]].some((x) => x && norm(x) === norm(e.home_team)) &&
      [g.away, g.names[1]].some((x) => x && norm(x) === norm(e.away_team)),
  );
  if (events.length !== 1) return [];
  const e = events[0];
  const outcome =
    m === 0
      ? v === g.home
        ? e.home_team
        : v === g.away
          ? e.away_team
          : "Draw"
      : v.startsWith("Plus")
        ? "Over"
        : "Under";
  return e.bookmakers
    .flatMap((b) => {
      const book = books[b.key];
      const market = b.markets.find(
        (a) => a.key === (m === 0 ? "h2h" : "totals"),
      );
      const o = market?.outcomes.find(
        (a) => a.name === outcome && (m === 0 || a.point === 2.5),
      );
      const updated = market?.last_update || b.last_update;
      if (
        !book ||
        !o ||
        !(o.price > 1) ||
        !(Date.parse(updated) > now - 1800000)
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
  games,
  connected,
}: {
  games: Game[];
  connected: boolean;
}) {
  const [now, setNow] = useState(0),
    [focus, setFocus] = useState(0),
    [market, setMarket] = useState(0);
  const [search, setSearch] = useState(""),
    [adult, setAdult] = useState(false),
    [copy, setCopy] = useState("");
  const [choices, setChoices] = useState<Record<string, string>>({});
  const [players, setPlayers] = useState<Record<number, string[]>>({});
  const [odds, setOdds] = useState<Record<string, EventOdds[]>>({});
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(t);
  }, []);
  const upcoming = games.filter((g) => Date.parse(g.date) > now);
  const list = upcoming.filter((g) =>
    [g.home, g.away, g.league]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase().trim()),
  );
  const current = list.find((g) => g.id === focus) || list[0];
  const index = list.indexOf(current);
  const id = current?.id;
  const codes = connected
    ? [...new Set(list.map((g) => g.code))].join(",")
    : "";
  useEffect(() => {
    if (!codes) return;
    const controller = new AbortController();
    function refresh() {
      for (const code of codes.split(","))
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
    }
    refresh();
    const timer = setInterval(refresh, 300000);
    return () => {
      clearInterval(timer);
      controller.abort();
    };
  }, [codes]);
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
  const selected = upcoming.flatMap((g) =>
    tabs.flatMap((tab, m) => {
      const v = choices[g.id + "-" + m];
      return v
        ? [{ g, m, tab, v, best: quotes(g, m, v, odds[g.code] || [], now)[0] }]
        : [];
    }),
  );
  const summary = selected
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
          <p>Pronostics · 90 minutes · Heure de Paris</p>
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
            <div>
              <Crest src={current.logos[0]} name={current.home} size={126} /> VS{" "}
              <Crest src={current.logos[1]} name={current.away} size={126} />
            </div>
            <h2>
              {current.home} – {current.away}
            </h2>
          </div>
        )}
      </div>
      <nav>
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
            {!connected
              ? "Cotes indisponibles · Pronostics libres"
              : playerMarket || market === 4
                ? "Pronostics libres · Cotes indisponibles pour ce marché"
                : "Meilleure cote parmi les offres reçues · The Odds API · Prix à vérifier chez l’opérateur"}
          </p>
          {!list.length && <p>Aucun match à venir pour cette recherche.</p>}
          {list.map((g) => {
            const opts =
              market === 0
                ? [g.home, "Nul", g.away]
                : market === 3
                  ? ["Plus de 2,5", "Moins de 2,5"]
                  : market === 4
                    ? ["Oui", "Non"]
                    : players[g.id] || [];
            const rows = opts.map((v) => ({
              v,
              offers: quotes(g, market, v, odds[g.code] || [], now),
            }));
            return (
              <article key={g.id}>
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
                          {offers.length > 0 && (
                            <>
                              <b>{fmt(offers[0].price)}</b>
                              <small>{offers[0].name}</small>
                            </>
                          )}
                        </button>
                      ))}
                    </section>
                    {rows.some((r) => r.offers.length > 0) && (
                      <details>
                        <summary>Comparer les cotes</summary>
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
          <p>Paris simples · Aucun paiement sur ThinkSide</p>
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
                  {Object.values(books).map(([name, , url]) => (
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
