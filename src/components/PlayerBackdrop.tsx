"use client";

import { useEffect, useState } from "react";
import { useMySide } from "./myside-store";
import styles from "./PlayerBackdrop.module.css";

const sources = {
  yamal: "Lamine_Yamal_Argentina_v_Spain_19_July_2026-319.jpg",
  mbappe: "Kylian_Mbappe_France_v_Senegal_16_June_2026-391_(cropped).jpg",
  barcola: "Bradley_Barcola_France_v_Spain_7.24.26-112_(cropped).jpg",
  raphinha: "Raphinha_Brazil_V_Morocco_13_June_2026-133_(cropped).jpg",
};

function localPhoto(name: string) {
  const key = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  if (/\b(yamal|mbappe)\b/.test(key)) return "fixed";
  if (/\bbarcola\b/.test(key)) return "/players/barcola.webp";
  if (/\braphinha\b|raphael dias belloli/.test(key)) return "/players/raphinha.webp";
}

function trusted(url: unknown) {
  return typeof url === "string" && /^https:\/\/media\.api-sports\.io\/football\/players\/\d+\.png$/.test(url) ? url : undefined;
}

export function PlayerBackdrop() {
  const { prefs, ready } = useMySide();
  const player = prefs.players[0];
  const id = player?.id;
  const known = player ? localPhoto(player.name) ?? trusted(player.photo) : "/players/raphinha.webp";
  const [remote, setRemote] = useState<{ id: number; url: string }>();
  const [failed, setFailed] = useState("");
  useEffect(() => {
    if (!ready || known || !id) return;
    const controller = new AbortController();
    fetch("/api/favorite-portrait?id=" + id, { signal: controller.signal })
      .then(r => r.ok ? r.json() : null)
      .then(value => {
        const url = trusted(value);
        if (url && !controller.signal.aborted) setRemote({ id, url });
      }).catch(() => {});
    return () => controller.abort();
  }, [id, known, ready]);

  const photo = known ?? (remote && remote.id === id ? remote.url : undefined);
  const third = photo === "fixed" ? null : photo && photo !== failed ? photo : "/players/raphinha.webp";
  return (
    <div className={styles.wrap}>
      <div className={styles.shade} />
      <div aria-hidden="true" className={styles.field} data-duo={!third}>
        <span className={styles.yamal} />
        <span className={styles.mbappe} />
        {third && <span className={styles.star} style={{ backgroundImage: "url(" + third + ")" }}>
          {/* Detect unavailable provider portraits without leaving an empty slot. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img hidden alt="" src={third} onError={() => setFailed(third)} />
        </span>}
      </div>
      <details className={styles.credit}>
        <summary>Crédits photos</summary>
        Bryan Berlin · Wikimedia Commons · {Object.entries(sources).map(([name, file]) =>
          <a key={name} href={"https://commons.wikimedia.org/wiki/File:" + file}>{name} </a>
        )} · Recadrage, compression et couleurs sous <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.
        Autres portraits selon disponibilité via API-Football.
      </details>
    </div>
  );
}
