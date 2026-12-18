"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, Moon, Sun, X, Sparkles } from "lucide-react";
import { Logo } from "./Logo";
import { SearchBox } from "./SearchBox";
import { applyTheme, useMySide } from "./myside-store";
import { Portrait } from "./media";

const NAV = [
  { href: "/", label: "Accueil" },
  { href: "/live", label: "ThinkLive" },
  { href: "/competition/CL", label: "Compétitions" },
  { href: "/compare", label: "ThinkCompare" },
  { href: "/parier", label: "Parier" },
  { href: "/ai", label: "ThinkAI" },
  { href: "/conseils", label: "Conseils" },
];

export function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const { prefs, update, ready } = useMySide();
  const [dark, setDark] = useState(false);
  useEffect(() => { if (ready) { applyTheme(prefs); setDark(document.documentElement.classList.contains("dark")); } }, [prefs, ready]);
  useEffect(() => setOpen(false), [path]);
  const active = (h: string) => (h === "/" ? path === "/" : path.startsWith(h.split("/").slice(0, 2).join("/")));

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 lg:px-6">
        <Link href="/" aria-label="ThinkSide — accueil"><Logo /></Link>
        <nav className="ml-4 hidden items-center gap-1 lg:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href}
              className={`rounded-full px-2 py-2 text-sm font-medium transition ${active(n.href) ? "bg-night text-white dark:bg-brand dark:text-night" : "text-ink-2 hover:bg-surface-2"}`}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto hidden w-full max-w-xs md:block"><SearchBox compact /></div>
        <button aria-label="Changer de thème" onClick={() => update({ theme: dark ? "light" : "dark" })}
          className="ml-auto grid h-10 w-10 place-items-center rounded-full hover:bg-surface-2 md:ml-0">
          {dark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <Link href="/plus" className="hidden items-center gap-1.5 rounded-full bg-brand px-3.5 py-2 text-sm font-semibold text-night sm:flex">
          <Sparkles size={15} /> Plus
        </Link>
        <Link href="/myside" aria-label="MySide" className="flex items-center gap-2 rounded-full border border-line py-1 pl-1 pr-3 hover:bg-surface-2">
          {prefs.profilePhoto ? <span className="size-[30px] rounded-full bg-cover" style={{ backgroundImage: `url("${prefs.profilePhoto}")` }} /> : prefs.players[0] ? <Portrait name={prefs.players[0].name} src={prefs.players[0].photo} size={30} />
            : <span className="grid h-[30px] w-[30px] place-items-center rounded-full bg-surface-2 text-base">{prefs.avatar}</span>}
          <span className="hidden text-sm font-semibold sm:inline">MySide</span>
        </Link>
        <button className="grid h-10 w-10 place-items-center rounded-full hover:bg-surface-2 lg:hidden" onClick={() => setOpen(!open)} aria-label="Menu">
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
      {open && (
        <div className="border-t border-line bg-surface px-4 pb-4 lg:hidden">
          <div className="py-3 md:hidden"><SearchBox compact /></div>
          <nav className="grid gap-1">
            {[...NAV, { href: "/myside", label: "MySide" }, { href: "/plus", label: "ThinkSide Plus" }].map((n) => (
              <Link key={n.href} href={n.href} className={`rounded-xl px-3 py-2.5 font-medium ${active(n.href) ? "bg-surface-2" : ""}`}>{n.label}</Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
