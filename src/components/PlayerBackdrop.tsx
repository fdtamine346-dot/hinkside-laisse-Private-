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
  if (typeof url !== "string") return undefined;
  if (/^https:\/\/media\.api-sports\.io\/football\/players\/\d+\.png$/.test(url)) return url;
  // Portraits sous licence libre (Wikimedia Commons), trouvés par /api/photo.
  if (/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\//.test(url)) return url;
  return undefined;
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
    const club = player?.teamName ?? "";
    fetch("/api/favorite-portrait?id=" + id, { signal: controller.signal })
      .then(r => r.ok ? r.json() : null)
      .then(async value => {
        let url = trusted(value);
        // Sinon : photo libre de droits du joueur choisi (vérifiée avec son club actuel).
        if (!url && player && club) {
          const r = await fetch("/api/photo?name=" + encodeURIComponent(player.name) + "&club=" + encodeURIComponent(club), { signal: controller.signal });
          url = trusted((await r.json())?.photo?.url);
        }
        if (url && !controller.signal.aborted) setRemote({ id, url });
      }).catch(() => {});
    return () => controller.abort();
  }, [id, known, ready, player]);

  const photo = known ?? (remote && remote.id === id ? remote.url : undefined);
  // Pas de photo trouvée pour le joueur choisi : on garde le duo plutôt que montrer un autre joueur.
  const third = photo === "fixed" ? null : photo && photo !== failed ? photo : player ? null : "/players/raphinha.webp";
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
        Autres portraits : Wikimedia Commons (licences libres) ou API-Football selon disponibilité.
      </details>
    </div>
  );
}
