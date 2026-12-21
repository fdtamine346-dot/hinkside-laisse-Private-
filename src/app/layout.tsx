import type { Metadata, Viewport } from "next";
import { cookies, headers } from "next/headers";
import { language } from "@/lib/locale";
import { Access } from "@/components/Access";
import { enabled,prefix } from "@/lib/account";
import { Runtime } from "@/components/Runtime";
import Link from "next/link";
import "./globals.css";
import { Header } from "@/components/Header";
import { BottomNav } from "@/components/BottomNav";
import { LogoMark } from "@/components/Logo";
import { dataStatus } from "@/lib/data";

export const metadata: Metadata = {
  title: { default: "ThinkSide — Think Beyond the Game", template: "%s · ThinkSide" },
  description: "Résultats en direct, statistiques, prédictions expliquées et intelligence artificielle football. Think Beyond the Game.",
  icons: { icon: "/icon.svg" },
};
export const viewport: Viewport = { themeColor: [{ media: "(prefers-color-scheme: dark)", color: "#090E16" }, { color: "#FFFFFF" }] };

// Applique le thème avant l'affichage (évite le flash blanc en mode sombre).
const themeScript = `try{var p=JSON.parse(localStorage.getItem('thinkside.myside.v1')||'{}');var t=p.theme||'system';var d=t==='dark'||(t==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);if(d)document.documentElement.classList.add('dark');else if(p.accent)document.documentElement.style.setProperty('--accent',p.accent)}catch(e){}`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang=language((await cookies()).get("ts-lang")?.value);
  const entry=(await headers()).get("x-think-entry")==="1";
  const status = dataStatus();
  return (
    <html lang={lang} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body className="min-h-screen">
        {status.mock && (
          <div className="bg-live px-4 py-1.5 text-center text-xs font-bold text-white">
            MODE TEST — données fictives servies par un serveur local. Aucun score, effectif ou classement affiché n&apos;est réel.
          </div>
        )}
        <Access signed={(await headers()).get("x-think-user")==="1"} enabled={enabled} renew={(await cookies()).has(prefix+"refresh")}>
        <Runtime lang={lang} entry={entry} />
        {!entry && <Header ai={status.ai} />}
        <main className="mx-auto max-w-7xl px-4 pb-20 pt-6 lg:px-6">{children}</main>
        {!entry && <><footer className="border-t border-line bg-surface pb-16 lg:pb-0">
          <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 text-sm lg:grid-cols-4 lg:px-6">
            <div className="lg:col-span-2">
              <div className="flex items-center gap-2 font-display text-lg font-bold"><LogoMark size={26} /> ThinkSide</div>
              <p className="mt-2 max-w-md text-muted">Think Beyond the Game. Suivre, comprendre et analyser le football, avec des données vérifiables et une IA qui explique ses raisonnements.</p>
            </div>
            <div className="grid gap-2 text-ink-2">
              <Link href="/live">ThinkLive</Link><Link href="/compare">ThinkCompare</Link>{status.ai && <Link href="/ai">ThinkAI</Link>}<Link href="/conseils">Conseils de pro</Link><Link href="/myside">MySide</Link>
            </div>
            <div className="grid gap-2 text-ink-2">
              <Link href="/plus">ThinkSide Plus</Link><Link href="/sources">Données et méthodologie</Link>
              <span className="text-xs text-muted">Les prédictions sont des probabilités, jamais des certitudes.</span>
            </div>
          </div>
        </footer>
        <BottomNav ai={status.ai} /></>}
        </Access>
      </body>
    </html>
  );
}
