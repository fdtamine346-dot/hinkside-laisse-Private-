"use client";
import { requestLogin } from "./Access";
import { useRef, useState } from "react";
import { ArrowUp, BrainCircuit, Loader2 } from "lucide-react";

type Msg = { role: "user" | "assistant"; content: string; sources?: string[]; error?: boolean };

/** ThinkAI intégré à une page : le contexte de la page est transmis au modèle. */
export function ThinkAIPanelClient({ context, suggestions, title = "Demander à ThinkAI", big }: { context?: string; suggestions: string[]; title?: string; big?: boolean }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  async function send(text: string) {
    const t = text.trim();
    if (!t || busy) return;
    const next: Msg[] = [...msgs, { role: "user", content: t }];
    setMsgs(next); setQ(""); setBusy(true);
    try {
      const r = await fetch("/api/thinkai", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ context, messages: next.filter((m) => !m.error).slice(-19).map(({ role, content }) => ({ role, content })) }),
      });
      const j = await r.json();
      if(j.login)requestLogin();
      setMsgs([...next, j.ok ? { role: "assistant", content: j.answer, sources: j.sources } : { role: "assistant", content: j.message, error: true }]);
    } catch {
      setMsgs([...next, { role: "assistant", content: "Connexion impossible avec ThinkAI.", error: true }]);
    } finally {
      setBusy(false);
      setTimeout(() => end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 50);
    }
  }

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center gap-2 bg-night px-5 py-3.5 text-white">
        <BrainCircuit size={18} className="text-brand" /><span className="font-display font-bold">{title}</span>
        <span className="ml-auto text-[11px] text-white/60">IA connectée aux données ThinkSide</span>
      </div>
      <div className={`grid gap-3 overflow-y-auto p-4 ${big ? "max-h-[60vh] min-h-[280px]" : "max-h-[420px]"}`}>
        {msgs.length === 0 && (
          <div className="flex flex-wrap gap-2">
            {suggestions.map((s) => (
              <button key={s} onClick={() => send(s)} className="rounded-full border border-line bg-surface-2 px-3 py-1.5 text-left text-[13px] hover:border-accent">{s}</button>
            ))}
          </div>
        )}
        {msgs.map((m, i) => (
          <div key={i} className={m.role === "user" ? "ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-night px-4 py-2.5 text-sm text-white" : `max-w-[95%] rounded-2xl rounded-bl-md px-4 py-3 text-sm ${m.error ? "bg-amber-50 text-amber-900 dark:bg-amber-950/30 dark:text-amber-200" : "bg-surface-2"}`}>
            <div className="whitespace-pre-wrap leading-relaxed">{m.content}</div>
            {m.sources && m.sources.length > 0 && (
              <details className="mt-2 text-[11px] text-muted"><summary className="cursor-pointer">Données consultées ({m.sources.length})</summary><ul className="mt-1 list-disc pl-4">{m.sources.map((s) => <li key={s}>{s}</li>)}</ul></details>
            )}
          </div>
        ))}
        {busy && <div className="flex items-center gap-2 text-sm text-muted"><Loader2 size={15} className="animate-spin" />ThinkAI consulte les données…</div>}
        <div ref={end} />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); send(q); }} className="flex items-center gap-2 border-t border-line p-3">
        <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={2000} placeholder="Pose ta question sur le football…" className="h-11 flex-1 rounded-full bg-surface-2 px-4 text-sm outline-none focus:ring-2 focus:ring-accent" />
        <button disabled={busy || !q.trim()} aria-label="Envoyer" className="grid h-11 w-11 place-items-center rounded-full bg-brand text-night disabled:opacity-40"><ArrowUp size={18} /></button>
      </form>
    </div>
  );
}
