"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X, Sparkles } from "lucide-react";
import { useSignedIn,requestLogin } from "./Access";
import { remember } from "./Preferences";
import { languages,type Lang } from "@/lib/locale";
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
  { href: "/probabilites", label: "Probabilités" },
  { href: "/ai", label: "ThinkAI" },
  { href: "/conseils", label: "Conseils" },
];

export function Header({ ai = false }: { ai?: boolean }) {
  const signed=useSignedIn();
  const [lang,setLang]=useState("fr");
  useEffect(()=>setLang(document.documentElement.lang),[]);
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const { prefs, ready } = useMySide();
  const nav = NAV.filter((n) => (ai || n.href !== "/ai") && !(prefs.hideBets && n.href === "/parier"));
  // Le thème (clair / sombre) se règle dans MySide > Apparence.
  useEffect(() => { if (ready) applyTheme(prefs); }, [prefs, ready]);
  useEffect(() => setOpen(false), [path]);
  const active = (h: string) => (h === "/" ? path === "/" : path.startsWith(h.split("/").slice(0, 2).join("/")));

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-1 px-2 sm:gap-2 lg:px-6">
        <Link href="/" aria-label="ThinkSide — accueil"><Logo /></Link>
        <nav className="ml-4 hidden items-center gap-1 xl:flex">
          {nav.map((n) => (
            <Link key={n.href} href={n.href}
              className={`whitespace-nowrap rounded-full px-2 py-2 text-sm font-medium transition ${active(n.href) ? "bg-night text-white dark:bg-brand dark:text-night" : "text-ink-2 hover:bg-surface-2"}`}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto hidden min-w-0 max-w-xs flex-1 md:block"><SearchBox compact /></div>
        <label className="relative ml-auto flex shrink-0 items-center rounded-full border border-line px-2 py-1.5 text-xs font-bold uppercase" translate="no">
          🌐 {lang}
          <select value={lang} aria-label="Langue" className="absolute inset-0 w-full cursor-pointer opacity-0" onChange={e=>{remember("ts-lang",e.target.value);location.reload();}}>
            {(Object.keys(languages) as Lang[]).map(k=><option key={k} value={k}>{languages[k]}</option>)}
          </select>
        </label>
        <Link href="/plus" className="hidden items-center sm:ml-auto md:ml-0 gap-1.5 rounded-full bg-brand px-3.5 py-2 text-sm font-semibold text-night sm:flex">
          <Sparkles size={15} /> Plus
        </Link>
        {!signed ? <button onClick={()=>requestLogin()} className="shrink-0 rounded-full bg-night px-2.5 py-2 text-xs font-semibold text-white sm:text-sm">Se connecter</button> : <Link href="/myside" aria-label="MySide" className="ml-auto flex items-center sm:ml-0 gap-2 rounded-full border border-line py-1 pl-1 pr-3 hover:bg-surface-2">
          {prefs.profilePhoto ? <span className="size-[30px] rounded-full bg-cover" style={{ backgroundImage: `url("${prefs.profilePhoto}")` }} /> : prefs.players[0] ? <Portrait name={prefs.players[0].name} src={prefs.players[0].photo} size={30} />
            : <span className="grid h-[30px] w-[30px] place-items-center rounded-full bg-surface-2 text-base">{prefs.avatar}</span>}
          <span className="hidden text-sm font-semibold sm:inline">MySide</span>
        </Link>}
        <button className="grid h-10 w-10 place-items-center rounded-full hover:bg-surface-2 xl:hidden" onClick={() => setOpen(!open)} aria-label="Menu">
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
      {open && (
        <div className="border-t border-line bg-surface px-4 pb-4 xl:hidden">
          <div className="py-3 md:hidden"><SearchBox compact /></div>
          <nav className="grid gap-1">
            {[...nav, { href: "/myside", label: "MySide" }, { href: "/plus", label: "ThinkSide Plus" }].map((n) => (
              <Link key={n.href} href={n.href} className={`rounded-xl px-3 py-2.5 font-medium ${active(n.href) ? "bg-surface-2" : ""}`}>{n.label}</Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
