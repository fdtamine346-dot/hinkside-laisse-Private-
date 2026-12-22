"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X, Clock } from "lucide-react";
import { Crest, Portrait } from "./media";
import { posFr } from "@/lib/text";

export type SearchResult = {
  kind: "player" | "team" | "competition";
  league?:string; id: number | string; name: string; sub: string; crest?: string; teamId?: number; position?: string; nationality?: string;
};

const HIST = "thinkside.search.history";
const hrefOf = (r: SearchResult) => (r.kind === "player" ? `/player/${r.id}` : r.kind === "team" ? `/club/${r.id}` : `/competition/${r.id}`);

export function SearchBox({ kinds, onSelect, placeholder = "Joueur, club, compétition…", autoFocus, compact }: {
  kinds?: SearchResult["kind"][]; onSelect?: (r: SearchResult) => void; placeholder?: string; autoFocus?: boolean; compact?: boolean;
}) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [res, setRes] = useState<SearchResult[]>([]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [active, setActive] = useState(0);
  const [history, setHistory] = useState<SearchResult[]>([]);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => { try { setHistory(JSON.parse(localStorage.getItem(HIST) || "[]")); } catch {} }, []);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  useEffect(() => {
    if (q.trim().length < 2) { setRes([]); setNote(null); return; }
    const ctl = new AbortController();
    const t = setTimeout(async () => {
      setBusy(true);
      try {
        const r = await fetch(`/api/search?q=${encodeURIComponent(q)}${kinds ? `&kinds=${kinds.join(",")}` : ""}`, { signal: ctl.signal });
        const j = await r.json();
        setRes(j.results ?? []); setNote(j.note ?? null); setActive(0);
      } catch { /* requête annulée */ } finally { setBusy(false); }
    }, 105);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [q, kinds]);

  function choose(r: SearchResult) {
    const h = [r, ...history.filter((x) => !(x.kind === r.kind && x.id === r.id))].slice(0, 6);
    setHistory(h); try { localStorage.setItem(HIST, JSON.stringify(h)); } catch {}
    setOpen(false); setQ("");
    if (onSelect) onSelect(r); else router.push(hrefOf(r));
  }

  const list = q.trim().length >= 2 ? res : history.filter((h) => !kinds || kinds.includes(h.kind));
  return (
    <div ref={box} className="relative w-full">
      <div className={`flex items-center gap-2 rounded-full border border-line bg-surface-2 px-3.5 ${compact ? "h-10" : "h-12"} focus-within:border-accent focus-within:bg-surface`}>
        <Search size={17} className="text-muted" />
        <input value={q} autoFocus={autoFocus} placeholder={placeholder} aria-label="Rechercher"
          onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, list.length - 1)); }
            if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
            if (e.key === "Enter" && list[active]) choose(list[active]);
            if (e.key === "Escape") setOpen(false);
          }}
          className="w-full bg-transparent text-sm outline-none placeholder:text-muted" />
        {q && <button onClick={() => setQ("")} aria-label="Effacer"><X size={16} className="text-muted" /></button>}
      </div>
      {open && (list.length > 0 || note || busy) && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-line bg-surface shadow-xl">
          {q.trim().length < 2 && list.length > 0 && <div className="px-4 pt-3 text-[11px] font-semibold uppercase tracking-wider text-muted">Recherches récentes</div>}
          <ul className="max-h-[60vh] overflow-y-auto py-1">
            {list.map((r, i) => (
              <li key={`${r.kind}-${r.id}`}>
                <button onMouseEnter={() => setActive(i)} onClick={() => choose(r)}
                  className={`flex w-full items-center gap-3 px-4 py-2.5 text-left ${i === active ? "bg-surface-2" : ""}`}>
                  {q.trim().length < 2 && <Clock size={13} className="text-muted" />}
                  {r.kind === "player" ? <Portrait name={r.name} size={36} /> : <Crest src={r.crest} name={r.name} size={30} />}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{r.name}</span>
                    <span className="flex items-center gap-1.5 truncate text-xs text-muted">
                      {r.kind === "player" && r.crest && <Crest src={r.crest} name={r.sub} size={14} />}
                      {r.sub}{r.position ? ` · ${posFr(r.position)}` : ""}{r.nationality ? ` · ${r.nationality}` : ""}
                    </span>
                  </span>
                  <span className="chip">{r.kind === "player" ? "Joueur" : r.kind === "team" ? "Club" : "Compétition"}</span>
                </button>
              </li>
            ))}
          </ul>
          {busy && <div className="px-4 pb-3 text-xs text-muted">Recherche…</div>}
          {!busy && q.trim().length >= 2 && !res.length && <div className="px-4 py-3 text-sm text-muted">Aucun résultat pour « {q} ».</div>}
          {note && <div className="border-t border-line px-4 py-2 text-[11px] text-muted">{note}</div>}
        </div>
      )}
    </div>
  );
}
