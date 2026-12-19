"use client";
import { useEffect, useRef, useState } from "react";
import { initials } from "@/lib/text";

// Les anciens emblèmes de ces compétitions sont remplacés par les versions locales.
function crestUrl(src: string) {
  const code = /^https:\/\/crests\.football-data\.org\/(CL|PL|FL1|PD|SA|BL1|PPL|DED|ELC|BSA)\.(?:png|svg)(?:\?.*)?$/.exec(src)?.[1];
  return code ? "/competitions/" + code + ".png" : src;
}

/** Écusson officiel fourni par la source. Repli neutre uniquement si l'image est absente ou cassée. */
export function Crest({ src, name, size = 28, className = "" }: { src?: string; name: string; size?: number; className?: string }) {
  const [failed, setFailed] = useState<string>();
  const broken = !!src && failed === src;
  const setBroken = () => setFailed(src);
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => { const i = ref.current; if (i && i.complete && i.naturalWidth === 0) setFailed(src); }, [src]);
  if (!src || broken) {
    return (
      <span title={`${name} — écusson indisponible`} style={{ width: size, height: size }}
        className={`inline-flex shrink-0 items-center justify-center ${className}`}>
        <svg viewBox="0 0 24 28" width={size * 0.86} height={size}>
          <path d="M12 1 2 5v8c0 6.5 4.3 11.6 10 14 5.7-2.4 10-7.5 10-14V5L12 1Z" fill="var(--surface-2)" stroke="var(--line)" />
          <text x="12" y="17" textAnchor="middle" fontSize="7" fontWeight="700" fill="var(--muted)">{initials(name).slice(0, 2)}</text>
        </svg>
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img key={src} ref={ref} src={crestUrl(src)} alt={name} width={size} height={size} loading="lazy" onError={setBroken}
      className={`shrink-0 object-contain ${className}`} style={{ width: size, height: size }} />
  );
}

/**
 * Portrait de joueur. N'affiche QUE la photo associée à l'identifiant du joueur par la source.
 * Sinon : silhouette neutre (jamais la photo d'un autre joueur).
 */
export function Portrait({ src, name, size = 56, ring = false, className = "" }: { src?: string; name: string; size?: number; ring?: boolean; className?: string }) {
  const [failed, setFailed] = useState<string>();
  const broken = !!src && failed === src;
  const setBroken = () => setFailed(src);
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => { const i = ref.current; if (i && i.complete && i.naturalWidth === 0) setFailed(src); }, [src]);
  const show = src && !broken;
  return (
    <span className={`relative inline-flex shrink-0 items-end justify-center overflow-hidden rounded-full bg-gradient-to-b from-surface-2 to-line ${ring ? "ring-2 ring-accent ring-offset-2 ring-offset-surface" : ""} ${className}`}
      style={{ width: size, height: size }} title={name}>
      {show ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={src} ref={ref} src={src} alt={name} loading="lazy" onError={setBroken} className="h-full w-full object-cover object-top" />
      ) : (
        <svg viewBox="0 0 40 40" className="h-[88%] w-[88%]" aria-label={`${name} — portrait non disponible`}>
          <circle cx="20" cy="14" r="7.5" fill="var(--muted)" opacity=".35" />
          <path d="M5 40c1.5-9 7.5-14 15-14s13.5 5 15 14Z" fill="var(--muted)" opacity=".35" />
        </svg>
      )}
    </span>
  );
}
