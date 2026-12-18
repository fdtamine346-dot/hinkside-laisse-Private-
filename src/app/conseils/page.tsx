import Link from "next/link";
import type { Metadata } from "next";
import { GraduationCap } from "lucide-react";
import { getMatchesForDay, isFinished, sortByCompetition, compName } from "@/lib/data";
import { Crest } from "@/components/media";
import { LocalTime } from "@/components/LocalTime";
import { ProPicker } from "./ProPicker";

export const metadata: Metadata = { title: "Conseils de pro" };
export const dynamic = "force-dynamic";

export default async function Conseils() {
  const r = await getMatchesForDay(0);
  const matches = r.ok ? sortByCompetition(r.data).filter((m) => ["CL", "PL", "FL1", "PD", "SA", "BL1"].includes(m.competition.code)).slice(0, 12) : [];
  return (
    <div className="grid gap-6">
      <header className="relative overflow-hidden rounded-[28px] bg-night p-6 text-white sm:p-8">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-brand/25 blur-3xl" />
        <div className="relative flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.14em] text-brand"><GraduationCap size={16} />Conseils de pro</div>
        <h1 className="relative mt-2 font-display text-3xl font-bold sm:text-4xl">Comprendre le football comme les pros</h1>
        <p className="relative mt-2 max-w-2xl text-white/70">Choisis un joueur, un club, une compétition ou un match : ThinkSide t&apos;emmène directement vers les articles de presse, les analyses tactiques et les vidéos qui comptent.</p>
      </header>
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <ProPicker />
        <section className="card overflow-hidden">
          <div className="px-5 pt-5"><h2 className="section-title">Matchs du moment</h2><p className="text-sm text-muted">Résumés, comptes rendus et analyses sur la page de chaque match.</p></div>
          <ul className="mt-3 divide-y divide-line">
            {matches.map((m) => (
              <li key={m.id}>
                <Link href={`/match/${m.id}#conseils`} className="flex items-center gap-3 px-5 py-3 hover:bg-surface-2">
                  <Crest src={m.home.crest} name={m.home.name} size={22} /><span className="text-sm font-semibold">{m.home.shortName} – {m.away.shortName}</span><Crest src={m.away.crest} name={m.away.name} size={22} />
                  <span className="ml-auto text-right text-xs text-muted">{compName(m.competition.code)}<br />{isFinished(m) ? "Terminé" : <LocalTime iso={m.utcDate} mode="datetime" />}</span>
                </Link>
              </li>
            ))}
            {!matches.length && <li className="px-5 py-6 text-sm text-muted">{r.ok ? "Aucun grand match ces jours-ci." : r.message}</li>}
          </ul>
        </section>
      </div>
    </div>
  );
}
