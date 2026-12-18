import { NextResponse, type NextRequest } from "next/server";

/**
 * Connexion obligatoire : sans session, toute page renvoie vers /connexion
 * (puis ramène la personne sur la page demandée après connexion).
 * « Se rappeler de moi » garde une session de 30 jours : pas besoin de se reconnecter.
 * Actif seulement si Supabase est configuré, pour ne jamais bloquer le site par erreur.
 */
const enabled = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
  (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
);
const prefix = process.env.NODE_ENV === "production" ? "__Host-thinkside-" : "thinkside-";

export function middleware(req: NextRequest) {
  if (!enabled) return NextResponse.next();
  const { pathname, search } = req.nextUrl;
  if (pathname.startsWith("/connexion")) return NextResponse.next();
  const hasSession = req.cookies.has(prefix + "access") || req.cookies.has(prefix + "refresh");
  if (hasSession) return NextResponse.next();
  if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  const url = req.nextUrl.clone();
  url.pathname = "/connexion";
  url.search = pathname === "/" ? "" : `?next=${encodeURIComponent(pathname + search)}`;
  return NextResponse.redirect(url);
}

export const config = {
  // Tout sauf les fichiers techniques et les images publiques.
  matcher: ["/((?!_next/|favicon|icon\\.svg|players/|stadium|robots\\.txt|sitemap\\.xml|.*\\.(?:png|jpg|jpeg|webp|svg|ico|css|js|woff2?)$).*)"],
};
