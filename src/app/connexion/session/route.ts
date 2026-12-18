import { cookies } from "next/headers";
import { auth, enabled, prefix } from "@/lib/account";
const site = "https://hinkside-laisse-private.vercel.app";
const callback = "?redirect_to=" + encodeURIComponent(site + "/connexion");
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (
    !origin ||
    new URL(request.url).origin !== origin ||
    request.headers.get("content-type") !== "application/json"
  )
    return new Response(null, { status: 403 });
  const reply = (message: string, ok = false) =>
    Response.json(
      { message, ok },
      { headers: { "Cache-Control": "no-store" } },
    );
  if (!enabled) return reply("Connexion en cours de configuration.");
  const data = await request.json().catch(() => null);
  const jar = await cookies();
  const drop = (n: string) =>
    jar.set(prefix + n, "", {
      path: "/",
      secure: process.env.NODE_ENV === "production",
      maxAge: 0,
    });
  const clear = () => {
    for (const n of ["access", "refresh"]) drop(n);
  };
  const mode = data?.mode;
  if (mode === "logout") {
    const token = jar.get(prefix + "access")?.value;
    clear();
    if (token) await auth("logout?scope=local", {}, token);
    return reply("", true);
  }
  const email = typeof data?.email === "string" ? data.email.trim() : "";
  const password = typeof data?.password === "string" ? data.password : "";
  if (
    mode !== "refresh" &&
    mode !== "reset" &&
    (!email.includes("@") || email.length > 254)
  )
    return reply("Vérifie ton adresse e-mail.");
  if (mode === "forgot") {
    const result = await auth("recover" + callback, { email });
    return reply(
      result
        ? "Si ton compte existe, un lien va arriver par e-mail."
        : "Envoi impossible. Réessaie dans quelques minutes.",
    );
  }
  if (mode !== "refresh" && (!password || password.length > 512))
    return reply("Vérifie ton mot de passe.");
  if ((mode === "signup" || mode === "reset") && password.length < 10)
    return reply("Utilise au moins 10 caractères.");
  if (mode === "reset") {
    if (typeof data.token !== "string" || !data.token)
      return reply("Lien invalide.");
    const result = await auth("user", { password }, data.token, "PUT");
    if (!result?.id)
      return reply(
        "Lien expiré ou mot de passe refusé. Demande un nouveau lien.",
      );
    await auth("logout", {}, data.token);
    clear();
    return reply("Mot de passe modifié. Connecte-toi.", true);
  }
  if (mode === "signup") {
    if (data.adult !== true)
      return reply("Accès réservé aux personnes majeures.");
    const result = await auth("signup" + callback, { email, password });
    return reply(
      result
        ? "Vérifie ta boîte mail pour confirmer ton adresse, puis connecte-toi."
        : "Inscription impossible. Vérifie les champs ou réessaie plus tard.",
    );
  }
  const refresh = jar.get(prefix + "refresh")?.value;
  if (mode === "refresh" && !refresh) return reply("");
  if (mode !== "login" && mode !== "refresh") return reply("Demande invalide.");
  const result =
    mode === "refresh"
      ? await auth("token?grant_type=refresh_token", {
          refresh_token: refresh!,
        })
      : await auth("token?grant_type=password", { email, password });
  if (
    !result?.access_token ||
    !result.user?.email_confirmed_at ||
    result.user.is_anonymous
  ) {
    if (mode === "refresh") clear();
    return reply(
      "Connexion impossible. Vérifie tes identifiants et la confirmation de ton e-mail.",
    );
  }
  const options = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
  };
  const remember = mode === "refresh" || data.remember === true;
  jar.set(prefix + "access", result.access_token, {
    ...options,
    ...(remember ? { maxAge: result.expires_in || 3600 } : {}),
  });
  if (remember && result.refresh_token)
    jar.set(prefix + "refresh", result.refresh_token, {
      ...options,
      maxAge: 30 * 86400,
    });
  else drop("refresh");
  return reply("", true);
}
