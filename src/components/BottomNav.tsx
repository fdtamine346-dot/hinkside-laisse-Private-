"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Radio, BrainCircuit, GitCompareArrows, Heart, GraduationCap } from "lucide-react";

const ITEMS = [
  { href: "/", label: "Accueil", Icon: Home },
  { href: "/live", label: "Matchs", Icon: Radio },
  { href: "/ai", label: "ThinkAI", Icon: BrainCircuit },
  { href: "/compare", label: "Comparer", Icon: GitCompareArrows },
  { href: "/myside", label: "MySide", Icon: Heart },
];

/** Barre de navigation mobile (comme les applications football). */
export function BottomNav({ ai = false }: { ai?: boolean }) {
  // Sans IA configurée, l'onglet ThinkAI laisse la place à Conseils de pro.
  const items = ai ? ITEMS : ITEMS.map((i) => (i.href === "/ai" ? { href: "/conseils", label: "Conseils", Icon: GraduationCap } : i));
  const path = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
      <div className="mx-auto grid max-w-md grid-cols-5">
        {items.map(({ href, label, Icon }) => {
          const on = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <Link key={href} href={href} className={`flex flex-col items-center gap-0.5 py-2 text-[10px] font-semibold ${on ? "text-accent" : "text-muted"}`}>
              <Icon size={20} strokeWidth={on ? 2.4 : 1.8} />{label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
