import { NextRequest, NextResponse } from "next/server";
import { auth, prefix } from "./lib/auth-service";
import { returnPath } from "./lib/locale";

export async function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const entry = path === "/connexion" || path === "/connexion/session";
  const headers = new Headers(req.headers);
  headers.set("x-think-entry",entry ? "1" : "0");
  if (!entry) {
    const token = req.cookies.get(prefix+"access")?.value;
    const user = token ? await auth("user",undefined,token) : null;
    const valid = user?.id && user.email_confirmed_at && !user.is_anonymous;
    const chosen = /^(fr|en|es)$/.test(req.cookies.get("ts-lang")?.value || "");
    if (!valid || !chosen) {
      const url = new URL("/connexion", req.url);
      url.searchParams.set("next",returnPath(path+req.nextUrl.search));
      const response = path.startsWith("/api/") || path.startsWith("/parier/") || req.method !== "GET" && req.method !== "HEAD"
        ? NextResponse.json({error:"Unauthorized"},{status:401}) : NextResponse.redirect(url);
      response.headers.set("Cache-Control","private, no-store");
      return response;
    }
  }
  const response = NextResponse.next({request:{headers}});
  response.headers.set("Cache-Control","private, no-store");
  return response;
}

export const config = {
  matcher: ["/((?!_next/static/|_next/image$|players/[^/]+\\.webp$|icon\\.svg$|favicon\\.ico$).*)"],
};
